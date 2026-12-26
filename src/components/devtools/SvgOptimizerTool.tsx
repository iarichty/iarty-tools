import React, { useMemo, useState } from 'react';
import { FiFeather } from 'react-icons/fi';
import { CopyButton, DownloadButton, ToolCard } from './ToolCard';
import { optimizeSvg, svgToJsx } from '@/lib/devtools/markdownTools';

const SAMPLE_SVG = `<!-- Sample star icon -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon">
  <polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9 12 2" />
</svg>`;

export const SvgOptimizerTool: React.FC = () => {
    const [raw, setRaw] = useState(SAMPLE_SVG);
    const [mode, setMode] = useState<'svg' | 'jsx'>('svg');

    const output = useMemo(() => (mode === 'svg' ? optimizeSvg(raw) : svgToJsx(raw)), [raw, mode]);
    const savedBytes = Math.max(0, raw.length - optimizeSvg(raw).length);

    return (
        <ToolCard
            title="SVG Optimizer & JSX Converter"
            description="Minify inline SVG markup, strip comments/XML headers, or convert attributes to React JSX."
            icon={<FiFeather className="w-5 h-5" />}
            badge="JSX"
            actions={
                <>
                    <CopyButton text={output} label={mode === 'svg' ? 'Copy SVG' : 'Copy JSX'} />
                    <DownloadButton
                        filename={mode === 'svg' ? 'optimized.svg' : 'Icon.tsx'}
                        content={output}
                        mimeType={mode === 'svg' ? 'image/svg+xml' : 'text/plain'}
                        label="Download"
                    />
                </>
            }
            onClear={() => setRaw('')}
        >
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--soft)] p-0.5 text-xs font-bold">
                        <button
                            type="button"
                            onClick={() => setMode('svg')}
                            className={`rounded-lg px-3 py-1.5 ${mode === 'svg' ? 'bg-blue-600 text-white' : 'text-[var(--mut)]'}`}
                        >
                            Optimized SVG
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('jsx')}
                            className={`rounded-lg px-3 py-1.5 ${mode === 'jsx' ? 'bg-blue-600 text-white' : 'text-[var(--mut)]'}`}
                        >
                            React JSX
                        </button>
                    </div>
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        Saved {savedBytes} bytes ({raw.length} → {optimizeSvg(raw).length})
                    </span>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <textarea
                        rows={10}
                        value={raw}
                        onChange={(e) => setRaw(e.target.value)}
                        placeholder="Paste raw <svg>...</svg> here"
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 font-mono text-xs text-[var(--fg)] outline-none focus:border-blue-500"
                    />
                    <textarea
                        rows={10}
                        readOnly
                        value={output}
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 font-mono text-xs text-[var(--fg)] outline-none"
                    />
                </div>
            </div>
        </ToolCard>
    );
};
