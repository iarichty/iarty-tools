/**
 * Pure, worker-safe parser for Meta (Instagram / Threads) HTML exports.
 *
 * Meta Accounts Center defaults to HTML format instead of JSON. Each follower
 * or following row appears as an anchor link to the user's profile followed
 * closely by a human-readable date string.
 */
import type { ConnectionUser } from './types';

const ANCHOR_RE =
    /<a\b[^>]*href=["'](https?:\/\/(?:www\.)?(?:instagram|threads)\.(?:com|net)\/([^"'/?#\s]+)\/?[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;

const DATE_TEXT_RE =
    /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}(?:\s+\d{1,2}:\d{2}\s*(?:am|pm)?)?/i;

function stripTags(html: string): string {
    return html.replace(/<[^>]+>/g, '').trim();
}

export function parseMetaHtmlList(
    html: string,
    platform: 'instagram' | 'threads' = 'instagram',
): ConnectionUser[] {
    const users: ConnectionUser[] = [];
    const seen = new Set<string>();
    const matches = Array.from(html.matchAll(ANCHOR_RE));

    for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        const rawHref = m[1];
        const slug = (m[2] ?? '').replace(/^@/, '').trim();
        const label = stripTags(m[3] ?? '').replace(/^@/, '').trim();
        const username = slug && slug !== '_u' ? slug : label;

        if (!username) continue;
        const lower = username.toLowerCase();
        // Skip non-profile Meta navigation links.
        if (['explore', 'accounts', 'about', 'legal', 'privacy', 'p', 'reel', 'reels', 'stories'].includes(lower)) {
            continue;
        }
        if (seen.has(lower)) continue;
        seen.add(lower);

        // Look ahead slightly (up to next anchor or 260 chars) for a date string.
        const startIdx = (m.index ?? 0) + m[0].length;
        const nextAnchorIdx = matches[i + 1]?.index ?? html.length;
        const sliceEnd = Math.min(nextAnchorIdx, startIdx + 260);
        const betweenText = stripTags(html.slice(startIdx, sliceEnd));
        const dateMatch = betweenText.match(DATE_TEXT_RE);
        const timestamp = dateMatch ? Date.parse(dateMatch[0]) || 0 : 0;

        const href =
            platform === 'threads'
                ? `https://www.threads.net/@${username}`
                : rawHref.replace('/_u/', '/') || `https://www.instagram.com/${username}/`;

        users.push({ username, href, timestamp });
    }

    return users;
}
