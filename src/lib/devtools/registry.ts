export type DevToolCategory = 'format' | 'developer' | 'security' | 'web' | 'math';

export interface DevToolMeta {
    /** Canonical id shared by /developer hub, CommandPalette, pinned & recent prefs. */
    id: string;
    name: string;
    path: string;
    category: DevToolCategory;
    description: string;
    /** Searchable keywords including nested suite sub-tools. */
    keywords: string;
    badge?: string;
}

export const DEV_TOOL_CATEGORIES: Array<{ id: 'all' | 'pinned' | DevToolCategory; label: string }> = [
    { id: 'all', label: 'All Tools' },
    { id: 'pinned', label: 'Pinned' },
    { id: 'format', label: 'JSON & Data' },
    { id: 'developer', label: 'Developer & Code' },
    { id: 'security', label: 'Privacy & Crypto' },
    { id: 'web', label: 'Web, QR & SEO' },
    { id: 'math', label: 'Math & Numbers' },
];

export const DEV_TOOLS_REGISTRY: DevToolMeta[] = [
    {
        id: 'json',
        name: 'JSON Formatter & Validator',
        path: '/developer/json',
        category: 'format',
        description: 'Beautify, minify, sort keys, convert YAML/XML/CSV/TS & validate JSON Schema',
        keywords: 'json format beautify minify validate schema yaml xml csv typescript sort escape',
        badge: 'Popular',
    },
    {
        id: 'base64',
        name: 'Base64 Tool',
        path: '/developer/base64',
        category: 'format',
        description: 'Encode/decode text, images, files & URL-safe Base64',
        keywords: 'base64 encode decode file image url-safe',
    },
    {
        id: 'url',
        name: 'URL Encoder & Parser',
        path: '/developer/url',
        category: 'web',
        description: 'Encode, decode, parse components & strip UTM tracking',
        keywords: 'url uri encode decode parser query params utm strip',
    },
    {
        id: 'uuid',
        name: 'UUID Generator',
        path: '/developer/uuid',
        category: 'developer',
        description: 'Generate v1, v4, v5, and v7 time-sortable UUIDs in bulk',
        keywords: 'uuid guid v1 v4 v5 v7 bulk sortable validate',
        badge: 'v7',
    },
    {
        id: 'qr',
        name: 'QR Code Generator',
        path: '/developer/qr',
        category: 'web',
        description: 'Generate QR codes for URLs, Wi-Fi & vCard with SVG/PNG export',
        keywords: 'qr qrcode wifi vcard svg png generator',
    },
    {
        id: 'password',
        name: 'Password Generator',
        path: '/developer/password',
        category: 'security',
        description: 'Secure passwords, memorable passphrases & PINs with crack-time estimate',
        keywords: 'password passphrase pin entropy random bulk',
    },
    {
        id: 'security',
        name: 'Hash, HMAC & AES Crypto',
        path: '/developer/security',
        category: 'security',
        description: 'SHA-256/512 hashing, HMAC, AES-256-GCM encryption, PII masking & token gen',
        keywords: 'hash sha256 sha512 hmac aes encrypt decrypt pii mask token crypto privacy',
        badge: 'Suite',
    },
    {
        id: 'text',
        name: 'Text, Case & Diff Suite',
        path: '/developer/text',
        category: 'developer',
        description: 'Word/char counter, case converter, slugify, deduplicate & visual diff',
        keywords: 'text word count char case uppercase lowercase camelcase snake slugify duplicate diff compare',
        badge: 'Suite',
    },
    {
        id: 'math',
        name: 'Math & Unit Converters',
        path: '/developer/math',
        category: 'math',
        description: 'Base converter (BigInt), percent, random, fractions, units, dates, roman & stats',
        keywords: 'math base hex binary octal decimal bigint percentage random fraction unit date roman average median',
        badge: 'Suite',
    },
    {
        id: 'seo',
        name: 'Web & SEO Suite',
        path: '/developer/seo',
        category: 'web',
        description: 'Open Graph tags, SERP snippet preview, sitemap.xml, robots.txt & contrast checker',
        keywords: 'seo og opengraph serp sitemap robots contrast wcag color meta',
        badge: 'Suite',
    },
    {
        id: 'css',
        name: 'CSS Shadow & Radius',
        path: '/developer/css',
        category: 'developer',
        description: 'Interactive box-shadow generator, border-radius tuner & quick decision picker',
        keywords: 'css shadow box-shadow border-radius tuner decision picker',
    },
    {
        id: 'dev',
        name: 'JWT, Timestamp & SQL',
        path: '/developer/dev',
        category: 'developer',
        description: 'JWT token decoder, Unix timestamp converter, color picker, SQL formatter & HTML entities',
        keywords: 'jwt token decode timestamp unix epoch color hex rgb hsl sql format html entities',
        badge: 'Suite',
    },
    {
        id: 'regex',
        name: 'Regex Tester',
        path: '/developer/regex',
        category: 'developer',
        description: 'Live regular expression matcher with highlighting, flags & shareable URL',
        keywords: 'regex regexp regular expression match groups flags',
    },
    {
        id: 'cron',
        name: 'Cron Parser',
        path: '/developer/cron',
        category: 'developer',
        description: 'Human-readable 5-field cron decoder with upcoming execution preview',
        keywords: 'cron crontab schedule next run',
    },
    {
        id: 'image',
        name: 'Image Compressor',
        path: '/developer/image',
        category: 'web',
        description: 'Batch resize & convert PNG, JPG, WebP locally via Canvas with ZIP export',
        keywords: 'image compress resize convert webp png jpg zip',
    },
    {
        id: 'markdown',
        name: 'Markdown Preview',
        path: '/developer/markdown',
        category: 'format',
        description: 'XSS-safe live Markdown editor with clean HTML export',
        keywords: 'markdown md html preview editor export',
    },
    {
        id: 'svg',
        name: 'SVG Optimizer & JSX',
        path: '/developer/svg',
        category: 'web',
        description: 'Minify inline SVG markup and convert attributes to React JSX',
        keywords: 'svg minify optimize icon react jsx',
    },
    {
        id: 'chmod',
        name: 'Chmod & CIDR',
        path: '/developer/chmod',
        category: 'developer',
        description: 'Unix permission calculator (octal/symbolic) & IPv4 CIDR subnet tool',
        keywords: 'chmod permissions octal linux cidr subnet ipv4 network',
    },
    {
        id: 'http',
        name: 'HTTP Status Codes',
        path: '/developer/http',
        category: 'web',
        description: 'Instant offline HTTP status code reference from 1xx to 5xx',
        keywords: 'http status code 200 301 400 401 403 404 500 reference',
    },
];
