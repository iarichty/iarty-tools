import { useId, useMemo, useState } from 'react';
import type { AnalysisInsights } from '@/lib/analysis/types';
import { useI18n } from '@/context/useI18n';

interface Props {
    insights: AnalysisInsights;
    /** Accent colour for the bars (hex). */
    accent: string;
}

type ChartMode = 'monthly' | 'cumulative';

/**
 * Dependency-free follower-growth bar chart rendered as inline SVG, with
 * interactive hover tooltips and Monthly / Cumulative mode toggle.
 */
export default function GrowthChart({ insights, accent }: Props) {
    const { t } = useI18n();
    const titleId = useId();
    const [mode, setMode] = useState<ChartMode>('monthly');
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const data = useMemo(() => {
        if (mode === 'monthly') return insights.growth;
        let running = 0;
        return insights.growth.map((d) => {
            running += d.count;
            return { month: d.month, count: running };
        });
    }, [insights.growth, mode]);

    if (data.length < 2) {
        return (
            <div className="flex h-48 items-center justify-center rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500 dark:border-white/10">
                {t('insights.growthEmpty')}
            </div>
        );
    }

    const width = 720;
    const height = 200;
    const paddingX = 8;
    const paddingTop = 16;
    const baseline = height - 24;
    const max = Math.max(...data.map((d) => d.count), 1);
    const slot = (width - paddingX * 2) / data.length;
    const barWidth = Math.max(3, slot * 0.62);
    const hovered = hoveredIndex !== null ? data[hoveredIndex] : null;

    return (
        <figure className="relative w-full">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <figcaption
                    id={titleId}
                    className="text-xs font-black uppercase tracking-widest text-slate-400"
                >
                    {t('insights.growth')}
                    {hovered && (
                        <span className="ml-3 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold normal-case tracking-normal text-slate-700 dark:bg-white/10 dark:text-slate-200">
                            {hovered.month}: {hovered.count.toLocaleString()}
                        </span>
                    )}
                </figcaption>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-white/5">
                    <button
                        type="button"
                        onClick={() => setMode('monthly')}
                        className={`rounded-lg px-2.5 py-1 transition-colors ${
                            mode === 'monthly'
                                ? 'bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white'
                                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                        }`}
                    >
                        {t('insights.monthly')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('cumulative')}
                        className={`rounded-lg px-2.5 py-1 transition-colors ${
                            mode === 'cumulative'
                                ? 'bg-white text-slate-900 shadow-sm dark:bg-white/15 dark:text-white'
                                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                        }`}
                    >
                        {t('insights.cumulative')}
                    </button>
                </div>
            </div>

            <svg
                viewBox={`0 0 ${width} ${height}`}
                role="img"
                aria-labelledby={titleId}
                className="h-44 w-full"
                preserveAspectRatio="none"
                onMouseLeave={() => setHoveredIndex(null)}
            >
                {/* Baseline */}
                <line
                    x1={paddingX}
                    x2={width - paddingX}
                    y1={baseline}
                    y2={baseline}
                    className="stroke-slate-200 dark:stroke-white/10"
                    strokeWidth={1}
                />
                {data.map((d, i) => {
                    const barHeight = (d.count / max) * (baseline - paddingTop);
                    const x = paddingX + i * slot + (slot - barWidth) / 2;
                    const y = baseline - barHeight;
                    const isHovered = hoveredIndex === i;
                    return (
                        <g
                            key={d.month}
                            onMouseEnter={() => setHoveredIndex(i)}
                            onClick={() => setHoveredIndex(i)}
                            className="cursor-pointer"
                        >
                            {/* Wide invisible hit target for easy hover */}
                            <rect
                                x={paddingX + i * slot}
                                y={0}
                                width={slot}
                                height={baseline}
                                fill="transparent"
                            />
                            <rect
                                x={x}
                                y={y}
                                width={barWidth}
                                height={Math.max(barHeight, 2)}
                                rx={Math.min(4, barWidth / 2)}
                                fill={accent}
                                opacity={hoveredIndex === null || isHovered ? 0.9 : 0.35}
                            >
                                <title>{`${d.month}: ${d.count}`}</title>
                            </rect>
                        </g>
                    );
                })}
            </svg>
            <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-400">
                <span>{data[0].month}</span>
                <span>{data[data.length - 1].month}</span>
            </div>
        </figure>
    );
}
