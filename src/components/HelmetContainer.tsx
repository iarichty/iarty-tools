import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import MetadataConfig from '@/config/Metadata';

interface HelmetContainerProps {
    children?: ReactNode;
    /** Page-specific title. Falls back to the site-wide default. */
    title?: string;
    /** Page-specific description for SEO & AEO answer summaries. */
    description?: string;
    /** Route-relative path (e.g. "/developer"). Used for the canonical URL. */
    path?: string;
    /** Optional FAQ schema items for AEO rich snippets. */
    faq?: Array<{ question: string; answer: string }>;
    /** When true, emits `noindex, nofollow` so crawlers skip the page. */
    noindex?: boolean;
}

/**
 * Centralises SEO tags. Rendered per page so the title, canonical URL and
 * Open Graph data reflect the current route.
 */
export default function HelmetContainer({ children, title, description, path, faq, noindex = false }: HelmetContainerProps) {
    const { openGraph, twitter, robots, icons, authors, metadataBase, alternates } =
        MetadataConfig;
    const seoTitle = title ?? MetadataConfig.title;
    const seoDesc = description ?? MetadataConfig.description;
    const ogImage = openGraph.images[0];
    const canonical = path ? `${metadataBase}${path}` : metadataBase;

    // Structured data (SEO + AEO + GEO / Knowledge Graph)
    const graphItems: Record<string, unknown>[] = [
        {
            '@type': 'WebSite',
            '@id': `${metadataBase}/#website`,
            url: metadataBase,
            name: 'IARTY Tools',
            description: MetadataConfig.description,
            inLanguage: ['en', 'id', 'zh'],
        },
        {
            '@type': 'SoftwareApplication',
            name: seoTitle,
            url: canonical,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Any',
            description: seoDesc,
            offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'IDR',
            },
            publisher: {
                '@type': 'Organization',
                name: 'PT IARTY TEKNOLOGI DIGITAL',
                url: 'https://iarty.biz.id',
                sameAs: [
                    'https://iarty.biz.id',
                    'https://github.com/iarichty',
                    'https://x.com/iartyid',
                ],
                address: {
                    '@type': 'PostalAddress',
                    addressCountry: 'ID',
                    addressRegion: 'Indonesia',
                },
            },
        },
    ];

    if (faq && faq.length > 0) {
        graphItems.push({
            '@type': 'FAQPage',
            mainEntity: faq.map(f => ({
                '@type': 'Question',
                name: f.question,
                acceptedAnswer: {
                    '@type': 'Answer',
                    text: f.answer,
                },
            })),
        });
    }

    const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': graphItems,
    };

    return (
        <Helmet>
            <title>{seoTitle}</title>
            {children}

            <meta name="description" content={seoDesc} />
            <meta name="keywords" content={MetadataConfig.keywords.join(', ')} />
            <meta name="author" content={authors.name} />
            {!noindex && <link rel="canonical" href={canonical} />}
            {!noindex &&
                alternates.languages &&
                Object.entries(alternates.languages).map(([lang, href]) => (
                    <link key={lang} rel="alternate" hrefLang={lang} href={path ? `${href}${path}` : href} />
                ))}
            <meta name="theme-color" content="#0a0a0c" />
            <meta
                name="robots"
                content={
                    noindex
                        ? 'noindex, nofollow'
                        : `${robots.index ? 'index' : 'noindex'}, ${robots.follow ? 'follow' : 'nofollow'}`
                }
            />

            {/* GEO & Regional Meta */}
            <meta name="geo.region" content="ID" />
            <meta name="geo.placename" content="Indonesia" />

            {/* Open Graph */}
            <meta property="og:type" content={openGraph.type} />
            <meta property="og:title" content={seoTitle} />
            <meta property="og:description" content={seoDesc} />
            <meta property="og:url" content={canonical} />
            <meta property="og:site_name" content={openGraph.siteName} />
            <meta property="og:locale" content={openGraph.locale} />
            {ogImage && (
                <>
                    <meta property="og:image" content={ogImage.url} />
                    <meta property="og:image:width" content={String(ogImage.width)} />
                    <meta property="og:image:height" content={String(ogImage.height)} />
                    <meta property="og:image:type" content={ogImage.type} />
                    <meta property="og:image:alt" content={ogImage.alt} />
                </>
            )}

            {/* Twitter / X */}
            <meta name="twitter:card" content={twitter.card} />
            {twitter.site && <meta name="twitter:site" content={twitter.site} />}
            {twitter.creator && <meta name="twitter:creator" content={twitter.creator} />}
            <meta name="twitter:title" content={seoTitle} />
            <meta name="twitter:description" content={seoDesc} />
            {twitter.images[0] && (
                <>
                    <meta name="twitter:image" content={twitter.images[0]} />
                    {ogImage && <meta name="twitter:image:alt" content={ogImage.alt} />}
                </>
            )}

            {/* Icons */}
            <link rel="icon" type="image/x-icon" href={icons.icon[0]?.url ?? '/favicon.ico'} />
            <link rel="apple-touch-icon" href={icons.apple[0]?.url} />

            {/* Structured data */}
            <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
        </Helmet>
    );
}
