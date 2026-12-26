/**
 * Zero-dependency 5-field cron expression parser + next run calculator.
 * Format: minute hour day-of-month month day-of-week
 */

export interface CronResult {
    valid: boolean;
    error?: string;
    description: string;
    nextRuns: Date[];
}

export const CRON_PRESETS: Array<{ label: string; expr: string }> = [
    { label: 'Every minute', expr: '* * * * *' },
    { label: 'Every 15 minutes', expr: '*/15 * * * *' },
    { label: 'Every hour', expr: '0 * * * *' },
    { label: 'Daily at 09:00', expr: '0 9 * * *' },
    { label: 'Weekdays at 08:30', expr: '30 8 * * 1-5' },
    { label: 'Every Sunday 00:00', expr: '0 0 * * 0' },
    { label: '1st of month 00:00', expr: '0 0 1 * *' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseField(raw: string, min: number, max: number): Set<number> | null {
    const result = new Set<number>();
    const parts = raw.split(',');
    for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed) return null;

        if (trimmed === '*') {
            for (let i = min; i <= max; i++) result.add(i);
            continue;
        }

        const stepMatch = trimmed.match(/^(\*|\d+(?:-\d+)?)\/(\d+)$/);
        if (stepMatch) {
            const step = Number(stepMatch[2]);
            if (!Number.isInteger(step) || step <= 0) return null;
            let start = min;
            let end = max;
            if (stepMatch[1] !== '*') {
                if (stepMatch[1].includes('-')) {
                    const [a, b] = stepMatch[1].split('-').map(Number);
                    start = a;
                    end = b;
                } else {
                    start = Number(stepMatch[1]);
                }
            }
            if (start < min || end > max || start > end) return null;
            for (let i = start; i <= end; i += step) result.add(i);
            continue;
        }

        if (trimmed.includes('-')) {
            const [a, b] = trimmed.split('-').map(Number);
            if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max || a > b) {
                return null;
            }
            for (let i = a; i <= b; i++) result.add(i);
            continue;
        }

        const num = Number(trimmed);
        if (!Number.isInteger(num) || num < min || num > max) return null;
        result.add(num);
    }
    return result.size > 0 ? result : null;
}

function describeField(raw: string, names?: string[]): string {
    if (raw === '*') return 'every';
    if (raw.startsWith('*/')) return `every ${raw.slice(2)}`;
    if (names) {
        const num = Number(raw);
        if (Number.isInteger(num) && names[num]) return names[num];
    }
    return raw;
}

export function parseCron(expr: string, count = 5, fromDate = new Date()): CronResult {
    const trimmed = expr.trim();
    const fields = trimmed.split(/\s+/);
    if (fields.length !== 5) {
        return {
            valid: false,
            error: 'Expected 5 fields: minute hour day-of-month month day-of-week',
            description: '',
            nextRuns: [],
        };
    }

    const [minRaw, hourRaw, domRaw, monRaw, dowRaw] = fields;
    const mins = parseField(minRaw, 0, 59);
    const hours = parseField(hourRaw, 0, 23);
    const doms = parseField(domRaw, 1, 31);
    const mons = parseField(monRaw, 1, 12);
    const dows = parseField(dowRaw, 0, 6);

    if (!mins || !hours || !doms || !mons || !dows) {
        return {
            valid: false,
            error: 'Invalid field range or syntax in cron expression.',
            description: '',
            nextRuns: [],
        };
    }

    const descParts: string[] = [];
    if (minRaw === '*' && hourRaw === '*') {
        descParts.push('Every minute');
    } else if (minRaw.startsWith('*/') && hourRaw === '*') {
        descParts.push(`Every ${minRaw.slice(2)} minutes`);
    } else if (/^\d+$/.test(minRaw) && hourRaw === '*') {
        descParts.push(`At minute ${minRaw.padStart(2, '0')} past every hour`);
    } else if (/^\d+$/.test(minRaw) && /^\d+$/.test(hourRaw)) {
        descParts.push(`At ${hourRaw.padStart(2, '0')}:${minRaw.padStart(2, '0')}`);
    } else {
        descParts.push(`Minute (${describeField(minRaw)}), hour (${describeField(hourRaw)})`);
    }
    if (domRaw !== '*') descParts.push(`on day ${domRaw}`);
    if (monRaw !== '*') {
        const mLabel = /^\d+$/.test(monRaw) ? MONTHS[Number(monRaw) - 1] ?? monRaw : monRaw;
        descParts.push(`in ${mLabel}`);
    }
    if (dowRaw !== '*') {
        descParts.push(`on ${describeField(dowRaw, WEEKDAYS)}`);
    }

    // Search forward up to 1 year (525,600 minutes).
    const nextRuns: Date[] = [];
    const cursor = new Date(fromDate.getTime());
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);

    const maxIterations = 525_600;
    for (let i = 0; i < maxIterations && nextRuns.length < count; i++) {
        if (
            mins.has(cursor.getMinutes()) &&
            hours.has(cursor.getHours()) &&
            doms.has(cursor.getDate()) &&
            mons.has(cursor.getMonth() + 1) &&
            dows.has(cursor.getDay())
        ) {
            nextRuns.push(new Date(cursor.getTime()));
        }
        cursor.setMinutes(cursor.getMinutes() + 1);
    }

    return {
        valid: true,
        description: descParts.join(' '),
        nextRuns,
    };
}
