import React, { useMemo, useState } from 'react';
import { FiCode, FiShare2, FiCheck } from 'react-icons/fi';
import { ToolCard } from './ToolCard';
import { evaluateRegex, REGEX_PRESETS } from '@/lib/devtools/regexTools';

const ALL_FLAGS = [
    { key: 'g', label: 'global' },
    { key: 'i', label: 'case-insensitive' },
    { key: 'm', label: 'multiline' },
    { key: 's', label: 'dotAll' },
];

function readInitialRegex() {
    if (typeof window === 'undefined') {
        return { p: REGEX_PRESETS[0].pattern, f: 'g', s: REGEX_PRESETS[0].sample };
    }
    const params = new URLSearchParams(window.location.search);
    return {
        p: params.get('p') ?? REGEX_PRESETS[0].pattern,
        f: params.get('f') ?? 'g',
        s: params.get('s') ?? REGEX_PRESETS[0].sample,
    };
}

export const RegexTesterTool: React.FC = () => {
    const init = useMemo(() => readInitialRegex(), []);
    const [pattern, setPattern] = useState(init.p);
    const [flags, setFlags] = useState(init.f);
    const [sample, setSample] = useState(init.s);
    const [shared, setShared] = useState(false);

    const handleShare = async () => {
        const url = new URL(window.location.href);
        url.searchParams.set('p', pattern);
        url.searchParams.set('f', flags);
        if (sample.length <= 500) url.searchParams.set('s', sample);
        else url.searchParams.delete('s');
        window.history.replaceState({}, '', url.toString());
        try {
            await navigator.clipboard.writeText(url.toString());
            setShared(true);
            setTimeout(() => setShared(false), 1800);
        } catch {
            // clipboard blocked
        }
    };

    const evalResult = useMemo(() => evaluateRegex(pattern, flags, sample), [pattern, flags, sample]);

    const toggleFlag = (f: string) => {
        setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
    };

    const highlighted = useMemo(() => {
        if (!evalResult.valid || evalResult.matches.length === 0) return null;
        const nodes: React.ReactNode[] = [];
        let cursor = 0;
        evalResult.matches.forEach((m, i) => {
            if (m.index < cursor) return;
            if (m.index > cursor) {
                nodes.push(<span key={`t-${i}`}>{sample.slice(cursor, m.index)}</span>);
            }
            nodes.push(
                <mark
                    key={`m-${i}`}
                    className="rounded bg-blue-500/25 px-0.5 text-blue-900 dark:bg-blue-400/30 dark:text-blue-100"
                >
                    {m.match || '∅'}
                </mark>,
            );
            cursor = m.end;
        });
        if (cursor < sample.length) {
            nodes.push(<span key="tail">{sample.slice(cursor)}</span>);
        }
        return nodes;
    }, [evalResult, sample]);

    return (
        <ToolCard
            title="Regex Tester"
            description="Test regular expressions live in your browser with highlighted matches and capture groups."
            icon={<FiCode className="w-5 h-5" />}
            badge="Live"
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
            onClear={() => {
                setPattern('');
                setSample('');
            }}
        >
            <div className="space-y-5">
                {/* Presets */}
                <div className="flex flex-wrap gap-2">
                    {REGEX_PRESETS.map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                                setPattern(preset.pattern);
                                setFlags(preset.flags);
                                setSample(preset.sample);
                            }}
                            className="rounded-lg border border-[var(--line)] bg-[var(--soft)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-blue-500 hover:text-blue-600"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>

                {/* Pattern + Flags */}
                <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <div className="flex items-center rounded-xl border border-[var(--line)] bg-[var(--soft)] px-3 py-2 font-mono text-sm">
                        <span className="mr-1 text-[var(--mut)]">/</span>
                        <input
                            value={pattern}
                            onChange={(e) => setPattern(e.target.value)}
                            placeholder="Enter regex pattern..."
                            className="w-full bg-transparent text-[var(--fg)] outline-none"
                        />
                        <span className="ml-1 text-[var(--mut)]">/{flags}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        {ALL_FLAGS.map((f) => {
                            const active = flags.includes(f.key);
                            return (
                                <button
                                    key={f.key}
                                    type="button"
                                    title={f.label}
                                    onClick={() => toggleFlag(f.key)}
                                    className={`rounded-lg border px-2.5 py-2 font-mono text-xs font-bold transition-colors ${
                                        active
                                            ? 'border-blue-600 bg-blue-600 text-white'
                                            : 'border-[var(--line)] bg-[var(--soft)] text-[var(--mut)] hover:text-[var(--fg)]'
                                    }`}
                                >
                                    {f.key}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {!evalResult.valid && (
                    <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700 dark:border-red-500/30 dark:bg-red-950/30 dark:text-red-300">
                        {evalResult.error}
                    </div>
                )}

                {/* Input text */}
                <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                        Test String
                    </label>
                    <textarea
                        rows={4}
                        value={sample}
                        onChange={(e) => setSample(e.target.value)}
                        placeholder="Paste sample text to match against..."
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 font-mono text-sm text-[var(--fg)] outline-none focus:border-blue-500"
                    />
                </div>

                {/* Highlighted preview */}
                <div>
                    <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                            Highlighted Output
                        </span>
                        <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                            {evalResult.matches.length} match{evalResult.matches.length === 1 ? '' : 'es'}
                            {evalResult.truncated ? ' (capped at 500)' : ''}
                        </span>
                    </div>
                    <div className="min-h-20 whitespace-pre-wrap break-words rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 font-mono text-sm text-[var(--fg)]">
                        {highlighted ?? (
                            <span className="text-[var(--mut)]">{sample || 'No matches'}</span>
                        )}
                    </div>
                </div>

                {/* Matches table */}
                {evalResult.matches.length > 0 && (
                    <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[var(--soft)] text-[var(--mut)]">
                                <tr>
                                    <th className="px-3 py-2 font-bold">#</th>
                                    <th className="px-3 py-2 font-bold">Index</th>
                                    <th className="px-3 py-2 font-bold">Match</th>
                                    <th className="px-3 py-2 font-bold">Groups</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--line)] font-mono">
                                {evalResult.matches.slice(0, 50).map((m, i) => (
                                    <tr key={`${m.index}-${i}`}>
                                        <td className="px-3 py-2 text-[var(--mut)]">{i + 1}</td>
                                        <td className="px-3 py-2 text-[var(--mut)]">
                                            {m.index}–{m.end}
                                        </td>
                                        <td className="px-3 py-2 font-semibold text-[var(--fg)]">
                                            {m.match || '(empty)'}
                                        </td>
                                        <td className="px-3 py-2 text-[var(--mut)]">
                                            {m.groups.length > 0 ? m.groups.join(', ') : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </ToolCard>
    );
};
