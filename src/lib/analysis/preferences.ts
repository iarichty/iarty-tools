/**
 * Client-side per-platform user preferences:
 * - Ignored / Whitelisted usernames (hidden from "Not Following Back" clutter)
 * - Reviewed / Done usernames (track cleanup progress across sessions)
 *
 * Stored purely in `localStorage`. Never leaves the browser.
 */

const IGNORE_PREFIX = 'iarty.ignore.';
const REVIEWED_PREFIX = 'iarty.reviewed.';

function readSet(key: string): Set<string> {
    if (typeof localStorage === 'undefined') return new Set();
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return new Set();
        return new Set(
            parsed.filter((item): item is string => typeof item === 'string' && item.length > 0),
        );
    } catch {
        return new Set();
    }
}

function writeSet(key: string, values: Set<string>): void {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(key, JSON.stringify(Array.from(values).sort()));
    } catch {
        // Storage full or disabled; best-effort only.
    }
}

export function normalizeHandle(username: string): string {
    return username.trim().replace(/^@+/, '').toLowerCase();
}

export function loadIgnoredSet(platform: string): Set<string> {
    return readSet(IGNORE_PREFIX + platform);
}

export function saveIgnoredSet(platform: string, set: Set<string>): void {
    writeSet(IGNORE_PREFIX + platform, set);
}

export function loadReviewedSet(platform: string): Set<string> {
    return readSet(REVIEWED_PREFIX + platform);
}

export function saveReviewedSet(platform: string, set: Set<string>): void {
    writeSet(REVIEWED_PREFIX + platform, set);
}

export function clearPlatformPreferences(platform: string): void {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.removeItem(IGNORE_PREFIX + platform);
        localStorage.removeItem(REVIEWED_PREFIX + platform);
    } catch {
        // ignore
    }
}
