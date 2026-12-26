import { describe, expect, it } from 'vitest';
import { evaluateRegex } from './regexTools';
import { parseCron } from './cronTools';

describe('evaluateRegex', () => {
    it('finds global matches and capture groups', () => {
        const res = evaluateRegex('(\\d{4})-(\\d{2})-(\\d{2})', 'g', 'Dates: 2026-01-05 and 2026-12-26.');
        expect(res.valid).toBe(true);
        expect(res.matches).toHaveLength(2);
        expect(res.matches[0].match).toBe('2026-01-05');
        expect(res.matches[0].groups).toEqual(['2026', '01', '05']);
    });

    it('reports invalid regex syntax', () => {
        const res = evaluateRegex('[unclosed', 'g', 'abc');
        expect(res.valid).toBe(false);
        expect(res.error).toBeTruthy();
    });

    it('handles empty pattern safely', () => {
        const res = evaluateRegex('', 'g', 'hello');
        expect(res.valid).toBe(true);
        expect(res.matches).toEqual([]);
    });
});

describe('parseCron', () => {
    it('parses weekday schedule and computes next runs', () => {
        const start = new Date('2026-12-26T00:00:00Z'); // Saturday
        const res = parseCron('0 9 * * 1-5', 3, start);
        expect(res.valid).toBe(true);
        expect(res.nextRuns).toHaveLength(3);
        for (const run of res.nextRuns) {
            expect(run.getDay()).toBeGreaterThanOrEqual(1);
            expect(run.getDay()).toBeLessThanOrEqual(5);
            expect(run.getHours()).toBe(9);
            expect(run.getMinutes()).toBe(0);
        }
    });

    it('rejects malformed expressions', () => {
        expect(parseCron('invalid cron').valid).toBe(false);
        expect(parseCron('99 0 * * *').valid).toBe(false);
    });
});
