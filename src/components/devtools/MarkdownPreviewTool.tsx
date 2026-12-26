import React, { useMemo, useState } from 'react';
import { FiFileText } from 'react-icons/fi';
import { CopyButton, DownloadButton, ToolCard } from './ToolCard';
import { markdownToHtml } from '@/lib/devtools/markdownTools';

const SAMPLE_MD = `# IARTY Tools Markdown Preview

Write **bold**, *italic*, ~~strikethrough~~, or \`inline code\` locally.

> Zero server uploads — HTML is escaped automatically against XSS.

- Live preview
- Export HTML file
- Copy raw HTML

\`\`\`ts
console.log('100% client-side');
\`\`\`

[Open Developer Hub](https://tools.iarty.biz.id/developer)`;

export const MarkdownPreviewTool: React.FC = () => {
    const [md, setMd] = useState(SAMPLE_MD);
    const html = useMemo(() => markdownToHtml(md), [md]);

    return (
        <ToolCard
            title="Markdown Live Preview"
            description="Write Markdown with instant XSS-safe preview and export clean HTML — 100% offline."
            icon={<FiFileText className="w-5 h-5" />}
            badge="Export HTML"
            actions={
                <>
                    <CopyButton text={html} label="Copy HTML" />
                    <DownloadButton filename="document.html" content={html} mimeType="text/html" label="Download HTML" />
                </>
            }
            onClear={() => setMd('')}
        >
            <div className="grid gap-4 lg:grid-cols-2">
                <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                        Markdown Input
                    </label>
                    <textarea
                        rows={14}
                        value={md}
                        onChange={(e) => setMd(e.target.value)}
                        placeholder="Type Markdown here..."
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 font-mono text-sm text-[var(--fg)] outline-none focus:border-blue-500"
                    />
                </div>
                <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                        Live Preview
                    </label>
                    <div
                        className="min-h-[21rem] rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4 text-sm text-[var(--fg)]"
                        dangerouslySetInnerHTML={{ __html: html }}
                    />
                </div>
            </div>
        </ToolCard>
    );
};
