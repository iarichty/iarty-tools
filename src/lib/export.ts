/**
 * Client-side result exporters: CSV, multi-file ZIP and a shareable summary
 * image (standard 1000x560 or IG Story 9:16 1080x1920). Everything runs in the
 * browser; nothing is uploaded.
 */
import { toCsv } from '@/lib/analysis/parsers';
import type { AnalysisResult, ConnectionUser, SnapshotDiff } from '@/lib/analysis/types';

/** Trigger a browser download for a Blob. */
export function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Give the browser a tick to start the download before revoking.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Export a single named list as a CSV file. */
export function exportCsv(users: ConnectionUser[], filename: string): void {
    const csv = '\uFEFF' + toCsv(users); // BOM keeps Excel happy with UTF-8.
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename);
}

/** Export a JSON string as a downloadable file. */
export function exportJsonFile(jsonText: string, filename: string): void {
    downloadBlob(new Blob([jsonText], { type: 'application/json;charset=utf-8;' }), filename);
}

/** Export every result list (including mutuals, fans, optional extras & diff) as a ZIP of CSVs. */
export async function exportAllAsZip(
    result: AnalysisResult,
    platform: string,
    diff?: SnapshotDiff | null,
): Promise<void> {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();

    const lists: Array<{ file: string; users: ConnectionUser[] }> = [
        { file: 'followers.csv', users: result.followers },
        { file: 'following.csv', users: result.following },
        { file: 'not-following-back.csv', users: result.nonFollowbacks },
        { file: 'you-dont-follow-back.csv', users: result.notFollowingBack },
        { file: 'mutuals.csv', users: result.insights.mutuals },
        { file: 'fans.csv', users: result.insights.fans },
    ];

    if (result.extraLists?.pendingRequests?.length) {
        lists.push({ file: 'pending-requests.csv', users: result.extraLists.pendingRequests });
    }
    if (result.extraLists?.recentlyUnfollowed?.length) {
        lists.push({ file: 'recently-unfollowed.csv', users: result.extraLists.recentlyUnfollowed });
    }
    if (result.extraLists?.closeFriends?.length) {
        lists.push({ file: 'close-friends.csv', users: result.extraLists.closeFriends });
    }
    if (result.extraLists?.blockedProfiles?.length) {
        lists.push({ file: 'blocked-profiles.csv', users: result.extraLists.blockedProfiles });
    }
    if (result.extraLists?.hideStoryFrom?.length) {
        lists.push({ file: 'hide-story-from.csv', users: result.extraLists.hideStoryFrom });
    }

    if (diff) {
        lists.push(
            { file: 'diff-unfollowed-you.csv', users: diff.unfollowedYou },
            { file: 'diff-new-followers.csv', users: diff.newFollowers },
            { file: 'diff-you-unfollowed.csv', users: diff.youUnfollowed },
            { file: 'diff-you-now-follow.csv', users: diff.youNowFollow },
        );
    }

    for (const { file, users } of lists) {
        zip.file(file, '\uFEFF' + toCsv(users));
    }

    zip.file(
        'README.txt',
        `IARTY Tools export (${platform})\n` +
            `Generated: ${new Date().toISOString()}\n` +
            `All data was processed locally in the browser.\n`,
    );

    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, `${platform}-iarty-export.zip`);
}

export type SummaryImageFormat = 'standard' | 'story';

/**
 * Render a self-contained summary card directly onto a canvas (PNG) and download it.
 * Supports `standard` (1000x560 landscape) and `story` (1080x1920 9:16 vertical).
 */
export function exportSummaryImage(
    platform: string,
    result: AnalysisResult,
    format: SummaryImageFormat = 'standard',
): void {
    const isStory = format === 'story';
    const width = isStory ? 1080 : 1000;
    const height = isStory ? 1920 : 560;
    const scale = isStory ? 1 : 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(scale, scale);

    // Background gradient.
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#0f0f13');
    grad.addColorStop(1, '#1a1a24');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const padX = isStory ? 72 : 60;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${isStory ? 56 : 40}px Inter, system-ui, sans-serif`;
    ctx.fillText('IARTY Tools', padX, isStory ? 140 : 90);

    ctx.fillStyle = '#a855f7';
    ctx.font = `600 ${isStory ? 30 : 22}px Inter, system-ui, sans-serif`;
    ctx.fillText(`${platform.toUpperCase()} · connection report`, padX, isStory ? 194 : 128);

    const ratio =
        result.following.length > 0
            ? (result.followers.length / result.following.length).toFixed(2)
            : '0.00';

    const cards: Array<{ label: string; value: string; color: string }> = [
        { label: 'Followers', value: result.followers.length.toLocaleString('en-US'), color: '#60a5fa' },
        { label: 'Following', value: result.following.length.toLocaleString('en-US'), color: '#c084fc' },
        { label: 'Not Following Back', value: result.nonFollowbacks.length.toLocaleString('en-US'), color: '#f87171' },
        { label: "You Don't Follow Back", value: result.notFollowingBack.length.toLocaleString('en-US'), color: '#fb923c' },
    ];

    if (isStory) {
        cards.push(
            { label: 'Mutuals', value: result.insights.mutuals.length.toLocaleString('en-US'), color: '#ec4899' },
            { label: 'Follower Ratio', value: ratio, color: '#38bdf8' },
        );

        const cardW = (width - padX * 2 - 40) / 2;
        const cardH = 220;
        const startY = 300;
        cards.forEach((card, i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const x = padX + col * (cardW + 40);
            const y = startY + row * (cardH + 40);
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            roundRect(ctx, x, y, cardW, cardH, 32);
            ctx.fill();

            ctx.fillStyle = card.color;
            ctx.font = '800 76px Inter, system-ui, sans-serif';
            ctx.fillText(card.value, x + 36, y + 118);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '600 24px Inter, system-ui, sans-serif';
            ctx.fillText(card.label, x + 36, y + 168);
        });

        // Growth sparkline panel
        const growth = result.insights.growth;
        if (growth.length >= 2) {
            const boxX = padX;
            const boxY = 1120;
            const boxW = width - padX * 2;
            const boxH = 420;
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            roundRect(ctx, boxX, boxY, boxW, boxH, 32);
            ctx.fill();

            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 24px Inter, system-ui, sans-serif';
            ctx.fillText('FOLLOWER GROWTH', boxX + 36, boxY + 56);

            const max = Math.max(...growth.map((g) => g.count), 1);
            const chartX = boxX + 36;
            const chartY = boxY + 96;
            const chartW = boxW - 72;
            const chartH = 250;
            const slot = chartW / growth.length;
            const barW = Math.max(4, slot * 0.62);

            growth.forEach((g, i) => {
                const bh = Math.max(4, (g.count / max) * chartH);
                const x = chartX + i * slot + (slot - barW) / 2;
                const y = chartY + (chartH - bh);
                ctx.fillStyle = '#a855f7';
                roundRect(ctx, x, y, barW, bh, Math.min(6, barW / 2));
                ctx.fill();
            });

            ctx.fillStyle = '#64748b';
            ctx.font = '500 20px Inter, system-ui, sans-serif';
            ctx.fillText(growth[0].month, chartX, boxY + boxH - 30);
            const lastLabel = growth[growth.length - 1].month;
            ctx.fillText(lastLabel, chartX + chartW - ctx.measureText(lastLabel).width, boxY + boxH - 30);
        }

        ctx.fillStyle = '#64748b';
        ctx.font = '500 24px Inter, system-ui, sans-serif';
        ctx.fillText('Processed 100% locally · tools.iarty.biz.id', padX, height - 80);
    } else {
        const cardW = 415;
        const cardH = 150;
        const gapX = 50;
        const gapY = 40;
        const startY = 200;

        cards.forEach((card, i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const x = padX + col * (cardW + gapX);
            const y = startY + row * (cardH + gapY);

            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            roundRect(ctx, x, y, cardW, cardH, 24);
            ctx.fill();

            ctx.fillStyle = card.color;
            ctx.font = '800 64px Inter, system-ui, sans-serif';
            ctx.fillText(card.value, x + 30, y + 90);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '600 20px Inter, system-ui, sans-serif';
            ctx.fillText(card.label, x + 30, y + 125);
        });

        ctx.fillStyle = '#64748b';
        ctx.font = '500 18px Inter, system-ui, sans-serif';
        ctx.fillText(
            `Mutuals: ${result.insights.mutuals.length} · Ratio: ${ratio} · tools.iarty.biz.id`,
            padX,
            height - 40,
        );
    }

    canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, `${platform}-summary-${format}.png`);
    }, 'image/png');
}

/** Draw a rounded rectangle path on a 2D context. */
function roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}
