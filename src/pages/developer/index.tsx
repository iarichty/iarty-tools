import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import HelmetContainer from '@/components/HelmetContainer';
import {
    FiArrowRight,
    FiClock,
    FiCode,
    FiCpu,
    FiFeather,
    FiFileText,
    FiGlobe,
    FiGrid,
    FiImage,
    FiLayers,
    FiLayout,
    FiLink,
    FiLock,
    FiPercent,
    FiSearch,
    FiShield,
    FiSliders,
    FiStar,
    FiTerminal,
    FiType,
    FiX,
} from 'react-icons/fi';
import { DEV_TOOL_CATEGORIES, DEV_TOOLS_REGISTRY } from '@/lib/devtools/registry';
import {
    loadPinnedTools,
    loadRecentTools,
    recordRecentTool,
    togglePinnedTool,
} from '@/lib/devtools/toolPrefs';

type Category = (typeof DEV_TOOL_CATEGORIES)[number]['id'];

const TOOL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
    json: FiCode,
    base64: FiFileText,
    url: FiLink,
    uuid: FiLayers,
    qr: FiGrid,
    password: FiLock,
    security: FiShield,
    text: FiType,
    math: FiPercent,
    seo: FiSearch,
    css: FiLayout,
    dev: FiCpu,
    regex: FiCode,
    cron: FiClock,
    image: FiImage,
    markdown: FiFileText,
    svg: FiFeather,
    chmod: FiSliders,
    http: FiGlobe,
};

export default function DevToolsPage() {
    const [selectedCategory, setSelectedCategory] = useState<Category>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [pinned, setPinned] = useState<string[]>(loadPinnedTools);
    const [recent, setRecent] = useState<string[]>(loadRecentTools);

    const handleTogglePin = (id: string, e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setPinned(togglePinnedTool(id));
    };

    const handleOpenTool = (id: string) => {
        setRecent(recordRecentTool(id));
    };

    const recentTools = useMemo(
        () =>
            recent
                .map((id) => DEV_TOOLS_REGISTRY.find((t) => t.id === id))
                .filter((t): t is (typeof DEV_TOOLS_REGISTRY)[number] => Boolean(t)),
        [recent],
    );

    const filteredTools = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return DEV_TOOLS_REGISTRY.filter((tool) => {
            const matchCat =
                selectedCategory === 'all' ||
                (selectedCategory === 'pinned'
                    ? pinned.includes(tool.id)
                    : tool.category === selectedCategory);
            if (!matchCat) return false;
            if (!q) return true;
            return (
                tool.name.toLowerCase().includes(q) ||
                tool.description.toLowerCase().includes(q) ||
                tool.keywords.toLowerCase().includes(q)
            );
        }).sort((a, b) => {
            const ap = pinned.includes(a.id) ? 1 : 0;
            const bp = pinned.includes(b.id) ? 1 : 0;
            return bp - ap;
        });
    }, [pinned, searchQuery, selectedCategory]);

    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="Developer & Online Utilities (100% Client-Side) — IARTY Tools"
                description="Free, fast, privacy-first browser utilities: JSON Formatter, Regex Tester, Cron Parser, Image Compressor, Markdown Preview, SVG Optimizer, Chmod/CIDR, JWT Decoder, and more."
                path="/developer"
            />

            <div className="text-center mb-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[var(--blue)] text-xs font-bold mb-4 border border-blue-200/40 dark:border-blue-900/30">
                    <FiTerminal className="w-3.5 h-3.5" />
                    <span>100% Client-Side · Offline Ready</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-black text-[var(--fg)] tracking-tight">
                    Developer Tools
                </h1>
                <p className="mt-3 text-sm sm:text-base text-[var(--mut)] max-w-2xl mx-auto">
                    Click any tool to open it immediately. Search works for hidden suite utilities like JWT, SQL, Diff, HMAC, and Contrast.
                </p>

                <div className="mt-6 max-w-md mx-auto relative">
                    <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--mut)]" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search tools (jwt, diff, regex, cron, yaml, hash)..."
                        className="w-full pl-10 pr-10 py-2.5 bg-[var(--card)] border border-[var(--line)] rounded-xl text-sm text-[var(--fg)] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-xs transition-all"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--mut)] hover:text-[var(--fg)]"
                        >
                            <FiX className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {recentTools.length > 0 && !searchQuery && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs">
                        <span className="font-semibold text-[var(--mut)] mr-1">Recent:</span>
                        {recentTools.map((rt) => (
                            <Link
                                key={rt.id}
                                to={rt.path}
                                onClick={() => handleOpenTool(rt.id)}
                                className="rounded-full border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 font-medium text-[var(--fg)] hover:border-blue-500 hover:text-blue-600 transition-colors"
                            >
                                {rt.name}
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
                {DEV_TOOL_CATEGORIES.map((cat) => (
                    <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                            selectedCategory === cat.id
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-[var(--card)] text-[var(--mut)] border border-[var(--line)] hover:text-[var(--fg)]'
                        }`}
                    >
                        {cat.label}
                        {cat.id === 'pinned' && pinned.length > 0 ? ` (${pinned.length})` : ''}
                    </button>
                ))}
            </div>

            {filteredTools.length === 0 ? (
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-12 text-center text-sm text-[var(--mut)]">
                    No tools match &ldquo;{searchQuery}&rdquo;.
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {filteredTools.map((tool) => {
                        const isPinned = pinned.includes(tool.id);
                        const Icon = TOOL_ICONS[tool.id] ?? FiCode;
                        return (
                            <Link
                                key={tool.id}
                                to={tool.path}
                                onClick={() => handleOpenTool(tool.id)}
                                className="group rounded-2xl p-5 border bg-[var(--card)] border-[var(--line)] hover:border-blue-500/60 hover:shadow-sm transition-all duration-200 flex flex-col justify-between relative"
                            >
                                <div>
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="p-2.5 rounded-xl bg-[var(--soft)] text-[var(--mut)] group-hover:text-blue-600 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40 transition-colors">
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {tool.badge && (
                                                <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                                                    {tool.badge}
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={(e) => handleTogglePin(tool.id, e)}
                                                aria-label={isPinned ? 'Unpin tool' : 'Pin tool'}
                                                title={isPinned ? 'Unpin' : 'Pin'}
                                                className={`rounded-lg p-1 transition-colors ${
                                                    isPinned
                                                        ? 'text-amber-500'
                                                        : 'text-[var(--mut)] opacity-50 hover:opacity-100 hover:text-amber-500'
                                                }`}
                                            >
                                                <FiStar className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
                                            </button>
                                        </div>
                                    </div>
                                    <h3 className="font-bold text-sm text-[var(--fg)] group-hover:text-[var(--blue)] transition-colors">
                                        {tool.name}
                                    </h3>
                                    <p className="text-xs text-[var(--mut)] mt-1 line-clamp-2">
                                        {tool.description}
                                    </p>
                                </div>

                                <div className="mt-4 pt-3 border-t border-[var(--line)]/60 flex items-center justify-between text-[11px] font-semibold text-[var(--mut)] group-hover:text-[var(--blue)] transition-colors">
                                    <span>Open tool</span>
                                    <FiArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
