import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiCopy, FiDownload, FiGitMerge } from 'react-icons/fi';
import HelmetContainer from '@/components/HelmetContainer';
import { diffLists } from '@/lib/analysis/listDiff';
import { downloadBlob } from '@/lib/export';

function ResultBucket({
    title,
    items,
    color,
    filename,
}: {
    title: string;
    items: string[];
    color: string;
    filename: string;
}) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(items.join('\n'));
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // clipboard blocked
        }
    };

    const handleCsv = () => {
        const csv = '\uFEFFitem\n' + items.map((s) => `"${s.replace(/"/g, '""')}"`).join('\n');
        downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
    };

    return (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className={`text-xs font-black uppercase tracking-wider ${color}`}>
                    {title} ({items.length})
                </h3>
                {items.length > 0 && (
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={handleCopy}
                            className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--soft)] hover:text-[var(--fg)]"
                            title="Copy list"
                        >
                            {copied ? <FiCheck className="h-3.5 w-3.5 text-emerald-500" /> : <FiCopy className="h-3.5 w-3.5" />}
                        </button>
                        <button
                            type="button"
                            onClick={handleCsv}
                            className="rounded-lg p-1 text-[var(--mut)] hover:bg-[var(--soft)] hover:text-[var(--fg)]"
                            title="Export CSV"
                        >
                            <FiDownload className="h-3.5 w-3.5" />
                        </button>
                    </div>
                )}
            </div>
            <div className="max-h-56 space-y-1 overflow-y-auto font-mono text-xs text-[var(--fg)]">
                {items.length === 0 && <p className="text-[var(--mut)]">None</p>}
                {items.map((item) => (
                    <div key={item} className="truncate rounded-md bg-[var(--soft)] px-2.5 py-1">
                        {item}
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function CompareListsPage() {
    const [rawA, setRawA] = useState('@alice\n@bob\n@carol\n@dave');
    const [rawB, setRawB] = useState('bob\ncarol\neve\nfrank');
    const [caseSensitive, setCaseSensitive] = useState(false);
    const [stripAt, setStripAt] = useState(true);

    const diff = useMemo(
        () => diffLists(rawA, rawB, { caseSensitive, stripAt }),
        [rawA, rawB, caseSensitive, stripAt],
    );

    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
            <HelmetContainer
                title="Universal List Diff & Username Comparator — IARTY Tools"
                description="Compare any two username, email, or text lists locally. Instantly find added, removed, and mutual entries with CSV export."
                path="/compare"
            />

            <div className="mb-6">
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--mut)] hover:text-[var(--blue)] mb-4"
                >
                    <FiArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Home</span>
                </Link>
                <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] rounded-xl">
                        <FiGitMerge className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-4xl font-black text-[var(--fg)] tracking-tight">
                            Universal List Diff
                        </h1>
                        <p className="text-xs sm:text-sm text-[var(--mut)] mt-1">
                            Paste any two lists (Instagram, TikTok, Discord, GitHub, emails, CSV) — 100% client-side.
                        </p>
                    </div>
                </div>
            </div>

            <div className="mb-4 flex flex-wrap gap-4 text-xs font-semibold text-[var(--fg)]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={stripAt}
                        onChange={(e) => setStripAt(e.target.checked)}
                        className="accent-blue-600"
                    />
                    Strip leading @
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={caseSensitive}
                        onChange={(e) => setCaseSensitive(e.target.checked)}
                        className="accent-blue-600"
                    />
                    Case-sensitive
                </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2 mb-6">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
                    <div className="mb-2 flex justify-between text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                        <span>List A (Old / Source)</span>
                        <span>{diff.listA.length} unique</span>
                    </div>
                    <textarea
                        rows={8}
                        value={rawA}
                        onChange={(e) => setRawA(e.target.value)}
                        placeholder="One item per line, or comma-separated..."
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 font-mono text-xs text-[var(--fg)] outline-none focus:border-blue-500"
                    />
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
                    <div className="mb-2 flex justify-between text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                        <span>List B (New / Target)</span>
                        <span>{diff.listB.length} unique</span>
                    </div>
                    <textarea
                        rows={8}
                        value={rawB}
                        onChange={(e) => setRawB(e.target.value)}
                        placeholder="One item per line, or comma-separated..."
                        className="w-full rounded-xl border border-[var(--line)] bg-[var(--soft)] p-3 font-mono text-xs text-[var(--fg)] outline-none focus:border-blue-500"
                    />
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <ResultBucket
                    title="Removed (Only in A)"
                    items={diff.onlyInA}
                    color="text-red-600 dark:text-red-400"
                    filename="only-in-a"
                />
                <ResultBucket
                    title="Added (Only in B)"
                    items={diff.onlyInB}
                    color="text-emerald-600 dark:text-emerald-400"
                    filename="only-in-b"
                />
                <ResultBucket
                    title="In Both (Mutual)"
                    items={diff.inBoth}
                    color="text-blue-600 dark:text-blue-400"
                    filename="in-both"
                />
            </div>
        </div>
    );
}
