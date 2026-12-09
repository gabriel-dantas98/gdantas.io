import React from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { NextSeo } from 'next-seo';

import { OP } from './tokens';
import { OperatorHeader } from './Header';
import { OperatorFooter } from './Footer';
import { useI18n } from '~/lib/i18n';
import { StructuredData } from '~/components/Seo/StructuredData';
import { alternateUrls, canonicalUrl, metaDescription } from '~/lib/site-metadata';

interface OperatorPageProps {
	title: string;
	description?: string;
	active?: string;
	noIndex?: boolean;
	structuredData?: object | object[];
	openGraphType?: 'website' | 'article';
	socialImage?: string;
	jsonLd?: Record<string, unknown>;
	children: React.ReactNode;
}

const DEFAULT_DESC = "Hey 👋 I'm Gabriel, a site reliability engineer";
const DEFAULT_OG_IMAGE = 'https://gdantas.com.br/og/default.png';

// Moldura das páginas internas (visual da home v2): NextSeo (OG + twitter +
// canonical) + Head + barra de progresso + header de vidro + main + footer
// com contatos. A API fica estável: as páginas só passam title/active/children. Fontes vêm do
// _document.tsx (carregam uma vez por origem). GSAP é carregado via
// dynamic import no _app.tsx (lib/gsap-loader.ts), não mais via <Script> CDN.
export function OperatorPage({
	title,
	description = DEFAULT_DESC,
	active,
	noIndex,
	structuredData,
	openGraphType = 'website',
	socialImage = DEFAULT_OG_IMAGE,
	jsonLd,
	children,
}: OperatorPageProps) {
	const router = useRouter();
	const { locale } = useI18n();
	const url = canonicalUrl(router.asPath);
	const languageAlternates = alternateUrls(router.asPath);
	const desc = metaDescription(description);

	return (
		<>
			<NextSeo
				title={title}
				description={desc}
				canonical={url}
				noindex={noIndex}
				openGraph={{
					title,
					description: desc,
					url,
					locale: locale === 'en' ? 'en_US' : 'pt_BR',
					type: openGraphType,
					site_name: 'gdantas',
					images: [{ url: socialImage, alt: title, width: 1200, height: 630 }],
				}}
				twitter={{
					cardType: 'summary_large_image',
					handle: '@gdantas',
					site: '@gdantas',
				}}
				languageAlternates={noIndex ? [] : languageAlternates}
				additionalMetaTags={[
					{ name: 'theme-color', content: OP.bg },
					{ name: 'color-scheme', content: 'dark' },
					{ name: 'author', content: 'Gabriel Dantas' },
					{ name: 'twitter:title', content: title },
					{ name: 'twitter:description', content: desc },
					{ name: 'twitter:image', content: socialImage },
					{ name: 'twitter:image:alt', content: title },
				]}
			/>
			<Head>
				{jsonLd && (
					<script
						type="application/ld+json"
						dangerouslySetInnerHTML={{
							__html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
						}}
					/>
				)}
				<style>{`
					html, body { background: ${OP.bg}; scroll-behavior: smooth; }
					body { font-family: ${OP.sans}; color: ${OP.fg}; margin: 0; }
					@keyframes op-blink { 50% { opacity: 0 } }
					@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
				`}</style>
			</Head>
			{structuredData && <StructuredData data={structuredData} />}
			<div
				style={{
					minHeight: '100vh',
					background: OP.bg,
					color: OP.fg,
					fontFamily: OP.sans,
				}}
			>
				<OperatorHeader active={active} />
				<main style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 28px 0' }}>
					{children}
				</main>
				<OperatorFooter />
			</div>
		</>
	);
}
