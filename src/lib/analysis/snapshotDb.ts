/**
 * Compact IndexedDB snapshot storage with automatic legacy localStorage
 * migration and duplicate-upload detection.
 *
 * Stores `[username, timestamp]` tuples instead of repeating full profile URLs,
 * reducing storage footprint by ~70% and bypassing localStorage's ~5 MB limit.
 */
import type { AnalysisResult, AnalysisSnapshot, ConnectionUser } from '@/lib/analysis/types';
import { loadSnapshotHistory as loadLegacyHistory } from './snapshot';

const DB_NAME = 'iarty_tools_snapshots';
const DB_VERSION = 1;
const STORE = 'snapshots';
const MAX_PER_PLATFORM = 20;

interface CompactSnapshotRecord {
    id: string; // `${platform}:${capturedAt}`
    platform: string;
    capturedAt: number;
    followers: Array<[string, number]>;
    following: Array<[string, number]>;
}

function buildProfileUrl(platform: string, username: string): string {
    switch (platform) {
        case 'tiktok':
            return `https://www.tiktok.com/@${username}`;
        case 'threads':
            return `https://www.threads.net/@${username}`;
        case 'x':
            return `https://x.com/${username}`;
        default:
            return `https://www.instagram.com/${username}/`;
    }
}

function toCompact(snap: AnalysisSnapshot): CompactSnapshotRecord {
    return {
        id: `${snap.platform}:${snap.capturedAt}`,
        platform: snap.platform,
        capturedAt: snap.capturedAt,
        followers: snap.followers.map((u) => [u.username, u.timestamp || 0]),
        following: snap.following.map((u) => [u.username, u.timestamp || 0]),
    };
}

function fromCompact(rec: CompactSnapshotRecord): AnalysisSnapshot {
    const followers: ConnectionUser[] = rec.followers.map(([username, timestamp]) => ({
        username,
        href: buildProfileUrl(rec.platform, username),
        timestamp,
    }));
    const following: ConnectionUser[] = rec.following.map(([username, timestamp]) => ({
        username,
        href: buildProfileUrl(rec.platform, username),
        timestamp,
    }));
    return {
        platform: rec.platform,
        capturedAt: rec.capturedAt,
        followerNames: followers.map((u) => u.username),
        followingNames: following.map((u) => u.username),
        followers,
        following,
    };
}

function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB unavailable'));
            return;
        }
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(STORE)) {
                const store = db.createObjectStore(STORE, { keyPath: 'id' });
                store.createIndex('platform', 'platform', { unique: false });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    });
}

/** Check if two follower/following sets are identical (prevents duplicate snapshots). */
export function isDuplicateSnapshot(
    latest: AnalysisSnapshot | null | undefined,
    result: AnalysisResult,
): boolean {
    if (!latest) return false;
    if (
        latest.followerNames.length !== result.followers.length ||
        latest.followingNames.length !== result.following.length
    ) {
        return false;
    }
    const prevFollowers = new Set(latest.followerNames);
    const prevFollowing = new Set(latest.followingNames);
    return (
        result.followers.every((u) => prevFollowers.has(u.username)) &&
        result.following.every((u) => prevFollowing.has(u.username))
    );
}

/** Load snapshot history from IndexedDB (migrating legacy localStorage once if empty). */
export async function loadSnapshotsIdb(platform: string): Promise<AnalysisSnapshot[]> {
    try {
        const db = await openDb();
        const records = await new Promise<CompactSnapshotRecord[]>((resolve, reject) => {
            const tx = db.transaction(STORE, 'readonly');
            const idx = tx.objectStore(STORE).index('platform');
            const req = idx.getAll(IDBKeyRange.only(platform));
            req.onsuccess = () => resolve((req.result as CompactSnapshotRecord[]) ?? []);
            req.onerror = () => reject(req.error);
        });
        db.close();

        if (records.length > 0) {
            return records.map(fromCompact).sort((a, b) => b.capturedAt - a.capturedAt);
        }

        // One-time migration from legacy localStorage.
        const legacy = loadLegacyHistory(platform);
        if (legacy.length > 0) {
            for (const snap of legacy) {
                await saveSnapshotIdb(snap);
            }
            return legacy;
        }
        return [];
    } catch {
        return loadLegacyHistory(platform);
    }
}

/** Save a snapshot compactly into IndexedDB, keeping at most MAX_PER_PLATFORM per platform. */
export async function saveSnapshotIdb(snapshot: AnalysisSnapshot): Promise<boolean> {
    try {
        const db = await openDb();
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(STORE, 'readwrite');
            const store = tx.objectStore(STORE);
            store.put(toCompact(snapshot));
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });

        // Prune oldest records beyond MAX_PER_PLATFORM.
        const all = await new Promise<CompactSnapshotRecord[]>((resolve, reject) => {
            const tx = db.transaction(STORE, 'readonly');
            const idx = tx.objectStore(STORE).index('platform');
            const req = idx.getAll(IDBKeyRange.only(snapshot.platform));
            req.onsuccess = () => resolve((req.result as CompactSnapshotRecord[]) ?? []);
            req.onerror = () => reject(req.error);
        });

        if (all.length > MAX_PER_PLATFORM) {
            const sorted = all.sort((a, b) => b.capturedAt - a.capturedAt);
            const toDelete = sorted.slice(MAX_PER_PLATFORM);
            await new Promise<void>((resolve, reject) => {
                const tx = db.transaction(STORE, 'readwrite');
                const store = tx.objectStore(STORE);
                toDelete.forEach((rec) => store.delete(rec.id));
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
            });
        }
        db.close();
        return true;
    } catch {
        return false;
    }
}

/** Delete a single snapshot by timestamp from IndexedDB. */
export async function deleteSnapshotIdb(platform: string, capturedAt: number): Promise<void> {
    try {
        const db = await openDb();
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(STORE, 'readwrite');
            tx.objectStore(STORE).delete(`${platform}:${capturedAt}`);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
        db.close();
    } catch {
        // ignore
    }
}

/** Delete all snapshots for a platform from IndexedDB. */
export async function clearSnapshotsIdb(platform: string): Promise<void> {
    try {
        const db = await openDb();
        const records = await new Promise<CompactSnapshotRecord[]>((resolve, reject) => {
            const tx = db.transaction(STORE, 'readonly');
            const idx = tx.objectStore(STORE).index('platform');
            const req = idx.getAll(IDBKeyRange.only(platform));
            req.onsuccess = () => resolve((req.result as CompactSnapshotRecord[]) ?? []);
            req.onerror = () => reject(req.error);
        });
        await new Promise<void>((resolve, reject) => {
            const tx = db.transaction(STORE, 'readwrite');
            const store = tx.objectStore(STORE);
            records.forEach((r) => store.delete(r.id));
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
        db.close();
    } catch {
        // ignore
    }
}

/** Export IndexedDB snapshot history for a platform as a JSON backup string. */
export async function exportSnapshotsIdbJson(platform: string): Promise<string> {
    const snapshots = await loadSnapshotsIdb(platform);
    return JSON.stringify(
        {
            version: 1,
            platform,
            exportedAt: Date.now(),
            snapshots,
        },
        null,
        2,
    );
}

/** Import snapshots from JSON backup text into IndexedDB (returns count imported). */
export async function importSnapshotsIdbJson(
    platform: string,
    jsonText: string,
): Promise<number> {
    const parsed: unknown = JSON.parse(jsonText);
    const incoming: AnalysisSnapshot[] = [];

    const isSnap = (v: unknown): v is AnalysisSnapshot =>
        Boolean(
            v &&
                typeof v === 'object' &&
                Array.isArray((v as AnalysisSnapshot).followerNames) &&
                Array.isArray((v as AnalysisSnapshot).followingNames) &&
                typeof (v as AnalysisSnapshot).capturedAt === 'number',
        );

    if (isSnap(parsed)) {
        incoming.push({ ...parsed, platform });
    } else if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { snapshots?: unknown }).snapshots)
    ) {
        for (const item of (parsed as { snapshots: unknown[] }).snapshots) {
            if (isSnap(item)) incoming.push({ ...item, platform });
        }
    }

    for (const snap of incoming) {
        const followers =
            Array.isArray(snap.followers) && snap.followers.length > 0
                ? snap.followers
                : snap.followerNames.map((username) => ({
                      username,
                      href: buildProfileUrl(platform, username),
                      timestamp: 0,
                  }));
        const following =
            Array.isArray(snap.following) && snap.following.length > 0
                ? snap.following
                : snap.followingNames.map((username) => ({
                      username,
                      href: buildProfileUrl(platform, username),
                      timestamp: 0,
                  }));
        await saveSnapshotIdb({ ...snap, platform, followers, following });
    }
    return incoming.length;
}
