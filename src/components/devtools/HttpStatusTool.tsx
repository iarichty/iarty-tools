import React, { useMemo, useState } from 'react';
import { FiGlobe } from 'react-icons/fi';
import { ToolCard } from './ToolCard';
import { HTTP_STATUS_CODES, type HttpStatusEntry } from '@/lib/devtools/networkTools';

const CATEGORIES: Array<'all' | HttpStatusEntry['category']> = ['all', '1xx', '2xx', '3xx', '4xx', '5xx'];

const BADGE_CLASS: Record<HttpStatusEntry['category'], string> = {
    '1xx': 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
    '2xx': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
    '3xx': 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
    '4xx': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    '5xx': 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

export const HttpStatusTool: React.FC = () => {
    const [query, setQuery] = useState('');
    const [cat, setCat] = useState<'all' | HttpStatusEntry['category']>('all');

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return HTTP_STATUS_CODES.filter((item) => {
            if (cat !== 'all' && item.category !== cat) return false;
            if (!q) return true;
            return (
                String(item.code).includes(q) ||
                item.name.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q)
            );
        });
    }, [query, cat]);

    return (
        <ToolCard
            title="HTTP Status Code Reference"
            description="Instant offline lookup for HTTP status codes (1xx–5xx) with concise explanations."
            icon={<FiGlobe className="w-5 h-5" />}
            badge="Cheat Sheet"
        >
            <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search code or name (e.g. 429, forbidden)..."
                        className="w-full max-w-sm rounded-xl border border-[var(--line)] bg-[var(--soft)] px-4 py-2 text-sm text-[var(--fg)] outline-none focus:border-blue-500"
                    />
                    <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.map((c) => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setCat(c)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                                    cat === c
                                        ? 'bg-blue-600 text-white'
                                        : 'border border-[var(--line)] bg-[var(--soft)] text-[var(--mut)]'
                                }`}
                            >
                                {c === 'all' ? 'All' : c}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((item) => (
                        <div key={item.code} className="rounded-xl border border-[var(--line)] bg-[var(--soft)] p-4">
                            <div className="flex items-center gap-2">
                                <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-black ${BADGE_CLASS[item.category]}`}>
                                    {item.code}
                                </span>
                                <span className="text-sm font-bold text-[var(--fg)]">{item.name}</span>
                            </div>
                            <p className="mt-2 text-xs text-[var(--mut)]">{item.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        </ToolCard>
    );
};
