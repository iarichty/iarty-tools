import { describe, expect, it } from 'vitest';
import { markdownToHtml, optimizeSvg, svgToJsx } from './markdownTools';
import { calculateCidr, chmodToOctal, chmodToSymbolic, octalToChmod } from './networkTools';

describe('markdownTools', () => {
    it('renders headings and escapes raw script tags', () => {
        const html = markdownToHtml('# Hello\n<script>alert(1)</script>');
        expect(html).toContain('<h1');
        expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
        expect(html).not.toContain('<script>');
    });

    it('optimizes SVG and converts attributes to JSX', () => {
        const raw = '<!-- note --><svg stroke-width="2" class="icon"><path fill-rule="evenodd" d="M0 0"/></svg>';
        expect(optimizeSvg(raw)).not.toContain('<!--');
        const jsx = svgToJsx(raw);
        expect(jsx).toContain('strokeWidth="2"');
        expect(jsx).toContain('className="icon"');
        expect(jsx).toContain('fillRule="evenodd"');
    });
});

describe('networkTools', () => {
    it('converts chmod octal and symbolic', () => {
        const st = octalToChmod('755');
        expect(st).not.toBeNull();
        expect(chmodToOctal(st!)).toBe('755');
        expect(chmodToSymbolic(st!)).toBe('rwxr-xr-x');
        expect(octalToChmod('999')).toBeNull();
    });

    it('calculates IPv4 CIDR subnet details', () => {
        const res = calculateCidr('192.168.1.42/24');
        expect(res.valid).toBe(true);
        expect(res.network).toBe('192.168.1.0');
        expect(res.broadcast).toBe('192.168.1.255');
        expect(res.netmask).toBe('255.255.255.0');
        expect(res.firstHost).toBe('192.168.1.1');
        expect(res.lastHost).toBe('192.168.1.254');
        expect(res.usableHosts).toBe(254);
        expect(calculateCidr('999.0.0.0/24').valid).toBe(false);
    });
});
