/**
 * Pure, platform-agnostic list diff helper for comparing any two newline/comma
 * separated handle or item lists.
 */

export interface ListDiffOptions {
    caseSensitive?: boolean;
    stripAt?: boolean;
}

export interface ListDiffResult {
    listA: string[];
    listB: string[];
    onlyInA: string[]; // removed
    onlyInB: string[]; // added
    inBoth: string[]; // mutual
}

export function parseRawList(text: string, opts: ListDiffOptions = {}): string[] {
    const { stripAt = true } = opts;
    const seen = new Set<string>();
    const out: string[] = [];
    for (const part of text.split(/[\r\n,;]+/)) {
        let item = part.trim();
        if (!item) continue;
        if (stripAt) item = item.replace(/^@+/, '');
        if (!item) continue;
        const key = opts.caseSensitive ? item : item.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(item);
    }
    return out;
}

export function diffLists(
    rawA: string,
    rawB: string,
    opts: ListDiffOptions = {},
): ListDiffResult {
    const listA = parseRawList(rawA, opts);
    const listB = parseRawList(rawB, opts);
    const keyOf = (s: string) => (opts.caseSensitive ? s : s.toLowerCase());

    const setA = new Set(listA.map(keyOf));
    const setB = new Set(listB.map(keyOf));

    const onlyInA = listA.filter((item) => !setB.has(keyOf(item)));
    const onlyInB = listB.filter((item) => !setA.has(keyOf(item)));
    const inBoth = listA.filter((item) => setB.has(keyOf(item)));

    return { listA, listB, onlyInA, onlyInB, inBoth };
}
