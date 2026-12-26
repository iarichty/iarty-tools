/**
 * Snapshot persistence for the unfollower-tracking feature.
 *
 * We store only lightweight fingerprints (usernames + timestamps) in
 * `localStorage` — never the raw ZIP — so the app's "nothing leaves this tab"
 * promise holds.
 *
 * Backward compatible with the single-snapshot key (`iarty.snapshot.<platform>`)
 * while also maintaining a bounded history (`iarty.snapshot.history.<platform>`)
 * and JSON backup/restore helpers.
 */
import type { AnalysisResult, AnalysisSnapshot } from '@/lib/analysis/types';

const KEY_PREFIX = 'iarty.snapshot.';
const HISTORY_PREFIX = 'iarty.snapshot.history.';
const MAX_HISTORY = 10;

function isValidSnapshot(value: unknown): value is AnalysisSnapshot {
    if (!value || typeof value !== 'object') return false;
    const parsed = value as Partial<AnalysisSnapshot>;
    return (
        typeof parsed.platform === 'string' &&
        Array.isArray(parsed.followerNames) &&
        Array.isArray(parsed.followingNames) &&
        typeof parsed.capturedAt === 'number'
    );
}

/** Build a serializable snapshot from a finished analysis. */
export function buildSnapshot(platform: string, result: AnalysisResult): AnalysisSnapshot {
    return {
        platform,
        capturedAt: Date.now(),
        followerNames: result.followers.map((u) => u.username),
        followingNames: result.following.map((u) => u.username),
        followers: result.followers,
        following: result.following,
    };
}

/** Read the stored latest snapshot for a platform, or null when none/invalid/corrupt. */
export function loadSnapshot(platform: string): AnalysisSnapshot | null {
    if (typeof localStorage === 'undefined') return null;
    try {
        const raw = localStorage.getItem(KEY_PREFIX + platform);
        if (!raw) return null;
        const parsed: unknown = JSON.parse(raw);
        if (!isValidSnapshot(parsed)) return null;
        return parsed;
    } catch {
        return null;
    }
}

/** Read all stored snapshots for a platform (newest first). */
export function loadSnapshotHistory(platform: string): AnalysisSnapshot[] {
    if (typeof localStorage === 'undefined') return [];
    try {
        const raw = localStorage.getItem(HISTORY_PREFIX + platform);
        const list: AnalysisSnapshot[] = raw
            ? (JSON.parse(raw) as unknown[]).filter(isValidSnapshot)
            : [];
        if (list.length > 0) {
            return list.sort((a, b) => b.capturedAt - a.capturedAt);
        }
        // Seed history from legacy single-snapshot key if present.
        const latest = loadSnapshot(platform);
        return latest ? [latest] : [];
    } catch {
        const latest = loadSnapshot(platform);
        return latest ? [latest] : [];
    }
}

/**
 * Persist a snapshot, replacing the latest key and appending to bounded history.
 * Returns `false` if storage quota was exceeded or unavailable.
 */
export function saveSnapshot(snapshot: AnalysisSnapshot): boolean {
    if (typeof localStorage === 'undefined') return false;
    try {
        localStorage.setItem(KEY_PREFIX + snapshot.platform, JSON.stringify(snapshot));
        const existing = loadSnapshotHistory(snapshot.platform).filter(
            (s) => s.capturedAt !== snapshot.capturedAt,
        );
        const nextHistory = [snapshot, ...existing].slice(0, MAX_HISTORY);
        try {
            localStorage.setItem(
                HISTORY_PREFIX + snapshot.platform,
                JSON.stringify(nextHistory),
            );
        } catch {
            // If full history exceeds quota, keep latest snapshot only.
        }
        return true;
    } catch {
        // Quota exceeded or storage disabled — tracking is best-effort.
        return false;
    }
}

/** Remove a single snapshot by timestamp from history (and update latest). */
export function deleteSnapshotByTime(platform: string, capturedAt: number): AnalysisSnapshot[] {
    if (typeof localStorage === 'undefined') return [];
    const remaining = loadSnapshotHistory(platform).filter((s) => s.capturedAt !== capturedAt);
    try {
        localStorage.setItem(HISTORY_PREFIX + platform, JSON.stringify(remaining));
        if (remaining.length > 0) {
            localStorage.setItem(KEY_PREFIX + platform, JSON.stringify(remaining[0]));
        } else {
            localStorage.removeItem(KEY_PREFIX + platform);
        }
    } catch {
        // ignore
    }
    return remaining;
}

/** Remove all stored snapshots for a platform (used by "reset"). */
export function clearSnapshot(platform: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.removeItem(KEY_PREFIX + platform);
        localStorage.removeItem(HISTORY_PREFIX + platform);
    } catch {
        // ignore
    }
}

/** Serialize platform snapshot history to a JSON backup string. */
export function exportSnapshotsJson(platform: string): string {
    return JSON.stringify(
        {
            version: 1,
            platform,
            exportedAt: Date.now(),
            snapshots: loadSnapshotHistory(platform),
        },
        null,
        2,
    );
}

/**
 * Import snapshots from a JSON backup string (either `{ snapshots: [...] }` or
 * a single `AnalysisSnapshot`). Merges safely and returns the count imported.
 */
export function importSnapshotsJson(platform: string, jsonText: string): number {
    const parsed: unknown = JSON.parse(jsonText);
    const incoming: AnalysisSnapshot[] = [];

    if (isValidSnapshot(parsed)) {
        incoming.push({ ...parsed, platform });
    } else if (
        parsed &&
        typeof parsed === 'object' &&
        Array.isArray((parsed as { snapshots?: unknown }).snapshots)
    ) {
        for (const item of (parsed as { snapshots: unknown[] }).snapshots) {
            if (isValidSnapshot(item)) {
                incoming.push({ ...item, platform });
            }
        }
    }

    if (incoming.length === 0) return 0;

    const byTime = new Map<number, AnalysisSnapshot>();
    for (const snap of loadSnapshotHistory(platform)) {
        byTime.set(snap.capturedAt, snap);
    }
    for (const snap of incoming) {
        byTime.set(snap.capturedAt, snap);
    }

    const merged = Array.from(byTime.values())
        .sort((a, b) => b.capturedAt - a.capturedAt)
        .slice(0, MAX_HISTORY);

    try {
        localStorage.setItem(KEY_PREFIX + platform, JSON.stringify(merged[0]));
        localStorage.setItem(HISTORY_PREFIX + platform, JSON.stringify(merged));
    } catch {
        // Best-effort if storage is full.
    }
    return incoming.length;
}
