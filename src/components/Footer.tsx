import { FiHeart, FiGithub, FiBookOpen, FiTerminal, FiGitMerge } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { PLATFORMS } from '@/lib/platforms';

export default function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="border-t border-[var(--line)] bg-[var(--soft)] text-[var(--fg)] transition-colors">
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                    {/* Brand */}
                    <div className="space-y-4 md:col-span-4">
                        <Link to="/" className="inline-flex items-center gap-2.5 font-bold text-lg text-[var(--fg)]">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--blue)] text-white shadow-xs">
                                <svg viewBox="0 0 1024 1024" className="h-5 w-5 fill-current" aria-hidden="true">
                                    <path d="M 523.13 -0.56 L 635.4 111.72 L 228.69 518.43 L 616.78 906.53 L 499.81 1023.5 L -0.56 523.13 Z M 717.03 193.34 L 1023.51 499.82 L 703.11 820.21 L 590.74 707.84 L 794.16 504.41 L 600.06 310.31 Z M 428.66 432 L 594.11 432 L 594.11 590.73 L 428.66 590.73 Z"/>
                                </svg>
                            </span>
                            <span className="tracking-tight leading-none">IARTY Tools</span>
                        </Link>
                        <p className="max-w-xs text-sm text-[var(--mut)] leading-relaxed">
                            Privacy-first social media analytics &amp; developer utilities. 100% processed locally in your browser.
                        </p>
                        <div className="flex items-center gap-2 text-xs text-[var(--mut)]">
                            <span>Built with</span>
                            <FiHeart className="h-3.5 w-3.5 text-red-500 fill-red-500" />
                            <span>by</span>
                            <a href="https://fiqtor.pages.dev" target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--blue)] hover:underline">fiqtor.pages.dev</a>
                            <span>·</span>
                            <a href="https://iarty.biz.id" target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--blue)] hover:underline">iarty.biz.id</a>
                        </div>
                    </div>

                    {/* Grouped Links */}
                    <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-8">
                        <div className="space-y-3">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">Analyzers</h3>
                            <ul className="space-y-2 text-sm">
                                {PLATFORMS.map((p) => (
                                    <li key={p.id}>
                                        <Link to={p.link ?? '/'} className="text-[var(--fg)] hover:text-[var(--blue)] transition-colors">
                                            {p.name}
                                        </Link>
                                    </li>
                                ))}
                                <li>
                                    <Link to="/compare" className="inline-flex items-center gap-1.5 text-[var(--fg)] hover:text-[var(--blue)] transition-colors">
                                        <FiGitMerge className="h-3.5 w-3.5 text-[var(--mut)]" />
                                        <span>Text List Diff</span>
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">Guides</h3>
                            <ul className="space-y-2 text-sm">
                                {PLATFORMS.map((p) => (
                                    <li key={p.id}>
                                        <Link to={p.howItWorks ?? '/'} className="inline-flex items-center gap-1.5 text-[var(--fg)] hover:text-[var(--blue)] transition-colors">
                                            <FiBookOpen className="h-3.5 w-3.5 text-[var(--mut)]" />
                                            <span>{p.name} Guide</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">More</h3>
                            <ul className="space-y-2 text-sm">
                                <li>
                                    <Link to="/developer" className="inline-flex items-center gap-1.5 text-[var(--fg)] hover:text-[var(--blue)] transition-colors">
                                        <FiTerminal className="h-3.5 w-3.5 text-[var(--mut)]" />
                                        <span>Developer Tools</span>
                                    </Link>
                                </li>
                                <li>
                                    <a href="https://github.com/iarichty/iarty-tools" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[var(--fg)] hover:text-[var(--blue)] transition-colors">
                                        <FiGithub className="h-3.5 w-3.5 text-[var(--mut)]" />
                                        <span>GitHub Source</span>
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="mt-10 pt-6 border-t border-[var(--line)] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--mut)]">
                    <p>© {currentYear} PT IARTY TEKNOLOGI DIGITAL. All rights reserved.</p>
                    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                        <Link to="/privacy" className="font-medium hover:text-[var(--blue)] hover:underline">Privacy Policy</Link>
                        <Link to="/terms" className="font-medium hover:text-[var(--blue)] hover:underline">Terms of Service</Link>
                        <a href="mailto:business@iarty.biz.id" className="font-medium hover:text-[var(--blue)] hover:underline">business@iarty.biz.id</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}