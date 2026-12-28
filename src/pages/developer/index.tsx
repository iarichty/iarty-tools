import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import HelmetContainer from '@/components/HelmetContainer';
import { Link } from 'react-router-dom';
import {
    FiCode,
    FiCheckSquare,
    FiFileText,
    FiLink,
    FiLayers,
    FiGrid,
    FiLock,
    FiType,
    FiCpu,
    FiPercent,
    FiSearch,
    FiShield,
    FiLayout,
    FiExternalLink,
    FiX,
    FiClock,
    FiImage,
    FiFeather,
    FiSliders,
    FiGlobe,
    FiStar,
} from 'react-icons/fi';
import {
    loadPinnedTools,
    loadRecentTools,
    recordRecentTool,
    togglePinnedTool,
} from '@/lib/devtools/toolPrefs';

const JsonFormatterTool = lazy(() =>
    import('@/components/devtools/JsonFormatterTool').then((m) => ({ default: m.JsonFormatterTool })),
);
const JsonValidatorTool = lazy(() =>
    import('@/components/devtools/JsonValidatorTool').then((m) => ({ default: m.JsonValidatorTool })),
);
const Base64Tool = lazy(() =>
    import('@/components/devtools/Base64Tool').then((m) => ({ default: m.Base64Tool })),
);
const UrlEncoderTool = lazy(() =>
    import('@/components/devtools/UrlEncoderTool').then((m) => ({ default: m.UrlEncoderTool })),
);
const UuidGeneratorTool = lazy(() =>
    import('@/components/devtools/UuidGeneratorTool').then((m) => ({ default: m.UuidGeneratorTool })),
);
const QrCodeTool = lazy(() =>
    import('@/components/devtools/QrCodeTool').then((m) => ({ default: m.QrCodeTool })),
);
const PasswordGeneratorTool = lazy(() =>
    import('@/components/devtools/PasswordGeneratorTool').then((m) => ({ default: m.PasswordGeneratorTool })),
);
const TextSuiteTool = lazy(() =>
    import('@/components/devtools/TextSuiteTool').then((m) => ({ default: m.TextSuiteTool })),
);
const DevUtilitiesSuiteTool = lazy(() =>
    import('@/components/devtools/DevUtilitiesSuiteTool').then((m) => ({ default: m.DevUtilitiesSuiteTool })),
);
const MathSuiteTool = lazy(() =>
    import('@/components/devtools/MathSuiteTool').then((m) => ({ default: m.MathSuiteTool })),
);
const WebSeoSuiteTool = lazy(() =>
    import('@/components/devtools/WebSeoSuiteTool').then((m) => ({ default: m.WebSeoSuiteTool })),
);
const SecuritySuiteTool = lazy(() =>
    import('@/components/devtools/SecuritySuiteTool').then((m) => ({ default: m.SecuritySuiteTool })),
);
const CssEverydaySuiteTool = lazy(() =>
    import('@/components/devtools/CssEverydaySuiteTool').then((m) => ({ default: m.CssEverydaySuiteTool })),
);
const RegexTesterTool = lazy(() =>
    import('@/components/devtools/RegexTesterTool').then((m) => ({ default: m.RegexTesterTool })),
);
const CronParserTool = lazy(() =>
    import('@/components/devtools/CronParserTool').then((m) => ({ default: m.CronParserTool })),
);
const ImageCompressorTool = lazy(() =>
    import('@/components/devtools/ImageCompressorTool').then((m) => ({ default: m.ImageCompressorTool })),
);
const MarkdownPreviewTool = lazy(() =>
    import('@/components/devtools/MarkdownPreviewTool').then((m) => ({ default: m.MarkdownPreviewTool })),
);
const SvgOptimizerTool = lazy(() =>
    import('@/components/devtools/SvgOptimizerTool').then((m) => ({ default: m.SvgOptimizerTool })),
);
const ChmodCidrTool = lazy(() =>
    import('@/components/devtools/ChmodCidrTool').then((m) => ({ default: m.ChmodCidrTool })),
);
const HttpStatusTool = lazy(() =>
    import('@/components/devtools/HttpStatusTool').then((m) => ({ default: m.HttpStatusTool })),
);

type ActiveTab =
    | 'json-formatter'
    | 'json-validator'
    | 'base64'
    | 'url'
    | 'uuid'
    | 'qr'
    | 'password'
    | 'text'
    | 'dev'
    | 'math'
    | 'seo'
    | 'security'
    | 'css'
    | 'regex'
    | 'cron'
    | 'image'
    | 'markdown'
    | 'svg'
    | 'chmod'
    | 'http';

type Category = 'all' | 'pinned' | 'developer' | 'format' | 'security' | 'math' | 'web';

interface ToolItem {
    id: ActiveTab;
    name: string;
    path: string;
    category: Exclude<Category, 'all' | 'pinned'>;
    description: string;
    badge?: string;
    icon: React.ComponentType<{ className?: string }>;
}

const TOOLS_LIST: ToolItem[] = [
    { id: 'json-formatter', name: 'JSON Formatter', path: '/developer/json', category: 'format', description: 'Beautify, minify, sort keys, YAML/XML/CSV/TS converter', badge: 'Popular', icon: FiCode },
    { id: 'json-validator', name: 'JSON Validator', path: '/developer/json', category: 'format', description: 'Detailed syntax error diagnostics & JSON schema validation', icon: FiCheckSquare },
    { id: 'base64', name: 'Base64 Tool', path: '/developer/base64', category: 'format', description: 'Encode/decode text, images, files & URL-safe Base64', icon: FiFileText },
    { id: 'url', name: 'URL Tool', path: '/developer/url', category: 'web', description: 'Encode, decode, parse components & strip UTM tracking', icon: FiLink },
    { id: 'uuid', name: 'UUID Generator', path: '/developer/uuid', category: 'developer', description: 'Generate v1, v4, v5, and v7 time-sortable UUIDs in bulk', badge: 'v7 Sortable', icon: FiLayers },
    { id: 'qr', name: 'QR Code Tool', path: '/developer/qr', category: 'web', description: 'Generate QR codes for URLs, Wi-Fi, vCard with SVG/PNG export', badge: 'Styling', icon: FiGrid },
    { id: 'password', name: 'Password Generator', path: '/developer/password', category: 'security', description: 'Secure passwords, memorable passphrases, PINs with crack-time estimation', badge: 'Entropy', icon: FiLock },
    { id: 'security', name: 'Privacy & Security', path: '/developer/security', category: 'security', description: 'SHA-256/512 hashing, HMAC, AES-256-GCM encryption & PII masking', badge: 'Crypto', icon: FiShield },
    { id: 'text', name: 'Text & Diff Suite', path: '/developer/text', category: 'developer', description: 'Word/char counter, case converter, slugify, deduplicate & visual diff', icon: FiType },
    { id: 'math', name: 'Math & Numbers', path: '/developer/math', category: 'math', description: 'Base converter (BigInt), percentage, random numbers, units & dates', icon: FiPercent },
    { id: 'seo', name: 'Web & SEO Suite', path: '/developer/seo', category: 'web', description: 'Open Graph tags, SERP snippet preview, sitemap.xml & contrast checker', icon: FiSearch },
    { id: 'css', name: 'CSS & Utilities', path: '/developer/css', category: 'developer', description: 'Interactive box-shadow generator, border-radius tuner & decision maker', icon: FiLayout },
    { id: 'dev', name: 'Dev Helpers', path: '/developer/dev', category: 'developer', description: 'JWT token decoder, Unix timestamp converter, color picker & SQL formatter', icon: FiCpu },
    { id: 'regex', name: 'Regex Tester', path: '/developer/regex', category: 'developer', description: 'Live regular expression matcher with highlighting, flags & shareable URL', badge: 'Share', icon: FiCode },
    { id: 'cron', name: 'Cron Parser', path: '/developer/cron', category: 'developer', description: 'Human-readable 5-field cron decoder with upcoming execution preview', badge: 'Share', icon: FiClock },
    { id: 'image', name: 'Image Compressor', path: '/developer/image', category: 'web', description: 'Batch resize & convert PNG, JPG, WebP locally via Canvas with ZIP export', icon: FiImage },
    { id: 'markdown', name: 'Markdown Preview', path: '/developer/markdown', category: 'format', description: 'XSS-safe live Markdown editor with clean HTML export', badge: 'New', icon: FiFileText },
    { id: 'svg', name: 'SVG Optimizer & JSX', path: '/developer/svg', category: 'web', description: 'Minify inline SVG markup and convert attributes to React JSX', badge: 'New', icon: FiFeather },
    { id: 'chmod', name: 'Chmod & CIDR', path: '/developer/chmod', category: 'developer', description: 'Unix permission calculator (octal/symbolic) & IPv4 CIDR subnet tool', badge: 'New', icon: FiSliders },
    { id: 'http', name: 'HTTP Status Codes', path: '/developer/http', category: 'web', description: 'Instant offline HTTP status code reference from 1xx to 5xx', badge: 'New', icon: FiGlobe },
];

const CATEGORIES: Array<{ id: Category; label: string }> = [
    { id: 'all', label: 'All Tools' },
    { id: 'pinned', label: 'Pinned' },
    { id: 'format', label: 'JSON & Data' },
    { id: 'developer', label: 'Developer & Code' },
    { id: 'security', label: 'Privacy & Crypto' },
    { id: 'web', label: 'Web, QR & SEO' },
    { id: 'math', label: 'Math & Numbers' },
];

export default function DevToolsPage() {
    const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
        if (typeof window === 'undefined') return 'json-formatter';
        const param = new URLSearchParams(window.location.search).get('tool') as ActiveTab | null;
        return param && TOOLS_LIST.some((t) => t.id === param) ? param : 'json-formatter';
    });
    const [selectedCategory, setSelectedCategory] = useState<Category>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [pinned, setPinned] = useState<string[]>(loadPinnedTools);
    const [recent, setRecent] = useState<string[]>(loadRecentTools);
    const workspaceRef = useRef<HTMLDivElement | null>(null);

    const selectTool = (id: ActiveTab) => {
        setActiveTab(id);
        setRecent(recordRecentTool(id));
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('tool', id);
            window.history.replaceState({}, '', url.toString());
        }
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleTogglePin = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setPinned(togglePinnedTool(id));
    };

    const filteredTools = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return TOOLS_LIST.filter((t) => {
            const matchesCat =
                selectedCategory === 'all' ||
                (selectedCategory === 'pinned' ? pinned.includes(t.id) : t.category === selectedCategory);
            const matchesSearch =
                !q ||
                t.name.toLowerCase().includes(q) ||
                t.description.toLowerCase().includes(q);
            return matchesCat && matchesSearch;
        }).sort((a, b) => {
            const ap = pinned.includes(a.id) ? 1 : 0;
            const bp = pinned.includes(b.id) ? 1 : 0;
            return bp - ap;
        });
    }, [selectedCategory, searchQuery, pinned]);

    const recentTools = useMemo(
        () => recent.map((id) => TOOLS_LIST.find((t) => t.id === id)).filter((t): t is ToolItem => Boolean(t)),
        [recent],
    );

    const activeToolInfo = TOOLS_LIST.find((t) => t.id === activeTab) || TOOLS_LIST[0];

    return (
        <div className="min-h-screen pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <HelmetContainer
                title="Developer & Online Utilities — IARTY Tools"
                description="Privacy-first, 100% client-side online developer tools: JSON formatter, Base64, UUID v1-v7, QR generator, Password, Regex, Cron, Image Compressor, Markdown, SVG/JSX, Chmod/CIDR, and HTTP codes."
                path="/developer"
            />

            <div className="pointer-events-none fixed inset-0 overflow-hidden opacity-30 dark:opacity-15">
                <div className="absolute right-[-10%] top-[-10%] h-96 w-96 rounded-full bg-blue-500/20 blur-[120px]" />
                <div className="absolute bottom-[-10%] left-[-10%] h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
            </div>

            <div className="mb-8 text-center max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[var(--blue)] dark:bg-blue-950/40 dark:text-blue-400 mb-4 border border-blue-200/50 dark:border-blue-900/30">
                    <span>100% Client-Side · Pure Privacy · Offline Ready</span>
                </div>
                <h1 className="text-3xl sm:text-5xl font-black text-[var(--fg)] tracking-tight">
                    Developer & Online Utilities
                </h1>
                <p className="mt-3 text-sm sm:text-base text-[var(--mut)] max-w-2xl mx-auto">
                    Instant client-side developer toolkit with 80+ utilities. No server requests, no tracking, complete privacy.
                </p>

                <div className="mt-6 max-w-md mx-auto relative">
                    <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--mut)]" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search tools (e.g. regex, cron, markdown, svg, cidr)..."
                        className="w-full pl-10 pr-10 py-2.5 bg-[var(--card)] border border-[var(--line)] rounded-xl text-sm text-[var(--fg)] outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-xs transition-all"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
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
                            <button
                                key={rt.id}
                                type="button"
                                onClick={() => selectTool(rt.id)}
                                className="rounded-full border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 font-medium text-[var(--fg)] hover:border-blue-500 hover:text-blue-600"
                            >
                                {rt.name}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
                {CATEGORIES.map((cat) => (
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-10">
                {filteredTools.map((tool) => {
                    const isActive = activeTab === tool.id;
                    const isPinned = pinned.includes(tool.id);
                    const Icon = tool.icon;
                    return (
                        <div
                            key={tool.id}
                            onClick={() => selectTool(tool.id)}
                            className={`group cursor-pointer rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between relative ${
                                isActive
                                    ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-500 shadow-xs ring-1 ring-blue-500/30'
                                    : 'bg-[var(--card)] border-[var(--line)] hover:border-blue-400/60 hover:shadow-xs'
                            }`}
                        >
                            <div>
                                <div className="flex items-start justify-between mb-3">
                                    <div
                                        className={`p-2.5 rounded-xl transition-colors ${
                                            isActive
                                                ? 'bg-blue-600 text-white'
                                                : 'bg-[var(--soft)] text-[var(--mut)] group-hover:text-blue-600 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40'
                                        }`}
                                    >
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
                                <h3 className={`font-bold text-sm ${isActive ? 'text-blue-700 dark:text-blue-300' : 'text-[var(--fg)]'}`}>
                                    {tool.name}
                                </h3>
                                <p className="text-xs text-[var(--mut)] mt-1 line-clamp-2">{tool.description}</p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-[var(--line)]/60 flex items-center justify-between text-[11px] font-semibold">
                                <span className={isActive ? 'text-blue-600 dark:text-blue-400' : 'text-[var(--mut)]'}>
                                    {isActive ? '● Active Workspace' : 'Open Tool'}
                                </span>
                                <Link
                                    to={tool.path}
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-[var(--mut)] hover:text-blue-600 flex items-center gap-1"
                                    title="Open dedicated page"
                                >
                                    <span>Page</span>
                                    <FiExternalLink className="w-3 h-3" />
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div ref={workspaceRef} className="mb-4 flex scroll-mt-24 items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--mut)] uppercase tracking-wider">Active Workspace:</span>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-blue-50 text-[var(--blue)] dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200/40 dark:border-blue-900/30">
                        {activeToolInfo.name}
                    </span>
                </div>
                <Link
                    to={activeToolInfo.path}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--blue)] hover:underline"
                >
                    <span>Open Full SEO Page</span>
                    <FiExternalLink className="w-3 h-3" />
                </Link>
            </div>

            <div className="transition-all duration-300">
                <Suspense
                    fallback={
                        <div className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-12 text-center text-sm font-semibold text-[var(--mut)]">
                            Loading tool…
                        </div>
                    }
                >
                    {activeTab === 'json-formatter' && <JsonFormatterTool />}
                    {activeTab === 'json-validator' && <JsonValidatorTool />}
                    {activeTab === 'base64' && <Base64Tool />}
                    {activeTab === 'url' && <UrlEncoderTool />}
                    {activeTab === 'uuid' && <UuidGeneratorTool />}
                    {activeTab === 'qr' && <QrCodeTool />}
                    {activeTab === 'password' && <PasswordGeneratorTool />}
                    {activeTab === 'text' && <TextSuiteTool />}
                    {activeTab === 'math' && <MathSuiteTool />}
                    {activeTab === 'seo' && <WebSeoSuiteTool />}
                    {activeTab === 'security' && <SecuritySuiteTool />}
                    {activeTab === 'css' && <CssEverydaySuiteTool />}
                    {activeTab === 'dev' && <DevUtilitiesSuiteTool />}
                    {activeTab === 'regex' && <RegexTesterTool />}
                    {activeTab === 'cron' && <CronParserTool />}
                    {activeTab === 'image' && <ImageCompressorTool />}
                    {activeTab === 'markdown' && <MarkdownPreviewTool />}
                    {activeTab === 'svg' && <SvgOptimizerTool />}
                    {activeTab === 'chmod' && <ChmodCidrTool />}
                    {activeTab === 'http' && <HttpStatusTool />}
                </Suspense>
            </div>
        </div>
    );
}
