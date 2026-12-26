/**
 * Zero-dependency, XSS-safe Markdown -> HTML converter & SVG -> React JSX helper.
 */

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatInline(raw: string): string {
    let s = escapeHtml(raw);
    s = s.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[0.9em]">$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline dark:text-blue-400">$1</a>');
    return s;
}

export function markdownToHtml(md: string): string {
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    const out: string[] = [];
    let inCode = false;
    let codeBuf: string[] = [];
    let inList: 'ul' | 'ol' | null = null;

    const closeList = () => {
        if (inList) {
            out.push(`</${inList}>`);
            inList = null;
        }
    };

    for (const line of lines) {
        if (line.trim().startsWith('```')) {
            closeList();
            if (inCode) {
                out.push(`<pre class="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
                codeBuf = [];
                inCode = false;
            } else {
                inCode = true;
            }
            continue;
        }
        if (inCode) {
            codeBuf.push(line);
            continue;
        }
        if (!line.trim()) {
            closeList();
            continue;
        }
        if (/^---+$/.test(line.trim())) {
            closeList();
            out.push('<hr class="my-4 border-slate-300 dark:border-white/15" />');
            continue;
        }
        const h = line.match(/^(#{1,6})\s+(.*)$/);
        if (h) {
            closeList();
            const level = h[1].length;
            out.push(`<h${level} class="font-bold mt-4 mb-2">${formatInline(h[2])}</h${level}>`);
            continue;
        }
        if (line.startsWith('> ')) {
            closeList();
            out.push(`<blockquote class="border-l-4 border-blue-500 pl-3 italic opacity-85 my-2">${formatInline(line.slice(2))}</blockquote>`);
            continue;
        }
        const ul = line.match(/^[-*]\s+(.*)$/);
        if (ul) {
            if (inList !== 'ul') {
                closeList();
                out.push('<ul class="list-disc pl-6 my-2 space-y-1">');
                inList = 'ul';
            }
            out.push(`<li>${formatInline(ul[1])}</li>`);
            continue;
        }
        const ol = line.match(/^\d+\.\s+(.*)$/);
        if (ol) {
            if (inList !== 'ol') {
                closeList();
                out.push('<ol class="list-decimal pl-6 my-2 space-y-1">');
                inList = 'ol';
            }
            out.push(`<li>${formatInline(ol[1])}</li>`);
            continue;
        }
        closeList();
        out.push(`<p class="my-2">${formatInline(line)}</p>`);
    }

    if (inCode) {
        out.push(`<pre class="overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
    }
    closeList();
    return out.join('\n');
}

export function optimizeSvg(svg: string): string {
    return svg
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<\?xml[\s\S]*?\?>/gi, '')
        .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
        .replace(/\s{2,}/g, ' ')
        .replace(/>\s+</g, '><')
        .trim();
}

const SVG_ATTR_MAP: Record<string, string> = {
    class: 'className',
    'stroke-width': 'strokeWidth',
    'stroke-linecap': 'strokeLinecap',
    'stroke-linejoin': 'strokeLinejoin',
    'stroke-dasharray': 'strokeDasharray',
    'stroke-dashoffset': 'strokeDashoffset',
    'stroke-miterlimit': 'strokeMiterlimit',
    'stroke-opacity': 'strokeOpacity',
    'fill-rule': 'fillRule',
    'fill-opacity': 'fillOpacity',
    'clip-rule': 'clipRule',
    'clip-path': 'clipPath',
    'stop-color': 'stopColor',
    'stop-opacity': 'stopOpacity',
    'font-size': 'fontSize',
    'font-family': 'fontFamily',
    'text-anchor': 'textAnchor',
    'xmlns:xlink': 'xmlnsXlink',
    'xlink:href': 'xlinkHref',
};

export function svgToJsx(svg: string): string {
    let out = optimizeSvg(svg);
    for (const [k, v] of Object.entries(SVG_ATTR_MAP)) {
        const re = new RegExp(`\\b${k.replace(':', '\\:')}=`, 'g');
        out = out.replace(re, `${v}=`);
    }
    return `export function Icon(props: React.SVGProps<SVGSVGElement>) {\n  return (\n    ${out.replace('<svg', '<svg {...props}')}\n  );\n}`;
}
