import React, { useMemo, useState } from 'react';
import { FiCheck, FiClock, FiShare2 } from 'react-icons/fi';
import { ToolCard } from './ToolCard';
import { CRON_PRESETS, parseCron } from '@/lib/devtools/cronTools';

function readInitialCron(): string {
    if (typeof window === 'undefined') return '0 9 * * 1-5';
    const params = new URLSearchParams(window.location.search);
    return params.get('expr') ?? '0 9 * * 1-5';
}

export const CronParserTool: React.FC = () => {
    const [expr, setExpr] = useState(readInitialCron);
    const [count, setCount] = useState(5);
    const [shared, setShared] = useState(false);

    const parsed = useMemo(() => parseCron(expr, count), [expr, count]);

    const handleShare = async () => {
        const url = new URL(window.location.href);
        url.searchParams.set('expr', expr);
        window.history.replaceState({}, '', url.toString());
        try {
            await navigator.clipboard.writeText(url.toString());
            setShared(true);
            setTimeout(() => setShared(false), 1800);
        } catch {
            // clipboard blocked
        }
    };

    return (
        <ToolCard
            title="Cron Expression Parser"
            description="Decode 5-field cron schedules into plain English and preview upcoming execution times."
            icon={<FiClock className="w-5 h-5" />}
            badge="Schedule"
            actions={
                <button
                    type="button"
                    onClick={handleShare}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--soft)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-blue-500"
                >
                    {shared ? <FiCheck className="h-3.5 w-3.5 text-emerald-500" /> : <FiShare2 className="h-3.5 w-3.5" />}
                    <span>{shared ? 'Link copied!' : 'Share URL'}</span>
                </button>
            }
            onReset={() => {
                setExpr('0 9 * * 1-5');
                setCount(5);
            }}
        >
            <div className="space-y-5">
                <div className="flex flex-wrap gap-2">
                    {CRON_PRESETS.map((preset) => (
                        <button
                            key={preset.expr}
                            type="button"
                            onClick={() => setExpr(preset.expr)}
                            className="rounded-lg border border-[var(--line)] bg-[var(--soft)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-blue-500 hover:text-blue-600"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
                    <input
                        value={expr}
                        onChange={(e) => setExpr(e.target.value)}
                        placeholder="* * * * *"
                        className="rounded-xl border border-[var(--line)] bg-[var(--soft)] px-4 py-3 font-mono text-base font-bold text-[var(--fg)] outline-none focus:border-blue-500"
                    />
                    <select
                        value={count}
                        onChange={(e) => setCount(Number(e.target.value))}
                        className="rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 py-3 text-sm font-semibold text-[var(--fg)] outline-none"
                    >
                        <option value={5}>Next 5</option>
                        <option value={10}>Next 10</option>
                        <option value={20}>Next 20</option>
                    </select>
                </div>

                <p className="font-mono text-[11px] text-[var(--mut)]">
                    Fields: minute (0–59) · hour (0–23) · day (1–31) · month (1–12) · weekday (0–6, Sun=0)
                </p>

                {!parsed.valid ? (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                        {parsed.error}
                    </div>
                ) : (
                    <>
                        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 dark:border-blue-500/30 dark:bg-blue-950/30">
                            <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                                Meaning
                            </p>
                            <p className="mt-1 text-base font-bold text-[var(--fg)]">
                                {parsed.description}
                            </p>
                        </div>

                        <div>
                            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                                Upcoming Runs (local time)
                            </p>
                            <ul className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--soft)]">
                                {parsed.nextRuns.length === 0 && (
                                    <li className="px-4 py-3 text-xs text-[var(--mut)]">
                                        No matching run found in the next 12 months.
                                    </li>
                                )}
                                {parsed.nextRuns.map((dt, idx) => (
                                    <li
                                        key={dt.toISOString()}
                                        className="flex items-center justify-between px-4 py-2.5 font-mono text-xs"
                                    >
                                        <span className="text-[var(--mut)]">#{idx + 1}</span>
                                        <span className="font-semibold text-[var(--fg)]">
                                            {dt.toLocaleString()}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </>
                )}
            </div>
        </ToolCard>
    );
};
