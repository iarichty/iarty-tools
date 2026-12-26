/**
 * Pure client-side Regex tester utilities.
 */

export interface RegexMatchItem {
    index: number;
    end: number;
    match: string;
    groups: string[];
}

export interface RegexEvalResult {
    valid: boolean;
    error?: string;
    matches: RegexMatchItem[];
    truncated?: boolean;
}

const MAX_MATCHES = 500;

export const REGEX_PRESETS: Array<{ label: string; pattern: string; flags: string; sample: string }> = [
    {
        label: 'Email',
        pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}',
        flags: 'g',
        sample: 'Contact hello@iarty.biz.id or support@example.com for help.',
    },
    {
        label: 'URL',
        pattern: 'https?:\\/\\/[\\w.-]+(?:\\:[0-9]+)?(?:\\/[^\\s]*)?',
        flags: 'g',
        sample: 'Visit https://tools.iarty.biz.id/developer or http://localhost:5173/instagram.',
    },
    {
        label: 'Indonesian Phone',
        pattern: '(?:\\+62|62|0)8[1-9][0-9]{7,10}',
        flags: 'g',
        sample: 'WA: 081234567890 or +6285612345678 (invalid: 071234).',
    },
    {
        label: 'Hex Color',
        pattern: '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\\b',
        flags: 'g',
        sample: 'Brand blue #2563eb, purple #9333ea, white #fff.',
    },
    {
        label: 'ISO Date (YYYY-MM-DD)',
        pattern: '\\b(\\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])\\b',
        flags: 'g',
        sample: 'Releases: 2026-01-15, 2026-12-26, invalid 2026-13-40.',
    },
];

export function evaluateRegex(pattern: string, flags: string, text: string): RegexEvalResult {
    if (!pattern) return { valid: true, matches: [] };
    try {
        // Deduplicate & sanitize flags.
        const cleanFlags = Array.from(new Set(flags.split('')))
            .filter((f) => 'gimsuyd'.includes(f))
            .join('');
        const re = new RegExp(pattern, cleanFlags);
        const matches: RegexMatchItem[] = [];

        if (cleanFlags.includes('g')) {
            let m: RegExpExecArray | null;
            let guard = 0;
            while ((m = re.exec(text)) !== null) {
                matches.push({
                    index: m.index,
                    end: m.index + m[0].length,
                    match: m[0],
                    groups: m.slice(1).map((g) => g ?? ''),
                });
                if (m[0].length === 0) {
                    re.lastIndex += 1;
                }
                guard += 1;
                if (guard >= MAX_MATCHES) {
                    return { valid: true, matches, truncated: true };
                }
            }
        } else {
            const m = re.exec(text);
            if (m) {
                matches.push({
                    index: m.index,
                    end: m.index + m[0].length,
                    match: m[0],
                    groups: m.slice(1).map((g) => g ?? ''),
                });
            }
        }

        return { valid: true, matches };
    } catch (err) {
        return {
            valid: false,
            error: err instanceof Error ? err.message : 'Invalid regular expression',
            matches: [],
        };
    }
}
