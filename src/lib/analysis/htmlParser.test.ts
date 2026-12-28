import { describe, expect, it } from 'vitest';
import { parseMetaHtmlList } from './htmlParser';

describe('parseMetaHtmlList', () => {
    it('extracts Instagram usernames, profile URLs, and dates from HTML export', () => {
        const html = `
            <div><a href="https://www.instagram.com/_u/alice_dev">alice_dev</a><div>Jan 15, 2026 9:30 am</div></div>
            <div><a href="https://www.instagram.com/bob_id/">bob_id</a><div>Dec 01, 2025 1:05 pm</div></div>
            <div><a href="https://www.instagram.com/bob_id/">bob_id</a><div>Dec 01, 2025 1:05 pm</div></div>
        `;
        const users = parseMetaHtmlList(html, 'instagram');
        expect(users).toHaveLength(2);
        expect(users[0].username).toBe('alice_dev');
        expect(users[0].href).toBe('https://www.instagram.com/alice_dev');
        expect(users[0].timestamp).toBeGreaterThan(0);
        expect(users[1].username).toBe('bob_id');
    });

    it('extracts Threads handles and skips non-profile links', () => {
        const html = `
            <a href="https://www.threads.net/@carol">carol</a><span>Mar 10, 2026</span>
            <a href="https://www.instagram.com/explore">Explore</a>
        `;
        const users = parseMetaHtmlList(html, 'threads');
        expect(users).toHaveLength(1);
        expect(users[0].username).toBe('carol');
        expect(users[0].href).toBe('https://www.threads.net/@carol');
    });
});
