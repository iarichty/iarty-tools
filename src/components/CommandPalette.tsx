import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiCornerDownLeft, FiSearch, FiX } from 'react-icons/fi';
import { useI18n } from '@/context/useI18n';
import { loadPinnedTools, recordRecentTool } from '@/lib/devtools/toolPrefs';
import { DEV_TOOLS_REGISTRY } from '@/lib/devtools/registry';

interface PaletteItem {
    id: string;
    label: string;
    group: string;
    path: string;
    keywords?: string;
    isDevTool?: boolean;
}

const ITEMS: PaletteItem[] = [
    { id: 'home', label: 'Home', group: 'Social', path: '/', keywords: 'landing overview' },
    { id: 'ig', label: 'Instagram Analyzer', group: 'Social', path: '/instagram', keywords: 'unfollower followers zip' },
    { id: 'tt', label: 'TikTok Analyzer', group: 'Social', path: '/tiktok', keywords: 'fans followers zip' },
    { id: 'threads', label: 'Threads Analyzer', group: 'Social', path: '/threads', keywords: 'meta followers zip' },
    { id: 'x', label: 'X (Twitter) Analyzer', group: 'Social', path: '/x', keywords: 'twitter archive zip' },
    { id: 'compare', label: 'Text List Diff', group: 'Social', path: '/compare', keywords: 'paste compare lists usernames csv' },
    { id: 'guide-ig', label: 'Instagram Export Guide', group: 'Guides', path: '/instagram/how-analyze-works', keywords: 'how to download export instagram' },
    { id: 'guide-tt', label: 'TikTok Export Guide', group: 'Guides', path: '/tiktok/how-analyze-works', keywords: 'how to download export tiktok' },
    { id: 'guide-threads', label: 'Threads Export Guide', group: 'Guides', path: '/threads/how-analyze-works', keywords: 'how to download export threads' },
    { id: 'guide-x', label: 'X Export Guide', group: 'Guides', path: '/x/how-analyze-works', keywords: 'how to download export twitter archive' },
    { id: 'dev-hub', label: 'Developer Tools Hub', group: 'Developer', path: '/developer', keywords: 'all utilities suite' },
    ...DEV_TOOLS_REGISTRY.map((tool) => ({
        id: tool.id,
        label: tool.name,
        group: 'Developer',
        path: tool.path,
        keywords: `${tool.description} ${tool.keywords}`,
        isDevTool: true,
    })),
];

export default function CommandPalette() {
    const { t } = useI18n();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const openPalette = () => {
        setQuery('');
        setActiveIndex(0);
        setOpen(true);
    };

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen((prev) => {
                    if (!prev) {
                        setQuery('');
                        setActiveIndex(0);
                    }
                    return !prev;
                });
            } else if (e.key === 'Escape') {
                setOpen(false);
            }
        };
        const onCustomOpen = () => openPalette();
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('iarty:open-palette', onCustomOpen);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('iarty:open-palette', onCustomOpen);
        };
    }, []);

    useEffect(() => {
        if (open) {
            const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
            return () => window.clearTimeout(timer);
        }
    }, [open]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        const pinned = loadPinnedTools();
        const matched = q
            ? ITEMS.filter(
                  (item) =>
                      item.label.toLowerCase().includes(q) ||
                      item.group.toLowerCase().includes(q) ||
                      (item.keywords?.toLowerCase().includes(q) ?? false),
              )
            : ITEMS;
        return [...matched].sort((a, b) => {
            const ap = pinned.includes(a.id) ? 1 : 0;
            const bp = pinned.includes(b.id) ? 1 : 0;
            return bp - ap;
        });
    }, [query]);

    const goTo = (item: PaletteItem) => {
        if (item.isDevTool) recordRecentTool(item.id);
        setOpen(false);
        navigate(item.path);
    };

    return (
        <AnimatePresence>
            {open && (
                <div
                    className="fixed inset-0 z-[100] flex items-start justify-center bg-black/40 p-4 pt-20 backdrop-blur-sm"
                    onClick={() => setOpen(false)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={t('palette.placeholder')}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: -12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -12 }}
                        transition={{ duration: 0.15 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-slate-950"
                    >
                        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-white/10">
                            <FiSearch className="shrink-0 text-slate-400" />
                            <input
                                ref={inputRef}
                                value={query}
                                onChange={(e) => {
                                    setQuery(e.target.value);
                                    setActiveIndex(0);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'ArrowDown') {
                                        e.preventDefault();
                                        setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
                                    } else if (e.key === 'ArrowUp') {
                                        e.preventDefault();
                                        setActiveIndex((i) => Math.max(i - 1, 0));
                                    } else if (e.key === 'Enter' && filtered[activeIndex]) {
                                        e.preventDefault();
                                        goTo(filtered[activeIndex]);
                                    }
                                }}
                                placeholder={t('palette.placeholder')}
                                className="w-full bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                            />
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label={t('common.close')}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                            >
                                <FiX />
                            </button>
                        </div>

                        <ul className="max-h-80 overflow-y-auto p-2">
                            {filtered.length === 0 && (
                                <li className="px-4 py-8 text-center text-sm text-slate-400">
                                    {t('results.empty')}
                                </li>
                            )}
                            {filtered.map((item, idx) => (
                                <li key={item.id}>
                                    <button
                                        type="button"
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onClick={() => goTo(item)}
                                        className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors ${
                                            idx === activeIndex
                                                ? 'bg-blue-600 text-white'
                                                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5'
                                        }`}
                                    >
                                        <span className="font-semibold">{item.label}</span>
                                        <span
                                            className={`flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                                                idx === activeIndex ? 'text-blue-100' : 'text-slate-400'
                                            }`}
                                        >
                                            {item.group}
                                            {idx === activeIndex && <FiCornerDownLeft />}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>

                        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400 dark:border-white/10">
                            <span>{t('palette.hint')}</span>
                            <kbd className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] dark:border-white/15">
                                Ctrl+K
                            </kbd>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
