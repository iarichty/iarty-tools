import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    FiArrowLeft,
    FiDownload,
    FiGitMerge,
    FiImage,
    FiRefreshCw,
    FiSmartphone,
    FiTrash2,
    FiUpload,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useAnalysis, validateZipFile } from '@/hooks/useAnalysis';
import type {
    AnalysisPlatform,
    WorkerRequest,
    WorkerResponse,
} from '@/lib/analysis/analysis.worker';
import { diffAgainstSnapshot } from '@/lib/analysis/parsers';
import {
    buildSnapshot,
    clearSnapshot,
    deleteSnapshotByTime,
    loadSnapshotHistory,
    saveSnapshot,
} from '@/lib/analysis/snapshot';
import {
    clearSnapshotsIdb,
    deleteSnapshotIdb,
    exportSnapshotsIdbJson,
    importSnapshotsIdbJson,
    isDuplicateSnapshot,
    loadSnapshotsIdb,
    saveSnapshotIdb,
} from '@/lib/analysis/snapshotDb';
import { generateDemoResult } from '@/lib/analysis/demo';
import type { AnalysisResult, AnalysisSnapshot, SnapshotDiff } from '@/lib/analysis/types';
import { exportJsonFile, exportSummaryImage } from '@/lib/export';
import { useI18n } from '@/context/useI18n';
import HelmetContainer from '@/components/HelmetContainer';
import UploadDropzone from '@/components/analysis/UploadDropzone';
import StatCard from '@/components/analysis/StatCard';
import ResultsPanel, { type ResultsPanelTheme } from '@/components/analysis/ResultsPanel';
import InsightsPanel from '@/components/analysis/InsightsPanel';
import UnfollowerDiff from '@/components/analysis/UnfollowerDiff';
import { formatDate, formatNumber } from '@/lib/format';

/** A single statistic card shown above the results panel. */
export interface AnalyzeStat {
    label: string;
    /** Either a fixed value (e.g. a ratio string) or "count" resolved from the result. */
    value: number | string;
    icon: ReactNode;
    accent: string;
    /** When true, the value is rendered as-is (used for the TikTok ratio). */
    isRatio?: boolean;
}

/**
 * Everything that differs between the platform analysis pages.
 */
export interface AnalyzePageConfig {
    platform: AnalysisPlatform;
    /** Page <title> for SEO. */
    seoTitle: string;
    /** Route path used for the canonical URL (e.g. "/instagram"). */
    path: string;
    /** Outer wrapper classes (background + text colour). */
    wrapperClassName: string;
    /** Ambient background decorations. */
    background: ReactNode;
    /** "Back to dashboard" link colour. */
    backLinkClassName: string;
    /** Heading node (already styled, per brand). */
    heading: ReactNode;
    /** Sub-heading copy under the title. */
    subheading: string;
    /** Link to the "how it works" guide. */
    guide: { to: string; label: string; icon: ReactNode };
    /** Upload dropzone copy + accents. */
    upload: {
        title: string;
        description: string;
        buttonLabel: string;
        accentClassName: string;
        dragClassName: string;
    };
    /** Stat cards. Values are resolved from the result by key. */
    stats: Array<{
        label: string;
        key: 'followers' | 'following' | 'nonFollowbacks' | 'notFollowingBack';
        icon: ReactNode;
        accent: string;
    }>;
    /** Optional extra stat (e.g. TikTok follower ratio). */
    extraStat?: AnalyzeStat;
    resultsTheme: ResultsPanelTheme;
    /** Cards shared layout (insights / diff / results). */
    panelCardClassName: string;
    /** Classes for the results grid wrapper spacing. */
    resultsSpacingClassName: string;
    /** Classes for the error alert box. */
    errorClassName: string;
    /** Classes for the footer "analyzed N accounts" line. */
    footerClassName: string;
    /** Heading style class for the header row layout. */
    headerRowClassName: string;
    /** Classes for the guide button. */
    guideButtonClassName: string;
    /** Primary accent colour used by insights / summary image. */
    accent: string;
}

async function parseZipOnce(platform: AnalysisPlatform, file: File): Promise<AnalysisResult> {
    const validationError = validateZipFile(file);
    if (validationError) throw new Error(validationError);
    const buffer = await file.arrayBuffer();
    return new Promise((resolve, reject) => {
        const worker = new Worker(
            new URL('../../lib/analysis/analysis.worker.ts', import.meta.url),
            { type: 'module' },
        );
        worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
            const data = event.data;
            if (data.ok === true) {
                worker.terminate();
                resolve(data.result);
            } else if (data.ok === false) {
                worker.terminate();
                reject(new Error(data.error));
            }
        };
        worker.onerror = () => {
            worker.terminate();
            reject(new Error('Could not process ZIP file.'));
        };
        const msg: WorkerRequest = { platform, buffer };
        worker.postMessage(msg, [buffer]);
    });
}

export default function AnalyzePage({ config }: { config: AnalyzePageConfig }) {
    const { t } = useI18n();
    const { isLoading, error, suggestedPlatform, result, progress, analyze, setResult, reset } =
        useAnalysis(config.platform);
    const [isDemo, setIsDemo] = useState(false);
    const [history, setHistory] = useState<AnalysisSnapshot[]>(() =>
        loadSnapshotHistory(config.platform),
    );
    const [selectedBaselineAt, setSelectedBaselineAt] = useState<number | null>(null);
    const [storageWarning, setStorageWarning] = useState(false);
    const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);
    const importInputRef = useRef<HTMLInputElement | null>(null);

    // Direct 2-ZIP compare state (works without localStorage).
    const [showCompare, setShowCompare] = useState(false);
    const [oldZip, setOldZip] = useState<File | null>(null);
    const [newZip, setNewZip] = useState<File | null>(null);
    const [compareBusy, setCompareBusy] = useState(false);
    const [compareError, setCompareError] = useState<string | null>(null);
    const [directDiff, setDirectDiff] = useState<SnapshotDiff | null>(null);

    // Load compact IndexedDB snapshot history (auto-migrates legacy localStorage once).
    useEffect(() => {
        let active = true;
        loadSnapshotsIdb(config.platform).then((list) => {
            if (active && list.length > 0) setHistory(list);
        });
        return () => {
            active = false;
        };
    }, [config.platform]);

    const handleAnalyze = (file: File | File[]) => {
        setIsDemo(false);
        setDirectDiff(null);
        setStorageWarning(false);
        setSelectedBaselineAt(history[0]?.capturedAt ?? null);
        analyze(file);
    };

    const activeBaseline = useMemo(() => {
        if (selectedBaselineAt === null) return null;
        return history.find((s) => s.capturedAt === selectedBaselineAt) ?? null;
    }, [history, selectedBaselineAt]);

    const diff = useMemo(() => {
        if (directDiff) return directDiff;
        if (!result || isDemo || !activeBaseline) return null;
        return diffAgainstSnapshot(result, {
            followerNames: activeBaseline.followerNames,
            followingNames: activeBaseline.followingNames,
            capturedAt: activeBaseline.capturedAt,
        });
    }, [directDiff, result, isDemo, activeBaseline]);

    // Persist the latest snapshot compactly in IndexedDB (skip demo, direct compare, and duplicates).
    useEffect(() => {
        if (!result || isDemo || directDiff) return;
        let cancelled = false;
        (async () => {
            const existing = await loadSnapshotsIdb(config.platform);
            if (isDuplicateSnapshot(existing[0], result)) {
                if (!cancelled) {
                    setSnapshotNotice(t('snapshot.duplicateSkipped'));
                    setTimeout(() => setSnapshotNotice(null), 3000);
                }
                return;
            }
            const snap = buildSnapshot(config.platform, result);
            const okIdb = await saveSnapshotIdb(snap);
            // Keep legacy localStorage best-effort only as backup for small accounts.
            if (result.followers.length + result.following.length < 4000) {
                saveSnapshot(snap);
            }
            if (!cancelled) {
                setStorageWarning(!okIdb);
                setHistory(await loadSnapshotsIdb(config.platform));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [result, config.platform, isDemo, directDiff, t]);

    const runDemo = () => {
        setIsDemo(true);
        setDirectDiff(null);
        setSelectedBaselineAt(null);
        setResult(generateDemoResult(config.platform));
    };

    const handleReset = () => {
        setIsDemo(false);
        setDirectDiff(null);
        setCompareError(null);
        setStorageWarning(false);
        setSnapshotNotice(null);
        reset();
    };

    const handleClearSnapshots = () => {
        clearSnapshot(config.platform);
        void clearSnapshotsIdb(config.platform);
        setHistory([]);
        setSelectedBaselineAt(null);
        setSnapshotNotice(t('snapshot.cleared'));
        setTimeout(() => setSnapshotNotice(null), 2500);
    };

    const handleExportSnapshots = async () => {
        const json = await exportSnapshotsIdbJson(config.platform);
        exportJsonFile(json, `${config.platform}-snapshots-backup.json`);
    };

    const handleDeleteBaseline = async () => {
        if (selectedBaselineAt === null) return;
        await deleteSnapshotIdb(config.platform, selectedBaselineAt);
        deleteSnapshotByTime(config.platform, selectedBaselineAt);
        const updated = await loadSnapshotsIdb(config.platform);
        setHistory(updated);
        setSelectedBaselineAt(updated[0]?.capturedAt ?? null);
    };

    const handleImportSnapshots = async (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
            const text = await file.text();
            const count = await importSnapshotsIdbJson(config.platform, text);
            const updated = await loadSnapshotsIdb(config.platform);
            setHistory(updated);
            if (updated[0]) setSelectedBaselineAt(updated[0].capturedAt);
            setSnapshotNotice(
                count > 0 ? t('snapshot.imported', { count }) : t('snapshot.importEmpty'),
            );
            setTimeout(() => setSnapshotNotice(null), 3000);
        } catch {
            setSnapshotNotice(t('snapshot.importError'));
            setTimeout(() => setSnapshotNotice(null), 3000);
        }
    };

    const handleCompareTwoZips = async () => {
        if (!oldZip || !newZip) return;
        setCompareBusy(true);
        setCompareError(null);
        try {
            const [olderResult, newerResult] = await Promise.all([
                parseZipOnce(config.platform, oldZip),
                parseZipOnce(config.platform, newZip),
            ]);
            const computed = diffAgainstSnapshot(newerResult, {
                followerNames: olderResult.followers.map((u) => u.username),
                followingNames: olderResult.following.map((u) => u.username),
                capturedAt: oldZip.lastModified || Date.now(),
            });
            setIsDemo(false);
            setDirectDiff(computed);
            setResult(newerResult);
            setShowCompare(false);
        } catch (err) {
            setCompareError(err instanceof Error ? err.message : 'Failed to compare ZIP files.');
        } finally {
            setCompareBusy(false);
        }
    };

    const ratioValue = useMemo(() => {
        if (!config.extraStat || !result || result.following.length === 0) return '0.0';
        return (result.followers.length / result.following.length).toFixed(1);
    }, [config.extraStat, result]);

    const showDiff = Boolean(diff);

    return (
        <div className={config.wrapperClassName}>
            <HelmetContainer title={config.seoTitle} path={config.path} />

            {config.background}

            <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-16">
                <div className={config.headerRowClassName}>
                    <div>
                        <Link to="/" className={config.backLinkClassName}>
                            <FiArrowLeft className="transition-transform group-hover:-translate-x-1" />
                            {t('common.back')}
                        </Link>
                        {config.heading}
                        <p className="mt-2 text-base text-[var(--mut)]">{config.subheading}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {result && (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition-all hover:shadow-md active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                            >
                                <FiRefreshCw />
                                {t('analyze.newFile')}
                            </button>
                        )}
                        <Link to={config.guide.to} className={config.guideButtonClassName}>
                            {config.guide.icon}
                            {config.guide.label}
                        </Link>
                    </div>
                </div>

                {/* Snapshot & Compare Controls */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/70 bg-white/60 px-4 py-2.5 text-xs backdrop-blur-md dark:border-white/10 dark:bg-white/5">
                    <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
                        <span className="font-bold">
                            {t('snapshot.savedCount', { count: history.length })}
                        </span>
                        {result && history.length > 0 && !directDiff && (
                            <>
                                <select
                                    value={selectedBaselineAt ?? ''}
                                    onChange={(e) =>
                                        setSelectedBaselineAt(
                                            e.target.value ? Number(e.target.value) : null,
                                        )
                                    }
                                    aria-label={t('snapshot.baseline')}
                                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 dark:border-white/10 dark:bg-slate-900 dark:text-slate-200"
                                >
                                    <option value="">{t('snapshot.noCompare')}</option>
                                    {history.map((snap) => (
                                        <option key={snap.capturedAt} value={snap.capturedAt}>
                                            {formatDate(snap.capturedAt)} ({snap.followerNames.length})
                                        </option>
                                    ))}
                                </select>
                                {selectedBaselineAt !== null && (
                                    <button
                                        type="button"
                                        onClick={handleDeleteBaseline}
                                        title="Delete selected snapshot"
                                        className="rounded-lg border border-red-200/70 px-1.5 py-0.5 text-[11px] font-bold text-red-600 hover:bg-red-50 dark:border-red-500/20 dark:text-red-400"
                                    >
                                        ×
                                    </button>
                                )}
                            </>
                        )}
                        {snapshotNotice && (
                            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                                {snapshotNotice}
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => setShowCompare((v) => !v)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                        >
                            <FiGitMerge />
                            {t('compare.button')}
                        </button>
                        {history.length > 0 && (
                            <button
                                type="button"
                                onClick={handleExportSnapshots}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                            >
                                <FiDownload />
                                {t('snapshot.backup')}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => importInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                        >
                            <FiUpload />
                            {t('snapshot.restore')}
                        </button>
                        <input
                            ref={importInputRef}
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            onChange={handleImportSnapshots}
                        />
                        {history.length > 0 && (
                            <button
                                type="button"
                                onClick={handleClearSnapshots}
                                title={t('snapshot.clear')}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200/80 bg-red-50/70 px-3 py-1.5 font-bold text-red-600 transition-colors hover:bg-red-100/70 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400"
                            >
                                <FiTrash2 />
                                {t('snapshot.clear')}
                            </button>
                        )}
                    </div>
                </div>

                {showCompare && (
                    <div className={`${config.panelCardClassName} mb-6`}>
                        <h3 className="text-base font-black text-slate-900 dark:text-white">
                            {t('compare.title')}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {t('compare.desc')}
                        </p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <label className="flex flex-col gap-1.5 rounded-2xl border border-dashed border-slate-300 p-4 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300">
                                <span>{t('compare.older')}</span>
                                <input
                                    type="file"
                                    accept=".zip,application/zip"
                                    onChange={(e) => setOldZip(e.target.files?.[0] ?? null)}
                                    className="text-xs font-normal"
                                />
                            </label>
                            <label className="flex flex-col gap-1.5 rounded-2xl border border-dashed border-slate-300 p-4 text-xs font-bold text-slate-600 dark:border-white/15 dark:text-slate-300">
                                <span>{t('compare.newer')}</span>
                                <input
                                    type="file"
                                    accept=".zip,application/zip"
                                    onChange={(e) => setNewZip(e.target.files?.[0] ?? null)}
                                    className="text-xs font-normal"
                                />
                            </label>
                        </div>
                        {compareError && (
                            <p className="mt-3 text-xs font-bold text-red-600 dark:text-red-400">
                                {compareError}
                            </p>
                        )}
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowCompare(false)}
                                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 dark:border-white/10 dark:text-slate-300"
                            >
                                {t('common.cancel')}
                            </button>
                            <button
                                type="button"
                                disabled={!oldZip || !newZip || compareBusy}
                                onClick={handleCompareTwoZips}
                                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-opacity disabled:opacity-50"
                            >
                                {compareBusy ? t('common.processing') : t('compare.run')}
                            </button>
                        </div>
                    </div>
                )}

                {!result && (
                    <UploadDropzone
                        title={config.upload.title}
                        description={config.upload.description}
                        buttonLabel={config.upload.buttonLabel}
                        isLoading={isLoading}
                        progress={progress}
                        onFile={handleAnalyze}
                        onDemo={runDemo}
                        platform={config.platform}
                        accentClassName={config.upload.accentClassName}
                        dragClassName={config.upload.dragClassName}
                    />
                )}

                <AnimatePresence>
                    {result && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={config.resultsSpacingClassName}
                        >
                            {isDemo && (
                                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-bold text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                                    {t('demo.banner')}
                                </div>
                            )}

                            {storageWarning && (
                                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-bold text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
                                    {t('snapshot.quotaWarning')}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                                {config.stats.map((stat) => (
                                    <StatCard
                                        key={stat.key}
                                        label={stat.label}
                                        value={result[stat.key].length}
                                        icon={stat.icon}
                                        accent={stat.accent}
                                    />
                                ))}
                                {config.extraStat && (
                                    <StatCard
                                        label={config.extraStat.label}
                                        value={ratioValue}
                                        icon={config.extraStat.icon}
                                        accent={config.extraStat.accent}
                                        isRatio
                                    />
                                )}
                            </div>

                            {showDiff && diff && (
                                <UnfollowerDiff
                                    diff={diff}
                                    accent={config.accent}
                                    cardClassName={config.panelCardClassName}
                                    platform={config.platform}
                                />
                            )}

                            <InsightsPanel
                                insights={result.insights}
                                accent={config.accent}
                                cardClassName={config.panelCardClassName}
                            />

                            <ResultsPanel result={result} theme={config.resultsTheme} diff={diff} />

                            <div className="flex flex-wrap justify-center gap-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        exportSummaryImage(config.platform, result, 'standard')
                                    }
                                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-all hover:shadow-md active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                                >
                                    <FiImage />
                                    {t('results.exportPng')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        exportSummaryImage(config.platform, result, 'story')
                                    }
                                    className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-all hover:shadow-md active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                                >
                                    <FiSmartphone />
                                    {t('results.exportStory')}
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {error && (
                    <motion.div
                        role="alert"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={config.errorClassName}
                    >
                        <p>{error}</p>
                        {suggestedPlatform && (
                            <Link
                                to={`/${suggestedPlatform}`}
                                className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
                            >
                                {t('analyze.switchPlatform', {
                                    platform: suggestedPlatform.toUpperCase(),
                                })}
                            </Link>
                        )}
                    </motion.div>
                )}

                {result && (
                    <p className={config.footerClassName}>
                        {t('footer.analyzed', {
                            count: formatNumber(
                                result.followers.length + result.following.length,
                            ),
                        })}
                    </p>
                )}
            </main>
        </div>
    );
}
