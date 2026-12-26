/**
 * Local-only persistence for pinned (favorite) and recently used developer tools.
 */

const PINNED_KEY = 'iarty.devtools.pinned';
const RECENT_KEY = 'iarty.devtools.recent';
const MAX_RECENT = 6;

function readList(key: string): string[] {
    if (typeof localStorage === 'undefined') return [];
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed)
            ? parsed.filter((x): x is string => typeof x === 'string')
            : [];
    } catch {
        return [];
    }
}

function writeList(key: string, items: string[]): void {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(key, JSON.stringify(items));
    } catch {
        // best-effort
    }
}

export function loadPinnedTools(): string[] {
    return readList(PINNED_KEY);
}

export function togglePinnedTool(id: string): string[] {
    const current = loadPinnedTools();
    const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [id, ...current];
    writeList(PINNED_KEY, next);
    return next;
}

export function loadRecentTools(): string[] {
    return readList(RECENT_KEY);
}

export function recordRecentTool(id: string): string[] {
    const current = loadRecentTools().filter((x) => x !== id);
    const next = [id, ...current].slice(0, MAX_RECENT);
    writeList(RECENT_KEY, next);
    return next;
}
