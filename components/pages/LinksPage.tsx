import React, { useState } from 'react';
import type { GetStaticProps } from 'next';
import posthog from 'posthog-js';

import { OP, OperatorPage, useReveal } from '~/components/Operator';
import { PageHero } from '~/components/Work';
import linktreeData from '~/data/linktree.json';
import { I18nProvider, useI18n, useT } from '~/lib/i18n';
import { responsive } from '~/lib/images';
import { loadShortcuts } from '~/lib/shortcuts';
import { buildCollectionPage } from '~/lib/structured-data';

// /links como tabela de rotas de ingress: rota à esquerda, backend à direita.
// Um painel "curl -sI" mostra o redirect da rota em foco (montado a partir do
// destino do link; não faz requisição).
//
// Bug antigo do mobile: os cartões tinham altura fixa (grid-auto-rows: 96px)
// e o título era o único item flex com overflow:hidden, então o flexbox
// encolhia ele pra ~3px quando a Martian Mono (mais alta e larga que a Plex)
// estourava a altura. Aqui nada tem altura fixa e o título só quebra linha.

interface LinkItem {
	title: string;
	icon: string;
	url: string;
	alias: string | null;
}

interface LinksProps {
	links: LinkItem[];
}

export const getStaticProps: GetStaticProps<LinksProps> = async () => {
	const shortcuts = loadShortcuts();
	const links = (linktreeData as Array<{ title: string; icon: string; url: string }>).map((l) => ({
		title: l.title,
		icon: l.icon,
		url: l.url,
		alias: shortcuts.find((s) => s.url === l.url)?.slug ?? null,
	}));
	return { props: { links } };
};

type Kind = 'video' | 'code' | 'pro' | 'write' | 'mail' | 'shop' | 'link';

// Mapeia o ícone feather (e a URL) pra um tipo de rota.
function kindOf(l: LinkItem): Kind {
	if (/reserva\.ink|loja|shop/i.test(l.url)) return 'shop';
	if (l.icon.includes('youtube')) return 'video';
	if (l.icon.includes('github')) return 'code';
	if (l.icon.includes('linkedin')) return 'pro';
	if (l.icon.includes('book')) return 'write';
	if (l.icon.includes('mail')) return 'mail';
	return 'link';
}

const KIND_COLOR: Record<Kind, string> = {
	video: OP.pagerText,
	code: OP.amber,
	pro: OP.violetText,
	write: OP.ok,
	mail: OP.amber,
	shop: OP.pagerText,
	link: OP.dim,
};

const isInternal = (url: string) => url.startsWith('/');

function backendOf(url: string) {
	if (isInternal(url)) return `gdantas.com.br${url}`;
	return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

export function LinksPage({ links, locale = 'pt' }: LinksProps & { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<LinksPageInner links={links} />
		</I18nProvider>
	);
}

function LinksPageInner({ links }: LinksProps) {
	const t = useT();
	const { locale } = useI18n();
	const k = (key: string) => t(`workV2.links.${key}`);
	const [probe, setProbe] = useState<LinkItem | null>(null);
	const listRef = useReveal({ stagger: 0.06, y: 16 });
	const path = locale === 'en' ? '/en/links' : '/links';

	return (
		<OperatorPage
			title={t('seo.links.title')}
			description={t('seo.links.description')}
			structuredData={buildCollectionPage({
				locale,
				path,
				name: t('seo.links.title'),
				description: t('seo.links.description'),
				items: links.map((link) => ({ name: link.title, url: link.url })),
			})}
			active="/">
			<PageHero eyebrow={k('eyebrow')} titlePre={k('titlePre')} titleEm={k('titleEm')} lead={k('lead')} />

			<div className="lk-layout">
				<div>
					<div className="lk-head" aria-hidden="true">
						<span>{k('colRoute')}</span>
						<span>→ {k('colBackend')}</span>
					</div>
					<ul ref={listRef as unknown as React.Ref<HTMLUListElement>} className="lk-list">
						{links.map((l) => {
							const kind = kindOf(l);
							const color = KIND_COLOR[kind];
							const internal = isInternal(l.url);
							return (
								<li key={l.url}>
									<a
										href={l.url}
										{...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
										className="lk-route"
										onMouseEnter={() => setProbe(l)}
										onFocus={() => setProbe(l)}
										onClick={() =>
											posthog.capture('link_clicked', {
												link_title: l.title,
												link_type: kind,
											})
										}>
										<span className="lk-tag" style={{ color, borderColor: color }}>
											{k(`kinds.${kind}`)}
										</span>
										<span className="lk-title">{l.title}</span>
										<span className="lk-backend">
											<span aria-hidden="true" style={{ color: OP.dim2 }}>
												→{' '}
											</span>
											{backendOf(l.url)}
										</span>
										<span className="lk-meta">
											<span>{internal ? k('internal') : k('external')}</span>
											{l.alias && (
												<span>
													{k('alias')} <span style={{ color: OP.amber }}>/go/{l.alias}</span>
												</span>
											)}
										</span>
										<span className="lk-arrow" aria-hidden="true" style={{ color }}>
											{internal ? '→' : '↗'}
										</span>
									</a>
								</li>
							);
						})}
					</ul>
					<p className="lk-count">
						<span style={{ color: OP.amber }}>{links.length}</span> {k('count')}
					</p>
				</div>

				<div className="lk-side">
				<figure className="lk-photo">
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img
						{...responsive('/photos/events/retrato-janela.jpg', '(max-width: 760px) 100vw, 480px')}
						alt="Gabriel Dantas"
						loading="lazy"
					/>
					<figcaption>{k('photoCaption')}</figcaption>
				</figure>
				<aside className="lk-probe" aria-live="polite">
					<div className="lk-probe-bar">
						<span className="lk-dots" aria-hidden="true">
							<i />
							<i />
							<i />
						</span>
						{k('probeTitle')}
					</div>
					<pre className="lk-probe-body">
						{probe ? (
							<>
								<span style={{ color: OP.dim2 }}>$ curl -sI </span>
								{probe.alias ? `gdantas.com.br/go/${probe.alias}` : backendOf(probe.url)}
								{'\n'}
								<span style={{ color: OP.ok }}>
									HTTP/2 {probe.alias ? '301' : isInternal(probe.url) ? '200' : '302'}
								</span>
								{'\n'}
								<span style={{ color: OP.dim2 }}>location: </span>
								<span style={{ color: OP.amber }}>
									{isInternal(probe.url) ? `https://gdantas.com.br${probe.url}` : probe.url}
								</span>
								{'\n'}
								<span style={{ color: OP.dim2 }}>x-route-kind: </span>
								{kindOf(probe)}
							</>
						) : (
							<span style={{ color: OP.dim2 }}>{k('probeIdle')}</span>
						)}
					</pre>
					<p className="lk-probe-note">{k('probeNote')}</p>
				</aside>
				</div>
			</div>

			<style jsx>{`
				.lk-layout {
					display: grid;
					grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
					gap: 40px;
					align-items: start;
				}
				.lk-head {
					display: grid;
					grid-template-columns: 110px minmax(0, 1fr);
					gap: 18px;
					padding: 0 20px 10px;
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				.lk-list {
					list-style: none;
					margin: 0;
					padding: 0;
					display: grid;
					gap: 10px;
				}
				.lk-route {
					display: grid;
					grid-template-columns: 110px minmax(0, 1fr) 28px;
					grid-template-areas:
						'tag title arrow'
						'tag backend arrow'
						'tag meta arrow';
					gap: 6px 18px;
					align-items: center;
					padding: 18px 20px;
					background: ${OP.bg2};
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					text-decoration: none;
					color: ${OP.fg};
					transition: border-color 140ms ease, background 140ms ease, transform 140ms ease;
				}
				.lk-route:hover,
				.lk-route:focus-visible {
					border-color: ${OP.amberLine};
					background: ${OP.bg3};
					transform: translateX(4px);
					outline: none;
				}
				.lk-route:focus-visible {
					box-shadow: 0 0 0 2px ${OP.amber};
				}
				.lk-tag {
					grid-area: tag;
					justify-self: start;
					font-family: ${OP.font};
					font-size: 10.5px;
					letter-spacing: 0.12em;
					text-transform: uppercase;
					border: 1px solid;
					padding: 3px 8px;
					white-space: nowrap;
				}
				.lk-title {
					grid-area: title;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 20px;
					line-height: 1.3;
					color: ${OP.fg};
					overflow-wrap: anywhere;
				}
				.lk-backend {
					grid-area: backend;
					font-family: ${OP.font};
					font-size: 12.5px;
					line-height: 1.4;
					color: ${OP.codeFg};
					overflow-wrap: anywhere;
				}
				.lk-meta {
					grid-area: meta;
					display: flex;
					flex-wrap: wrap;
					gap: 4px 16px;
					font-family: ${OP.font};
					font-size: 11.5px;
					color: ${OP.dim2};
				}
				.lk-arrow {
					grid-area: arrow;
					justify-self: end;
					font-size: 16px;
				}
				.lk-count {
					margin: 22px 0 0;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim};
				}
				.lk-side {
					position: sticky;
					top: 88px;
					display: grid;
					gap: 16px;
				}
				.lk-photo {
					margin: 0 0 0 18%;
					position: relative;
				}
				.lk-photo img {
					display: block;
					width: 100%;
					aspect-ratio: 4 / 5;
					object-fit: cover;
					border-radius: 10px;
					border: 1px solid ${OP.rule2};
				}
				.lk-photo figcaption {
					margin-top: 8px;
					font-family: ${OP.font};
					font-size: 11px;
					color: ${OP.dim2};
				}
				.lk-probe {
					margin-top: -96px;
					margin-right: 18%;
					position: relative;
					box-shadow: 0 24px 60px -24px rgba(0, 0, 0, 0.9);
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					background: ${OP.bg};
					overflow: hidden;
				}
				.lk-probe-bar {
					display: flex;
					align-items: center;
					gap: 12px;
					padding: 10px 14px;
					background: ${OP.bg3};
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim};
				}
				.lk-dots {
					display: inline-flex;
					gap: 6px;
				}
				.lk-dots i {
					width: 9px;
					height: 9px;
					border-radius: 50%;
					background: ${OP.recede};
				}
				.lk-probe-body {
					margin: 0;
					min-height: 132px;
					padding: 18px 16px;
					font-family: ${OP.font};
					font-size: 12.5px;
					line-height: 1.8;
					color: ${OP.codeFg};
					white-space: pre-wrap;
					overflow-wrap: anywhere;
				}
				.lk-probe-note {
					margin: 0;
					padding: 10px 16px 14px;
					font-family: ${OP.sans};
					font-size: 12.5px;
					color: ${OP.dim2};
					border-top: 1px dashed ${OP.rule};
				}
				@media (prefers-reduced-motion: reduce) {
					.lk-route {
						transition: none;
					}
					.lk-route:hover,
					.lk-route:focus-visible {
						transform: none;
					}
				}
				@media (max-width: 900px) {
					.lk-layout {
						grid-template-columns: minmax(0, 1fr);
					}
					.lk-side {
						position: static;
					}
					.lk-probe {
						display: none;
					}
					.lk-photo {
						margin: 0;
						max-width: 320px;
					}
					.lk-photo img {
						aspect-ratio: 4 / 3;
					}
				}
				@media (max-width: 640px) {
					.lk-head {
						display: none;
					}
					.lk-route {
						grid-template-columns: minmax(0, 1fr) 24px;
						grid-template-areas:
							'tag arrow'
							'title title'
							'backend backend'
							'meta meta';
						gap: 8px 12px;
						padding: 16px;
					}
					.lk-title {
						font-size: 20px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
