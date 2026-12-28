import { FiExternalLink, FiSquare, FiCheckSquare, FiEyeOff, FiCheck } from 'react-icons/fi';
import type { ConnectionUser } from '@/lib/analysis/types';
import { formatDate } from '@/lib/format';
import { useI18n } from '@/context/useI18n';

interface Props {
    user: ConnectionUser;
    /** e.g. "Since" (Instagram) or "Active" (TikTok). */
    dateLabel: string;
    /** Classes for the gradient avatar tile. */
    avatarClassName: string;
    /** Classes for the profile link button. */
    linkClassName: string;
    /** When true, render a selection checkbox in the corner. */
    selectable?: boolean;
    selected?: boolean;
    onToggleSelect?: () => void;
    ignored?: boolean;
    onToggleIgnore?: () => void;
    reviewed?: boolean;
    onToggleReviewed?: () => void;
    onOpenProfile?: () => void;
}

/**
 * A single account row. `content-visibility: auto` lets the browser skip
 * layout/paint for off-screen rows, which keeps very long lists smooth.
 */
export default function UserCard({
    user,
    dateLabel,
    avatarClassName,
    linkClassName,
    selectable,
    selected,
    onToggleSelect,
    ignored,
    onToggleIgnore,
    reviewed,
    onToggleReviewed,
    onOpenProfile,
}: Props) {
    const { t } = useI18n();
    const initial = user.username.charAt(0).toUpperCase() || '?';

    return (
        <div
            className={`group relative rounded-3xl border p-5 transition-colors [contain-intrinsic-size:112px] [content-visibility:auto] ${
                selected
                    ? 'border-purple-500/60 bg-purple-50/40 dark:border-purple-500/40 dark:bg-purple-500/5'
                    : ignored
                      ? 'border-dashed border-slate-300 bg-slate-100/60 opacity-75 dark:border-white/15 dark:bg-white/[0.01]'
                      : reviewed
                        ? 'border-emerald-300/70 bg-emerald-50/30 dark:border-emerald-500/30 dark:bg-emerald-500/5'
                        : 'border-slate-100 bg-slate-50 hover:border-purple-500/50 dark:border-white/5 dark:bg-white/2'
            }`}
        >
            <div className="absolute right-3.5 top-3.5 flex items-center gap-1">
                {onToggleReviewed && (
                    <button
                        type="button"
                        onClick={onToggleReviewed}
                        aria-pressed={reviewed}
                        title={t('results.markReviewed')}
                        aria-label={t('results.markReviewed')}
                        className={`rounded-lg p-1 text-sm transition-colors ${
                            reviewed
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400'
                        }`}
                    >
                        <FiCheck />
                    </button>
                )}
                {onToggleIgnore && (
                    <button
                        type="button"
                        onClick={onToggleIgnore}
                        aria-pressed={ignored}
                        title={t('results.whitelist')}
                        aria-label={t('results.whitelist')}
                        className={`rounded-lg p-1 text-sm transition-colors ${
                            ignored
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : 'text-slate-400 hover:text-amber-600 dark:hover:text-amber-400'
                        }`}
                    >
                        <FiEyeOff />
                    </button>
                )}
                {selectable && (
                    <button
                        type="button"
                        onClick={onToggleSelect}
                        aria-pressed={selected}
                        aria-label={t('a11y.selectUser', { name: user.username })}
                        className="rounded-lg p-1 text-base text-slate-400 transition-colors hover:text-purple-500"
                    >
                        {selected ? <FiCheckSquare /> : <FiSquare />}
                    </button>
                )}
            </div>
            <div className="flex items-center gap-4">
                <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl font-bold ${avatarClassName}`}
                >
                    {initial}
                </div>
                <div className="min-w-0 flex-1 pr-16">
                    <p className="truncate font-bold text-slate-800 dark:text-white">
                        {user.username}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {dateLabel} {formatDate(user.timestamp)}
                    </p>
                </div>
            </div>
            {user.href && (
                <a
                    href={user.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onOpenProfile}
                    className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-center text-xs font-bold transition-all ${linkClassName}`}
                >
                    {t('common.viewProfile')}
                    <FiExternalLink aria-hidden />
                </a>
            )}
        </div>
    );
}
