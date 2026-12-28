import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(__dirname, '..', 'dist')
const SITE_URL = 'https://tools.iarty.biz.id'

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const ROUTES = [
  ['/instagram', 'Instagram Analyzer — IARTY Tools', 'Analyze your Instagram export locally for non-followers, mutuals, and fans. Zero uploads.'],
  ['/instagram/how-analyze-works', 'How Instagram Analysis Works — IARTY Tools', 'Step-by-step guide to exporting and analyzing your Instagram data safely in your browser.'],
  ['/tiktok', 'TikTok Analyzer — IARTY Tools', 'Analyze your TikTok follower and following export 100% client-side in your browser.'],
  ['/tiktok/how-analyze-works', 'How TikTok Analysis Works — IARTY Tools', 'Step-by-step guide to exporting and analyzing your TikTok data locally.'],
  ['/threads', 'Threads Analyzer — IARTY Tools', 'Analyze your Threads data export locally with zero server uploads.'],
  ['/threads/how-analyze-works', 'How Threads Analysis Works — IARTY Tools', 'Learn how to export and analyze Threads data safely inside your browser.'],
  ['/x', 'X (Twitter) Analyzer — IARTY Tools', 'Analyze your X (Twitter) archive export 100% client-side in your browser.'],
  ['/x/how-analyze-works', 'How X Analysis Works — IARTY Tools', 'Step-by-step guide to exporting and analyzing your X archive locally.'],
  ['/compare', 'Compare Snapshots — IARTY Tools', 'Compare two social media export snapshots locally to spot new followers and unfollowers.'],
  ['/developer', 'Developer Utilities (19 Free Browser Tools) — IARTY Tools', '19 free, privacy-first browser utilities: JSON, Base64, Regex, Cron, UUID, QR, Image, SVG, Chmod, HTTP, and more.'],
  ['/developer/base64', 'Base64 Encoder & Decoder — IARTY Tools', 'Encode and decode Base64 strings locally in your browser.'],
  ['/developer/css', 'CSS Utilities — IARTY Tools', 'Client-side CSS formatting and generation tools.'],
  ['/developer/json', 'JSON Formatter & Validator — IARTY Tools', 'Format, validate, and minify JSON locally in your browser.'],
  ['/developer/math', 'Math Utilities — IARTY Tools', 'Browser-based math and number base utilities.'],
  ['/developer/password', 'Password Generator — IARTY Tools', 'Generate strong cryptographic passwords locally in your browser.'],
  ['/developer/qr', 'QR Code Generator — IARTY Tools', 'Generate custom QR codes locally with zero server uploads.'],
  ['/developer/security', 'Security Utilities — IARTY Tools', 'Client-side hashing, JWT decoding, and security helpers.'],
  ['/developer/seo', 'SEO Utilities — IARTY Tools', 'Preview meta tags and open graph snippets locally.'],
  ['/developer/text', 'Text Utilities — IARTY Tools', 'Case conversion, diffing, and text counting tools in your browser.'],
  ['/developer/url', 'URL Encoder & Parser — IARTY Tools', 'Parse, encode, and decode URLs and query parameters locally.'],
  ['/developer/uuid', 'UUID Generator — IARTY Tools', 'Generate UUIDs locally in your browser.'],
  ['/developer/dev', 'Dev Snippets & Converters — IARTY Tools', 'Handy browser-based developer converters and helpers.'],
  ['/developer/regex', 'Regex Tester — IARTY Tools', 'Test and debug regular expressions live in your browser.'],
  ['/developer/cron', 'Cron Expression Parser — IARTY Tools', 'Parse and explain cron expressions locally.'],
  ['/developer/image', 'Image Compressor & Converter — IARTY Tools', 'Compress and convert images locally inside your browser.'],
  ['/developer/markdown', 'Markdown Live Preview — IARTY Tools', 'Write and preview Markdown locally with zero uploads.'],
  ['/developer/svg', 'SVG Optimizer & JSX Converter — IARTY Tools', 'Optimize SVGs and convert them to React JSX locally.'],
  ['/developer/chmod', 'Chmod & Permissions Calculator — IARTY Tools', 'Calculate Unix file permissions interactively in your browser.'],
  ['/developer/http', 'HTTP Status Codes Reference — IARTY Tools', 'Fast searchable reference of HTTP status codes and meanings.'],
  ['/privacy', 'Privacy Policy — IARTY Tools', 'Privacy policy for IARTY Tools — 100% client-side processing with zero server uploads.'],
  ['/terms', 'Terms of Service — IARTY Tools', 'Terms of service for using IARTY Tools.'],
]

const templateHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')

for (const [routePath, title, description] of ROUTES) {
  const url = `${SITE_URL}${routePath}`
  const html = templateHtml
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${esc(url)}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${esc(url)}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(description)}" />`)
    .replace('<div id="root"></div>', `<div id="root"></div><noscript><main><h1>${esc(title)}</h1><p>${esc(description)}</p></main></noscript>`)

  const outDir = path.join(DIST, routePath.replace(/^\//, ''))
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8')
}

console.log(`[prerender] iarty-tools: wrote ${ROUTES.length} static route shells`)
