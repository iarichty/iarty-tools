import { useId, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FiCheck, FiCheckSquare, FiChevronDown, FiCopy, FiDownload, FiEye, FiEyeOff, FiFilter, FiImage, FiSmartphone, FiSquare } from 'react-icons/fi';
import type { AnalysisResult, ConnectionUser, ResultTab, SnapshotDiff } from '@/lib/analysis/types';
import { filterAndSort } from '@/lib/analysis/parsers';
import {
    loadIgnoredSet,
    loadReviewedSet,
    normalizeHandle,
    saveIgnoredSet,
    saveReviewedSet,
} from '@/lib/analysis/preferences';
import { exportAllAsZip, exportCsv } from '@/lib/export';
import { useI18n } from '@/context/useI18n';
import SearchInput from './SearchInput';
import SortToggle from './SortToggle';
import UserCard from './UserCard';

const PAGE_SIZE = 120;

export interface ResultsPanelTheme {
    /** Classes for the wrapping card. */
    cardClassName: string;
    /** Classes for the header bar. */
    headerClassName: string;
    /** Classes for the segmented tab container. */
    tabListClassName: string;
    /** Classes for an active tab button. */
    tabActiveClassName: string;
    /** Classes for an inactive tab button. */
    tabInactiveClassName: string;
    /** Classes for the search input. */
    searchClassName: string;
    /** Active sort pill background. */
    sortAccentClassName: string;
    /** Active sort label colour. */
    sortActiveTextClassName: string;
    /** Classes for the scrollable grid container. */
    gridClassName: string;
    /** Avatar tile classes. */
    avatarClassName: string;
    /** Profile link classes. */
    linkClassName: string;
    /** Unique layout id for the sort pill animation. */
    sortLayoutId: string;
    /** Label shown before the date on each card. */
    dateLabel: string;
    /** Platform id, used for export filenames. */
    platform: string;
}

interface Props {
    result: AnalysisResult;
    theme: ResultsPanelTheme;
    diff?: SnapshotDiff | null;
    onExportPng?: () => void;
    onExportStory?: () => void;
}

/** Tabs + search + sort + whitelist/reviewed filters + paginated results grid. */
export default function ResultsPanel({ result, theme, diff, onExportPng, onExportStory }: Props) {
    const { t } = useI18n();
    const [activeTab, setActiveTab] = useState<ResultTab>('nonFollowbacks');
    const [query, setQuery] = useState('');
    const [order, setOrder] = useState<'newest' | 'oldest'>('newest');
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [ignoredSet, setIgnoredSet] = useState<Set<string>>(() => loadIgnoredSet(theme.platform));
    const [reviewedSet, setReviewedSet] = useState<Set<string>>(() =>
        loadReviewedSet(theme.platform),
    );
    const [hideIgnored, setHideIgnored] = useState(true);
    const [hideReviewed, setHideReviewed] = useState(false);
    const [onlySuspicious, setOnlySuspicious] = useState(false);
    const [autoReviewOnOpen, setAutoReviewOnOpen] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [copied, setCopied] = useState(false);
    const [zipBusy, setZipBusy] = useState(false);
    const [popupBlocked, setPopupBlocked] = useState(false);
    const panelId = useId();
    const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

    const tabs = useMemo<Array<{ id: ResultTab; label: string }>>(() => {
        const base: Array<{ id: ResultTab; label: string }> = [
            { id: 'nonFollowbacks', label: t('tab.notFollowingBack') },
            { id: 'notFollowingBack', label: t('tab.youDontFollowBack') },
            { id: 'followers', label: t('tab.followers') },
            { id: 'following', label: t('tab.following') },
            { id: 'mutuals', label: t('tab.mutuals') },
            { id: 'fans', label: t('tab.fans') },
        ];
        const extras = result.extraLists;
        if (extras?.pendingRequests?.length) {
            base.push({ id: 'pendingRequests', label: t('tab.pendingRequests') });
        }
        if (extras?.recentlyUnfollowed?.length) {
            base.push({ id: 'recentlyUnfollowed', label: t('tab.recentlyUnfollowed') });
        }
        if (extras?.closeFriends?.length) {
            base.push({ id: 'closeFriends', label: t('tab.closeFriends') });
        }
        if (extras?.blockedProfiles?.length) {
            base.push({ id: 'blockedProfiles', label: t('tab.blockedProfiles') });
        }
        if (extras?.hideStoryFrom?.length) {
            base.push({ id: 'hideStoryFrom', label: t('tab.hideStoryFrom') });
        }
        return base;
    }, [result.extraLists, t]);

    const listFor = (tab: ResultTab): ConnectionUser[] => {
        switch (tab) {
            case 'mutuals':
                return result.insights.mutuals;
            case 'fans':
                return result.insights.fans;
            case 'pendingRequests':
                return result.extraLists?.pendingRequests ?? [];
            case 'recentlyUnfollowed':
                return result.extraLists?.recentlyUnfollowed ?? [];
            case 'closeFriends':
                return result.extraLists?.closeFriends ?? [];
            case 'blockedProfiles':
                return result.extraLists?.blockedProfiles ?? [];
            case 'hideStoryFrom':
                return result.extraLists?.hideStoryFrom ?? [];
            default:
                return result[tab];
        }
    };

    const rawList = listFor(activeTab);
    const filteredBase = useMemo(
        () => filterAndSort(rawList, query, order),
        [rawList, query, order],
    );

    const dateFiltered = useMemo(() => {
        if (!dateFrom && !dateTo) return filteredBase;
        const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : 0;
        const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : Infinity;
        return filteredBase.filter((u) => {
            if (!u.timestamp) return false;
            return u.timestamp >= fromMs && u.timestamp <= toMs;
        });
    }, [filteredBase, dateFrom, dateTo]);

    const visible = useMemo(() => {
        return dateFiltered.filter((u) => {
            const handle = normalizeHandle(u.username);
            if (hideIgnored && ignoredSet.has(handle)) return false;
            if (hideReviewed && reviewedSet.has(handle)) return false;
            if (onlySuspicious && !/\d{3,}$|_.*_|^user\d+/i.test(handle)) return false;
            return true;
        });
    }, [dateFiltered, hideIgnored, hideReviewed, onlySuspicious, ignoredSet, reviewedSet]);

    const tabReviewedTotal = useMemo(
        () => rawList.filter((u) => reviewedSet.has(normalizeHandle(u.username))).length,
        [rawList, reviewedSet],
    );
    const tabReviewedPct =
        rawList.length > 0 ? Math.round((tabReviewedTotal / rawList.length) * 100) : 0;

    const hiddenCount = dateFiltered.filter((u) =>
        ignoredSet.has(normalizeHandle(u.username)),
    ).length;
    const reviewedCount = dateFiltered.filter((u) =>
        reviewedSet.has(normalizeHandle(u.username)),
    ).length;
    const paged = useMemo(() => visible.slice(0, limit), [visible, limit]);

    const rowKey = (u: { username: string; href: string }) => `${u.username}::${u.href}`;

    const switchTab = (tab: ResultTab) => {
        setActiveTab(tab);
        setLimit(PAGE_SIZE);
    };

    const toggleSelect = (key: string) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const toggleIgnore = (username: string) => {
        const handle = normalizeHandle(username);
        setIgnoredSet((prev) => {
            const next = new Set(prev);
            if (next.has(handle)) next.delete(handle);
            else next.add(handle);
            saveIgnoredSet(theme.platform, next);
            return next;
        });
    };

    const toggleReviewed = (username: string) => {
        const handle = normalizeHandle(username);
        setReviewedSet((prev) => {
            const next = new Set(prev);
            if (next.has(handle)) next.delete(handle);
            else next.add(handle);
            saveReviewedSet(theme.platform, next);
            return next;
        });
    };

    const allVisibleSelected =
        visible.length > 0 && visible.every((u) => selected.has(rowKey(u)));

    const toggleSelectAll = () => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (allVisibleSelected) {
                visible.forEach((u) => next.delete(rowKey(u)));
            } else {
                visible.forEach((u) => next.add(rowKey(u)));
            }
            return next;
        });
    };

    const selectedVisible = useMemo(
        () => visible.filter((u) => selected.has(rowKey(u))),
        [visible, selected],
    );

    const handleCopy = async () => {
        const target = selectedVisible.length > 0 ? selectedVisible : visible;
        const usernames = target.map((u) => u.username).join('\n');
        try {
            await navigator.clipboard.writeText(usernames);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Clipboard may be blocked; ignore silently.
        }
    };

    const handleExportCsv = () => {
        const target = selectedVisible.length > 0 ? selectedVisible : visible;
        exportCsv(target, `${theme.platform}-${activeTab}.csv`);
    };

    const handleExportZip = async () => {
        setZipBusy(true);
        try {
            await exportAllAsZip(result, theme.platform, diff);
        } finally {
            setZipBusy(false);
        }
    };

    const handleBatchReview = () => {
        setReviewedSet((prev) => {
            const next = new Set(prev);
            selectedVisible.forEach((u) => next.add(normalizeHandle(u.username)));
            saveReviewedSet(theme.platform, next);
            return next;
        });
    };

    const handleBatchIgnore = () => {
        setIgnoredSet((prev) => {
            const next = new Set(prev);
            selectedVisible.forEach((u) => next.add(normalizeHandle(u.username)));
            saveIgnoredSet(theme.platform, next);
            return next;
        });
        setSelected(new Set());
    };

    const handleOpenSelected = () => {
        const targets = selectedVisible.filter((u) => u.href);
        const blocked = targets.some(
            (u) => !window.open(u.href, '_blank', 'noopener,noreferrer'),
        );
        if (autoReviewOnOpen && targets.length > 0) {
            setReviewedSet((prev) => {
                const next = new Set(prev);
                targets.forEach((u) => next.add(normalizeHandle(u.username)));
                saveReviewedSet(theme.platform, next);
                return next;
            });
        }
        setPopupBlocked(blocked);
    };

    return (
        <div className={theme.cardClassName}>
            <div className={theme.headerClassName}>
                <div className="flex flex-col justify-between gap-6 md:flex-row">
                    <div
                        className={`${theme.tabListClassName} flex-wrap`}
                        role="tablist"
                        aria-label={t('a11y.resultCategory')}
                    >
                        {tabs.map((tab) => {
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`${panelId}-tab-${tab.id}`}
                                    aria-selected={active}
                                    aria-controls={`${panelId}-panel`}
                                    tabIndex={active ? 0 : -1}
                                    onClick={() => switchTab(tab.id)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                                            e.preventDefault();
                                            const index = tabs.findIndex(
                                                (item) => item.id === activeTab,
                                            );
                                            const delta = e.key === 'ArrowRight' ? 1 : -1;
                                            const next =
                                                tabs[(index + delta + tabs.length) % tabs.length];
                                            switchTab(next.id);
                                            tabRefs.current[next.id]?.focus();
                                        }
                                    }}
                                    ref={(el) => {
                                        tabRefs.current[tab.id] = el;
                                    }}
                                    className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                                        active ? theme.tabActiveClassName : theme.tabInactiveClassName
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                        <SearchInput
                            value={query}
                            onChange={(val) => {
                                setQuery(val);
                                setLimit(PAGE_SIZE);
                            }}
                            placeholder={t('search.placeholder')}
                            className={theme.searchClassName}
                        />
                        <SortToggle
                            value={order}
                            onChange={(val) => {
                                setOrder(val);
                                setLimit(PAGE_SIZE);
                            }}
                            layoutId={theme.sortLayoutId}
                            accentClassName={theme.sortAccentClassName}
                            activeTextClassName={theme.sortActiveTextClassName}
                        />
                    </div>
                </div>

                {/* Compact action toolbar: Select all + Filters popover + Export menu */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={toggleSelectAll}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                        >
                            {allVisibleSelected ? <FiCheckSquare /> : <FiSquare />}
                            {t('results.selectAll')}
                        </button>

                        {/* Filters popover */}
                        <div className="relative">
                            {(() => {
                                const activeFilterCount =
                                    (onlySuspicious ? 1 : 0) +
                                    (dateFrom || dateTo ? 1 : 0) +
                                    (ignoredSet.size > 0 && !hideIgnored ? 1 : 0) +
                                    (reviewedSet.size > 0 && hideReviewed ? 1 : 0) +
                                    (autoReviewOnOpen ? 1 : 0);
                                return (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFiltersOpen((v) => !v);
                                            setExportOpen(false);
                                        }}
                                        aria-expanded={filtersOpen}
                                        className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                                            activeFilterCount > 0
                                                ? 'border-blue-500/40 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5'
                                        }`}
                                    >
                                        <FiFilter />
                                        <span>Filters</span>
                                        {activeFilterCount > 0 && (
                                            <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] leading-none text-white">
                                                {activeFilterCount}
                                            </span>
                                        )}
                                        <FiChevronDown className={`transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
                                    </button>
                                );
                            })()}
                            {filtersOpen && (
                                <div className="absolute left-0 top-full z-30 mt-2 w-72 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-white/10 dark:bg-slate-900">
                                    <div className="space-y-1.5">
                                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                            Date range
                                        </p>
                                        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs dark:border-white/10">
                                            <input
                                                type="date"
                                                value={dateFrom}
                                                onChange={(e) => {
                                                    setDateFrom(e.target.value);
                                                    setLimit(PAGE_SIZE);
                                                }}
                                                aria-label={t('results.dateFrom')}
                                                className="w-full bg-transparent text-[11px] font-semibold text-slate-600 outline-none dark:text-slate-300"
                                            />
                                            <span className="text-slate-400">–</span>
                                            <input
                                                type="date"
                                                value={dateTo}
                                                onChange={(e) => {
                                                    setDateTo(e.target.value);
                                                    setLimit(PAGE_SIZE);
                                                }}
                                                aria-label={t('results.dateTo')}
                                                className="w-full bg-transparent text-[11px] font-semibold text-slate-600 outline-none dark:text-slate-300"
                                            />
                                            {(dateFrom || dateTo) && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setDateFrom('');
                                                        setDateTo('');
                                                    }}
                                                    className="ml-1 font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white"
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                        <label className="flex cursor-pointer items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={onlySuspicious}
                                                onChange={(e) => {
                                                    setOnlySuspicious(e.target.checked);
                                                    setLimit(PAGE_SIZE);
                                                }}
                                                className="accent-blue-600"
                                            />
                                            {t('results.suspiciousFilter')}
                                        </label>

                                        {ignoredSet.size > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setHideIgnored((v) => !v)}
                                                className="inline-flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-left text-xs font-bold text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"
                                            >
                                                <span className="inline-flex items-center gap-1.5">
                                                    {hideIgnored ? <FiEye /> : <FiEyeOff />}
                                                    {hideIgnored
                                                        ? `${t('results.showIgnored')} (${hiddenCount})`
                                                        : `${t('results.hideIgnored')} (${ignoredSet.size})`}
                                                </span>
                                            </button>
                                        )}

                                        {reviewedSet.size > 0 && (
                                            <button
                                                type="button"
                                                onClick={() => setHideReviewed((v) => !v)}
                                                className="inline-flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-left text-xs font-bold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
                                            >
                                                <span className="inline-flex items-center gap-1.5">
                                                    <FiCheck />
                                                    {hideReviewed
                                                        ? `${t('results.showReviewed')} (${reviewedCount})`
                                                        : `${t('results.hideReviewed')} (${reviewedCount})`}
                                                </span>
                                            </button>
                                        )}

                                        <label className="flex cursor-pointer items-center gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500 dark:border-white/10 dark:text-slate-400">
                                            <input
                                                type="checkbox"
                                                checked={autoReviewOnOpen}
                                                onChange={(e) => setAutoReviewOnOpen(e.target.checked)}
                                                className="accent-emerald-600"
                                            />
                                            {t('results.autoReview')}
                                        </label>
                                    </div>
                                </div>
                            )}
                        </div>

                        {popupBlocked && (
                            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                                {t('results.popupBlocked')}
                            </span>
                        )}
                    </div>

                    {/* Unified Export dropdown */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => {
                                setExportOpen((v) => !v);
                                setFiltersOpen(false);
                            }}
                            aria-expanded={exportOpen}
                            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
                        >
                            <FiDownload />
                            <span>Export</span>
                            <FiChevronDown className={`transition-transform ${exportOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {exportOpen && (
                            <div className="absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-slate-900">
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleExportCsv();
                                        setExportOpen(false);
                                    }}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                                >
                                    <FiDownload className="text-blue-600" />
                                    {t('results.exportCsv')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleCopy();
                                        setExportOpen(false);
                                    }}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                                >
                                    <FiCopy className="text-slate-500" />
                                    {copied
                                        ? t('common.copied')
                                        : selectedVisible.length > 0
                                          ? `${t('results.copySelected')} (${selectedVisible.length})`
                                          : t('results.copyAll')}
                                </button>
                                <button
                                    type="button"
                                    disabled={zipBusy}
                                    onClick={() => {
                                        handleExportZip();
                                        setExportOpen(false);
                                    }}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-white/5"
                                >
                                    <FiDownload className="text-slate-500" />
                                    {zipBusy ? t('common.processing') : t('results.exportAll')}
                                </button>
                                {(onExportPng || onExportStory) && (
                                    <div className="my-1 border-t border-slate-100 dark:border-white/10" />
                                )}
                                {onExportPng && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onExportPng();
                                            setExportOpen(false);
                                        }}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                                    >
                                        <FiImage className="text-slate-500" />
                                        {t('results.exportPng')}
                                    </button>
                                )}
                                {onExportStory && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onExportStory();
                                            setExportOpen(false);
                                        }}
                                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                                    >
                                        <FiSmartphone className="text-slate-500" />
                                        {t('results.exportStory')}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Contextual sticky bulk bar (only when accounts are selected) */}
                {selectedVisible.length > 0 && (
                    <div className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white/95 px-4 py-2.5 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95">
                        <span className="px-1 text-xs font-black text-slate-700 dark:text-slate-200">
                            {selectedVisible.length} selected
                        </span>
                        <button
                            type="button"
                            onClick={handleOpenSelected}
                            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
                        >
                            {t('results.openSelected')}
                        </button>
                        <button
                            type="button"
                            onClick={handleBatchReview}
                            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-300"
                        >
                            {t('results.markReviewed')}
                        </button>
                        <button
                            type="button"
                            onClick={handleBatchIgnore}
                            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-100 dark:border-amber-500/20 dark:bg-amber-500/15 dark:text-amber-300"
                        >
                            {t('results.whitelist')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelected(new Set())}
                            className="rounded-xl px-2 py-1.5 text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-white"
                        >
                            Clear
                        </button>
                    </div>
                )}

                {rawList.length > 0 && tabReviewedTotal > 0 && (
                    <div className="mt-4">
                        <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            <span>
                                {t('results.cleanupProgress', {
                                    done: tabReviewedTotal,
                                    total: rawList.length,
                                })}
                            </span>
                            <span className="tabular-nums">{tabReviewedPct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                            <div
                                className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
                                style={{ width: `${tabReviewedPct}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            <div
                className="p-8"
                role="tabpanel"
                id={`${panelId}-panel`}
                aria-labelledby={`${panelId}-tab-${activeTab}`}
            >
                <div className={theme.gridClassName}>
                    {paged.map((user) => {
                        const key = rowKey(user);
                        const handle = normalizeHandle(user.username);
                        return (
                            <UserCard
                                key={key}
                                user={user}
                                dateLabel={theme.dateLabel}
                                avatarClassName={theme.avatarClassName}
                                linkClassName={theme.linkClassName}
                                selectable
                                selected={selected.has(key)}
                                onToggleSelect={() => toggleSelect(key)}
                                ignored={ignoredSet.has(handle)}
                                onToggleIgnore={() => toggleIgnore(user.username)}
                                reviewed={reviewedSet.has(handle)}
                                onToggleReviewed={() => toggleReviewed(user.username)}
                                onOpenProfile={
                                    autoReviewOnOpen && !reviewedSet.has(handle)
                                        ? () => toggleReviewed(user.username)
                                        : undefined
                                }
                            />
                        );
                    })}
                </div>

                {visible.length > paged.length && (
                    <div className="mt-8 flex flex-col items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
                            className="rounded-2xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-all hover:shadow-md active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                        >
                            {t('results.loadMore', {
                                remaining: visible.length - paged.length,
                            })}
                        </button>
                    </div>
                )}

                {visible.length === 0 && (
                    <div className="py-20 text-center">
                        <p className="font-medium text-slate-500">{t('results.empty')}</p>
                    </div>
                )}
            </div>

            {selectedVisible.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border-t border-slate-100 px-8 py-3 text-xs font-bold text-slate-500 dark:border-white/5"
                >
                    {t('results.selected', { count: selectedVisible.length })}
                </motion.div>
            )}
        </div>
    );
}
