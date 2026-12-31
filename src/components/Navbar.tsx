import { motion, AnimatePresence } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '@/context/useTheme';
import { useI18n } from '@/context/useI18n';
import { LOCALES, LOCALE_SHORT, LOCALE_LABELS, type Locale } from '@/lib/i18n';
import { useEffect, useRef, useState } from 'react';
import { FiMenu, FiX, FiInstagram, FiMusic, FiSun, FiMoon, FiGlobe, FiAtSign, FiTerminal, FiSearch, FiChevronDown, FiGitMerge } from 'react-icons/fi';

function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();
    const { t } = useI18n();

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        toggleTheme({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
        });
    };

    return (
        <button
            onClick={handleClick}
            aria-label={t('nav.theme')}
            className="relative p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
        >
            <AnimatePresence mode="wait" initial={false}>
                {theme === 'dark' ? (
                    <motion.span
                        key="sun"
                        initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
                        animate={{ rotate: 0, opacity: 1, scale: 1 }}
                        exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
                        transition={{ duration: 0.25 }}
                        className="block"
                    >
                        <FiSun size={18} />
                    </motion.span>
                ) : (
                    <motion.span
                        key="moon"
                        initial={{ rotate: 90, opacity: 0, scale: 0.5 }}
                        animate={{ rotate: 0, opacity: 1, scale: 1 }}
                        exit={{ rotate: -90, opacity: 0, scale: 0.5 }}
                        transition={{ duration: 0.25 }}
                        className="block"
                    >
                        <FiMoon size={18} />
                    </motion.span>
                )}
            </AnimatePresence>
        </button>
    );
}

function LanguageSwitcher() {
    const { locale, setLocale, t } = useI18n();
    const [open, setOpen] = useState(false);

    return (
        <div className="relative">
            <button
                onClick={() => setOpen((v) => !v)}
                aria-label={t('nav.language')}
                aria-expanded={open}
                aria-haspopup="listbox"
                className="flex items-center gap-1.5 rounded-full p-2 text-gray-600 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
            >
                <FiGlobe size={18} />
                <span className="text-xs font-black">{LOCALE_SHORT[locale]}</span>
            </button>
            <AnimatePresence>
                {open && (
                    <>
                        <div
                            className="fixed inset-0 z-10"
                            onClick={() => setOpen(false)}
                            aria-hidden
                        />
                        <motion.ul
                            role="listbox"
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-2xl border border-black/5 bg-white py-1 shadow-xl dark:border-white/10 dark:bg-gray-900"
                        >
                            {LOCALES.map((l: Locale) => (
                                <li key={l}>
                                    <button
                                        role="option"
                                        aria-selected={locale === l}
                                        onClick={() => {
                                            setLocale(l);
                                            setOpen(false);
                                        }}
                                        className={`w-full px-4 py-2 text-left text-sm font-bold transition-colors hover:bg-purple-50 dark:hover:bg-white/5 ${
                                            locale === l
                                                ? 'text-purple-600 dark:text-purple-400'
                                                : 'text-gray-600 dark:text-gray-300'
                                        }`}
                                    >
                                        {LOCALE_LABELS[l]}
                                    </button>
                                </li>
                            ))}
                        </motion.ul>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}

export default function Navbar() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isSocialOpen, setIsSocialOpen] = useState(false);
    const location = useLocation();
    const socialMenuRef = useRef<HTMLDivElement>(null);
    const { t } = useI18n();

    const socialItems = [
        { href: '/instagram', label: t('nav.instagram'), icon: FiInstagram },
        { href: '/tiktok', label: t('nav.tiktok'), icon: FiMusic },
        { href: '/threads', label: t('nav.threads'), icon: FiAtSign },
        { href: '/x', label: t('nav.x'), icon: FiAtSign },
        { href: '/compare', label: 'Text List Diff', icon: FiGitMerge },
    ];

    const isSocialActive = socialItems.some((item) => location.pathname.startsWith(item.href));
    const isDevActive = location.pathname.startsWith('/developer');

    useEffect(() => {
        if (!isSocialOpen) return;
        const onClickOutside = (e: MouseEvent) => {
            if (socialMenuRef.current && !socialMenuRef.current.contains(e.target as Node)) {
                setIsSocialOpen(false);
            }
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsSocialOpen(false);
        };
        document.addEventListener('mousedown', onClickOutside);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClickOutside);
            document.removeEventListener('keydown', onKey);
        };
    }, [isSocialOpen]);

    return (
        <div className="fixed top-0 left-0 right-0 z-50 flex justify-center p-2.5 sm:p-4 lg:p-6">
            <motion.nav
                initial={{ y: -100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="w-full max-w-5xl bg-white/70 dark:bg-gray-950/70 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] rounded-3xl sm:rounded-4xl px-3.5 sm:px-6 py-1.5 sm:py-2"
            >
                <div className="flex items-center justify-between h-12 sm:h-14">
                    {/* Logo */}
                    <Link to="/" className="flex items-center space-x-3 group">
                        <div className="relative w-9 h-9 overflow-hidden rounded-xl border border-black/5 dark:border-white/10 shadow-sm transition-transform group-hover:scale-110">
                            <img src="/img/icon.webp" alt="icon" className="object-cover w-full h-full" />
                        </div>
                        <span className="hidden sm:block whitespace-nowrap shrink-0 text-lg font-black tracking-tight text-[var(--fg)] group-hover:text-[var(--blue)] transition-colors">
                            IARTY TOOLS
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <div className="hidden md:flex items-center bg-gray-100/60 dark:bg-white/5 rounded-full p-1.5 gap-1 border border-black/5 dark:border-white/5">
                        <div ref={socialMenuRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setIsSocialOpen((v) => !v)}
                                aria-expanded={isSocialOpen}
                                aria-haspopup="menu"
                                className={`relative flex items-center gap-1.5 whitespace-nowrap shrink-0 px-3.5 py-1.5 text-sm font-semibold rounded-full transition-colors duration-300 ${
                                    isSocialActive
                                        ? 'text-[var(--blue)] font-bold bg-white dark:bg-white/10 shadow-sm'
                                        : 'text-[var(--mut)] hover:text-[var(--fg)]'
                                }`}
                            >
                                <span>Social Analyzers</span>
                                <FiChevronDown className={`w-3.5 h-3.5 transition-transform ${isSocialOpen ? 'rotate-180' : ''}`} aria-hidden />
                            </button>
                            <AnimatePresence>
                                {isSocialOpen && (
                                    <motion.div
                                        role="menu"
                                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                                        transition={{ duration: 0.14 }}
                                        className="absolute left-0 top-full mt-2 w-52 overflow-hidden rounded-2xl border border-black/5 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-gray-900 z-30"
                                    >
                                        {socialItems.map((item, idx) => {
                                            const active = location.pathname.startsWith(item.href);
                                            return (
                                                <div key={item.href}>
                                                    {idx === socialItems.length - 1 && (
                                                        <div className="my-1 border-t border-black/5 dark:border-white/10" />
                                                    )}
                                                    <Link
                                                        to={item.href}
                                                        role="menuitem"
                                                        onClick={() => setIsSocialOpen(false)}
                                                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                                                            active
                                                                ? 'bg-blue-50 text-[var(--blue)] dark:bg-blue-900/20'
                                                                : 'text-[var(--fg)] hover:bg-gray-100 dark:hover:bg-white/5'
                                                        }`}
                                                    >
                                                        <item.icon className="w-4 h-4 shrink-0" aria-hidden />
                                                        <span className="whitespace-nowrap">{item.label}</span>
                                                    </Link>
                                                </div>
                                            );
                                        })}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <Link
                            to="/developer"
                            aria-current={isDevActive ? 'page' : undefined}
                            className={`relative flex items-center gap-2 whitespace-nowrap shrink-0 px-3.5 py-1.5 text-sm font-semibold rounded-full transition-colors duration-300 ${
                                isDevActive
                                    ? 'text-[var(--blue)] font-bold bg-white dark:bg-white/10 shadow-sm'
                                    : 'text-[var(--mut)] hover:text-[var(--fg)]'
                            }`}
                        >
                            <FiTerminal className="w-4 h-4" aria-hidden />
                            <span>{t('nav.developer')}</span>
                        </Link>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-1">
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new Event('iarty:open-palette'))}
                            aria-label={t('palette.placeholder')}
                            title="Ctrl+K"
                            className="flex items-center gap-2 p-2 md:px-3 md:py-1.5 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 md:border md:border-black/5 md:dark:border-white/10 transition-colors"
                        >
                            <FiSearch size={16} />
                            <kbd className="hidden md:inline-block font-mono text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                                Ctrl+K
                            </kbd>
                        </button>
                        <LanguageSwitcher />
                        <ThemeToggle />

                        {/* Mobile menu toggle */}
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            aria-label={isMobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
                            aria-expanded={isMobileMenuOpen}
                            aria-controls="mobile-menu"
                            className="md:hidden p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
                        >
                            {isMobileMenuOpen ? <FiX size={20} /> : <FiMenu size={20} />}
                        </button>
                    </div>
                </div>

                {/* Mobile Navigation Drawer */}
                <AnimatePresence>
                    {isMobileMenuOpen && (
                        <motion.div
                            id="mobile-menu"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="md:hidden overflow-hidden"
                        >
                            <div className="flex flex-col gap-3 pb-4 pt-3 border-t border-black/5 dark:border-white/5 mt-2">
                                <div className="space-y-1">
                                    <p className="px-4 text-[10px] font-bold uppercase tracking-widest text-[var(--mut)]">
                                        Social Analyzers
                                    </p>
                                    {socialItems.map((item) => {
                                        const active = location.pathname.startsWith(item.href);
                                        return (
                                            <Link
                                                key={item.href}
                                                to={item.href}
                                                onClick={() => setIsMobileMenuOpen(false)}
                                                className={`flex items-center space-x-3 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                                                    active
                                                        ? 'bg-blue-50 dark:bg-blue-900/20 text-[var(--blue)]'
                                                        : 'text-[var(--mut)] hover:bg-[var(--soft)] hover:text-[var(--fg)]'
                                                }`}
                                            >
                                                <item.icon className="w-4 h-4" />
                                                <span>{item.label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                                <div className="border-t border-black/5 dark:border-white/5 pt-2 space-y-1">
                                    <p className="px-4 text-[10px] font-bold uppercase tracking-widest text-[var(--mut)]">
                                        Developer
                                    </p>
                                    <Link
                                        to="/developer"
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className={`flex items-center space-x-3 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                                            isDevActive
                                                ? 'bg-blue-50 dark:bg-blue-900/20 text-[var(--blue)]'
                                                : 'text-[var(--mut)] hover:bg-[var(--soft)] hover:text-[var(--fg)]'
                                        }`}
                                    >
                                        <FiTerminal className="w-4 h-4" />
                                        <span>{t('nav.developer')}</span>
                                    </Link>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.nav>
        </div>
    );
}
