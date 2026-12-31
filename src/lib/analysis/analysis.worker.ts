/**
 * Web Worker that unzips + parses the platform export off the main thread.
 *
 * Parsing a multi-megabyte JSON file is CPU-bound and would otherwise freeze
 * the UI. The worker owns all ZIP/JSON work and only posts the small,
 * normalized `AnalysisResult` back to the main thread.
 *
 * It also streams coarse progress events so the dropzone can show a real
 * progress bar instead of an indefinite spinner.
 */
import {
    analyzeInstagram,
    analyzeThreads,
    analyzeTikTok,
    analyzeX,
    buildXAccountMap,
    computeInsights,
    mergeInstagramResults,
    parseXArchive,
    AnalysisError,
    instagramUsernameFromHref,
    normalizeInstagramHref,
} from './parsers';
import { parseMetaHtmlList } from './htmlParser';
import type {
    AnalysisResult,
    ConnectionUser,
    ExtraConnectionLists,
    InstagramRawUser,
    ThreadsRawUser,
    TikTokRawData,
    XRawAccount,
    XRawEntry,
} from './types';

/** Loaded lazily so the (large) ZIP library is code-split out of the main bundle. */
async function loadJSZip() {
    const mod = await import('jszip');
    return mod.default;
}

export type AnalysisPlatform = 'instagram' | 'tiktok' | 'threads' | 'x';

export interface WorkerRequest {
    platform: AnalysisPlatform;
    buffer: ArrayBuffer;
}

/** Coarse stage markers emitted while the worker runs. */
export type WorkerStage = 'unzipping' | 'parsing';

export type WorkerResponse =
    | { ok: true; result: AnalysisResult }
    | { ok: false; error: string; suggestedPlatform?: AnalysisPlatform }
    | { ok: 'progress'; stage: WorkerStage; percent: number };

class WrongPlatformError extends AnalysisError {
    suggestedPlatform: AnalysisPlatform;
    constructor(message: string, suggestedPlatform: AnalysisPlatform) {
        super(message);
        this.suggestedPlatform = suggestedPlatform;
    }
}

/** Instagram may split followers across `followers_1.json`, `followers_2.json`, ... */
const FOLLOWING_FILE = /(^|\/)following\.json$/i;
const FOLLOWERS_FILE = /followers_\d+\.json$/i;
const FOLLOWING_HTML_FILE = /(^|\/)following\.html$/i;
const FOLLOWERS_HTML_FILE = /followers_\d+\.html$/i;
const IG_PENDING_FILE = /(^|\/)pending_follow_requests\.json$/i;
const IG_RECENTLY_UNFOLLOWED_FILE = /(^|\/)recently_unfollowed_profiles\.json$/i;
const IG_CLOSE_FRIENDS_FILE = /(^|\/)close_friends\.json$/i;
const IG_BLOCKED_FILE = /(^|\/)blocked_profiles\.json$/i;
const IG_HIDE_STORY_FILE = /(^|\/)hide_story_from\.json$/i;

function normalizeMetaExtraList(raw: unknown): ConnectionUser[] {
    const items: InstagramRawUser[] = [];
    if (Array.isArray(raw)) {
        items.push(...(raw as InstagramRawUser[]));
    } else if (raw && typeof raw === 'object') {
        for (const val of Object.values(raw as Record<string, unknown>)) {
            if (Array.isArray(val)) {
                items.push(...(val as InstagramRawUser[]));
            }
        }
    }
    const seen = new Set<string>();
    const users: ConnectionUser[] = [];
    for (const entry of items) {
        const s = entry?.string_list_data?.[0];
        if (!s) continue;
        const href = normalizeInstagramHref(s.href ?? '');
        const username = (s.value || instagramUsernameFromHref(href)).trim();
        if (!username) continue;
        const key = username.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        users.push({
            username,
            href: href || `https://www.instagram.com/${username}/`,
            timestamp: typeof s.timestamp === 'number' && s.timestamp > 0 ? s.timestamp * 1000 : 0,
        });
    }
    return users;
}

const MAX_UNCOMPRESSED_BYTES = 300 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 5000;
const textEncoder = new TextEncoder();

function assertZipEntryLimit(zip: { files: Record<string, unknown> }): void {
    const count = Object.keys(zip.files).length;
    if (count > MAX_ZIP_ENTRIES) {
        throw new AnalysisError(`ZIP archive contains too many entries (${count}, max ${MAX_ZIP_ENTRIES}).`);
    }
}

interface ZipBudget {
    declaredBytes: number;
    actualBytes: number;
}

async function readZipEntryText(
    entry: { async: (type: 'text') => Promise<string>; _data?: { uncompressedSize?: number } },
    budget: ZipBudget,
): Promise<string> {
    const declared = Number(entry._data?.uncompressedSize ?? 0);
    if (Number.isFinite(declared) && declared > 0) {
        budget.declaredBytes += declared;
        if (declared > MAX_UNCOMPRESSED_BYTES || budget.declaredBytes > MAX_UNCOMPRESSED_BYTES) {
            throw new AnalysisError('ZIP archive exceeds maximum allowed uncompressed size (300 MB).');
        }
    }
    const text = await entry.async('text');
    budget.actualBytes += textEncoder.encode(text).byteLength;
    if (budget.actualBytes > MAX_UNCOMPRESSED_BYTES) {
        throw new AnalysisError('ZIP archive exceeds maximum allowed uncompressed size (300 MB).');
    }
    return text;
}

function detectOtherPlatform(
    zip: { file: (pattern: RegExp) => unknown[] },
    expected: AnalysisPlatform,
): { message: string; platform: AnalysisPlatform } | null {
    const hasTikTok = zip.file(/user_data_tiktok\.json$/i).length > 0;
    const hasX =
        zip.file(/(^|\/)follower\.js$/i).length > 0 &&
        zip.file(/(^|\/)following\.js$/i).length > 0;
    const hasMeta =
        (zip.file(FOLLOWING_FILE).length > 0 && zip.file(FOLLOWERS_FILE).length > 0) ||
        (zip.file(FOLLOWING_HTML_FILE).length > 0 && zip.file(FOLLOWERS_HTML_FILE).length > 0);

    if (expected !== 'tiktok' && hasTikTok) {
        return { message: ' This looks like a TikTok export.', platform: 'tiktok' };
    }
    if (expected !== 'x' && hasX) {
        return { message: ' This looks like an X (Twitter) archive.', platform: 'x' };
    }
    if (expected !== 'instagram' && expected !== 'threads' && hasMeta) {
        return { message: ' This looks like an Instagram/Threads export.', platform: 'instagram' };
    }
    return null;
}

function buildResultFromUsers(
    platform: 'instagram' | 'threads',
    followers: ConnectionUser[],
    following: ConnectionUser[],
): AnalysisResult {
    const followerSet = new Set(followers.map((u) => u.username.toLowerCase()));
    const followingSet = new Set(following.map((u) => u.username.toLowerCase()));
    const nonFollowbacks = following.filter((u) => !followerSet.has(u.username.toLowerCase()));
    const notFollowingBack = followers.filter((u) => !followingSet.has(u.username.toLowerCase()));
    return {
        followers,
        following,
        nonFollowbacks,
        notFollowingBack,
        insights: computeInsights(platform, followers, following),
    };
}

async function parseInstagramZip(
    buffer: ArrayBuffer,
    onProgress: (stage: WorkerStage, percent: number) => void,
): Promise<AnalysisResult> {
    const JSZip = await loadJSZip();
    onProgress('unzipping', 10);
    const zip = await JSZip.loadAsync(buffer);
    assertZipEntryLimit(zip);
    onProgress('unzipping', 50);

    const budget: ZipBudget = { declaredBytes: 0, actualBytes: 0 };
    const followingFile = zip.file(FOLLOWING_FILE)[0];
    const followersFiles = zip.file(FOLLOWERS_FILE);

    // Fallback: Meta HTML exports (`following.html` + `followers_1.html`)
    if (!followingFile || followersFiles.length === 0) {
        const followingHtml = zip.file(FOLLOWING_HTML_FILE)[0];
        const followersHtmlFiles = zip.file(FOLLOWERS_HTML_FILE);
        if (followingHtml && followersHtmlFiles.length > 0) {
            onProgress('parsing', 60);
            const followingUsers = parseMetaHtmlList(
                await readZipEntryText(followingHtml, budget),
                'instagram',
            );
            const followerMap = new Map<string, ConnectionUser>();
            for (const f of followersHtmlFiles) {
                const list = parseMetaHtmlList(await readZipEntryText(f, budget), 'instagram');
                for (const u of list) followerMap.set(u.username.toLowerCase(), u);
            }
            onProgress('parsing', 100);
            return buildResultFromUsers('instagram', Array.from(followerMap.values()), followingUsers);
        }

        const other = detectOtherPlatform(zip, 'instagram');
        if (other) {
            throw new WrongPlatformError(
                'Invalid Instagram export.' + other.message,
                other.platform,
            );
        }
        throw new AnalysisError(
            'Could not find followers/following files. In Meta Accounts Center, choose "Followers and following" (JSON or HTML format).',
        );
    }

    onProgress('parsing', 55);
    const followingRaw = JSON.parse(await readZipEntryText(followingFile, budget));
    const following: InstagramRawUser[] = followingRaw.relationships_following ?? [];

    const followerChunks: InstagramRawUser[][] = [];
    for (const file of followersFiles) {
        const parsed = JSON.parse(await readZipEntryText(file, budget));
        followerChunks.push((Array.isArray(parsed) ? parsed : []) as InstagramRawUser[]);
    }
    onProgress('parsing', 80);

    // Analyze each followers chunk against the same following list, then merge.
    const merged = mergeInstagramResults(
        followerChunks.map((chunk) => analyzeInstagram(chunk, following)),
    );

    // Optional Meta Accounts Center extra lists (best-effort; never fail analysis).
    const extraSpecs: Array<{ key: keyof ExtraConnectionLists; pattern: RegExp }> = [
        { key: 'pendingRequests', pattern: IG_PENDING_FILE },
        { key: 'recentlyUnfollowed', pattern: IG_RECENTLY_UNFOLLOWED_FILE },
        { key: 'closeFriends', pattern: IG_CLOSE_FRIENDS_FILE },
        { key: 'blockedProfiles', pattern: IG_BLOCKED_FILE },
        { key: 'hideStoryFrom', pattern: IG_HIDE_STORY_FILE },
    ];
    const extraLists: ExtraConnectionLists = {};
    for (const spec of extraSpecs) {
        const match = zip.file(spec.pattern)[0];
        if (!match) continue;
        try {
            const raw = JSON.parse(await readZipEntryText(match, budget));
            const list = normalizeMetaExtraList(raw);
            if (list.length > 0) extraLists[spec.key] = list;
        } catch {
            // Malformed optional file should not abort main analysis.
        }
    }
    if (Object.keys(extraLists).length > 0) {
        merged.extraLists = extraLists;
    }

    onProgress('parsing', 100);
    return merged;
}

async function parseTikTokZip(
    buffer: ArrayBuffer,
    onProgress: (stage: WorkerStage, percent: number) => void,
): Promise<AnalysisResult> {
    const JSZip = await loadJSZip();
    onProgress('unzipping', 10);
    const zip = await JSZip.loadAsync(buffer);
    assertZipEntryLimit(zip);
    onProgress('unzipping', 50);
    const jsonFile = zip.file(/user_data_tiktok\.json$/i)[0];
    if (!jsonFile) {
        const other = detectOtherPlatform(zip, 'tiktok');
        if (other) {
            throw new WrongPlatformError(
                "File 'user_data_tiktok.json' was not found." + other.message,
                other.platform,
            );
        }
        throw new AnalysisError(
            "File 'user_data_tiktok.json' was not found inside the ZIP.",
        );
    }
    const budget: ZipBudget = { declaredBytes: 0, actualBytes: 0 };
    onProgress('parsing', 70);
    const data = JSON.parse(await readZipEntryText(jsonFile, budget)) as TikTokRawData;
    const result = analyzeTikTok(data);
    onProgress('parsing', 100);
    return result;
}

/**
 * Parse a Threads export.
 *
 * Threads connections arrive through Meta's Accounts Center export, which uses
 * the *same* file layout as Instagram (`followers_1.json` + `following.json`).
 * We reuse the Instagram file discovery but map to Threads profile links.
 */
async function parseThreadsZip(
    buffer: ArrayBuffer,
    onProgress: (stage: WorkerStage, percent: number) => void,
): Promise<AnalysisResult> {
    const JSZip = await loadJSZip();
    onProgress('unzipping', 10);
    const zip = await JSZip.loadAsync(buffer);
    assertZipEntryLimit(zip);
    onProgress('unzipping', 50);

    const followingFile = zip.file(FOLLOWING_FILE)[0];
    const followersFiles = zip.file(FOLLOWERS_FILE);
    const budget: ZipBudget = { declaredBytes: 0, actualBytes: 0 };
    if (!followingFile || followersFiles.length === 0) {
        const followingHtml = zip.file(FOLLOWING_HTML_FILE)[0];
        const followersHtmlFiles = zip.file(FOLLOWERS_HTML_FILE);
        if (followingHtml && followersHtmlFiles.length > 0) {
            onProgress('parsing', 60);
            const followingUsers = parseMetaHtmlList(
                await readZipEntryText(followingHtml, budget),
                'threads',
            );
            const followerMap = new Map<string, ConnectionUser>();
            for (const f of followersHtmlFiles) {
                const list = parseMetaHtmlList(await readZipEntryText(f, budget), 'threads');
                for (const u of list) followerMap.set(u.username.toLowerCase(), u);
            }
            onProgress('parsing', 100);
            return buildResultFromUsers('threads', Array.from(followerMap.values()), followingUsers);
        }

        const other = detectOtherPlatform(zip, 'threads');
        if (other) {
            throw new WrongPlatformError(
                'Invalid Threads export.' + other.message,
                other.platform,
            );
        }
        throw new AnalysisError(
            'Invalid file structure. Upload the ZIP you exported from your Threads (Accounts Center) data download.',
        );
    }
    onProgress('parsing', 55);
    const followingRaw = JSON.parse(await readZipEntryText(followingFile, budget));
    const following: ThreadsRawUser[] = followingRaw.relationships_following ?? [];

    const followerChunks: ThreadsRawUser[][] = [];
    for (const file of followersFiles) {
        const parsed = JSON.parse(await readZipEntryText(file, budget));
        followerChunks.push((Array.isArray(parsed) ? parsed : []) as ThreadsRawUser[]);
    }
    onProgress('parsing', 90);

    const followers = followerChunks.flat();
    const result = analyzeThreads(followers, following);
    onProgress('parsing', 100);
    return result;
}

/** X archive member files (paths vary between archive versions). */
const X_FOLLOWER_FILE = /(^|\/)follower\.js$/i;
const X_FOLLOWING_FILE = /(^|\/)following\.js$/i;
const X_ACCOUNT_FILE = /(^|\/)account\.js$/i;

/**
 * Parse an X (Twitter) archive ZIP.
 *
 * The archive stores connections as `window.YTD.follower.part0 = [...]` and
 * only records numeric account ids, so we resolve usernames from `account.js`.
 */
async function parseXZip(
    buffer: ArrayBuffer,
    onProgress: (stage: WorkerStage, percent: number) => void,
): Promise<AnalysisResult> {
    const JSZip = await loadJSZip();
    onProgress('unzipping', 10);
    const zip = await JSZip.loadAsync(buffer);
    assertZipEntryLimit(zip);
    onProgress('unzipping', 50);

    const followerFile = zip.file(X_FOLLOWER_FILE)[0];
    const followingFile = zip.file(X_FOLLOWING_FILE)[0];
    if (!followerFile || !followingFile) {
        const other = detectOtherPlatform(zip, 'x');
        if (other) {
            throw new WrongPlatformError(
                "Could not find 'follower.js' / 'following.js'." + other.message,
                other.platform,
            );
        }
        throw new AnalysisError(
            "Could not find 'follower.js' / 'following.js'. Upload the ZIP downloaded from X (Settings → Your account → Download an archive).",
        );
    }

    const budget: ZipBudget = { declaredBytes: 0, actualBytes: 0 };
    onProgress('parsing', 60);
    const followerRaw = parseXArchive<XRawEntry>(await readZipEntryText(followerFile, budget));
    const followingRaw = parseXArchive<XRawEntry>(await readZipEntryText(followingFile, budget));

    // account.js is optional; without it we fall back to raw account ids.
    let accountMap = new Map<string, string>();
    const accountFile = zip.file(X_ACCOUNT_FILE)[0];
    if (accountFile) {
        try {
            accountMap = buildXAccountMap(
                parseXArchive<XRawAccount>(await readZipEntryText(accountFile, budget)),
            );
        } catch {
            // A malformed account.js shouldn't fail the whole analysis.
            accountMap = new Map();
        }
    }
    onProgress('parsing', 85);

    const result = analyzeX(followerRaw, followingRaw, accountMap);
    onProgress('parsing', 100);
    return result;
}

// `self` is typed as Window under the DOM lib; cast once to the worker API.
const worker = self as unknown as {
    onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
    postMessage: (message: WorkerResponse) => void;
};

worker.onmessage = async (event: MessageEvent<WorkerRequest>) => {
    const { platform, buffer } = event.data;
    const onProgress = (stage: WorkerStage, percent: number) =>
        worker.postMessage({ ok: 'progress', stage, percent });
    try {
        let result: AnalysisResult;
        switch (platform) {
            case 'instagram':
                result = await parseInstagramZip(buffer, onProgress);
                break;
            case 'tiktok':
                result = await parseTikTokZip(buffer, onProgress);
                break;
            case 'threads':
                result = await parseThreadsZip(buffer, onProgress);
                break;
            case 'x':
                result = await parseXZip(buffer, onProgress);
                break;
        }
        worker.postMessage({ ok: true, result });
    } catch (err) {
        const message =
            err instanceof Error
                ? err.message
                : 'Something went wrong while processing the file.';
        const suggestedPlatform =
            err instanceof WrongPlatformError ? err.suggestedPlatform : undefined;
        worker.postMessage({ ok: false, error: message, suggestedPlatform });
    }
};
