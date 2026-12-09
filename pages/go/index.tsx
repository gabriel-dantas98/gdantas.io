import React, { useState } from 'react';
import type { GetStaticProps } from 'next';
import posthog from 'posthog-js';

import { OP, OperatorPage, useReveal } from '~/components/Operator';
import { PageHero } from '~/components/Work';
import { useT } from '~/lib/i18n';
import { loadShortcuts, type Shortcut } from '~/lib/shortcuts';

// Índice do encurtador: um "resolver" à esquerda (digita o slug e vê a
// resposta do redirect) e a tabela do YAML à direita. O redirect em si mora
// em pages/go/[slug].tsx e não muda.

interface GoIndexProps {
	shortcuts: Shortcut[];
}

export const getStaticProps: GetStaticProps<GoIndexProps> = async () => {
	const shortcuts = loadShortcuts().map((s) => {
		const item: Shortcut = { slug: s.slug, url: s.url };
		if (s.label) item.label = s.label;
		return item;
	});
	return { props: { shortcuts } };
};

const isExternal = (u: string) => /^https?:\/\//.test(u);

export default function GoIndexPage({ shortcuts }: GoIndexProps) {
	const t = useT();
	const k = (key: string) => t(`workV2.go.${key}`);
	const [query, setQuery] = useState(shortcuts[0]?.slug ?? '');
	const [copied, setCopied] = useState<string | null>(null);
	const listRef = useReveal({ stagger: 0.04, y: 12, scroll: true });

	const slug = query.trim().toLowerCase();
	const hit = shortcuts.find((s) => s.slug === slug);

	const copy = async (s: Shortcut) => {
		try {
			await navigator.clipboard.writeText(`https://gdantas.com.br/go/${s.slug}`);
			setCopied(s.slug);
			window.setTimeout(() => setCopied((c) => (c === s.slug ? null : c)), 1400);
		} catch {
			// clipboard bloqueado: sem feedback, o link continua visível.
		}
		posthog.capture('shortcut_copied', { slug: s.slug });
	};

	return (
		<OperatorPage title="gdantas ─ /go" description={k('lead')} noIndex active="/go">
			<PageHero eyebrow={k('eyebrow')} titlePre={k('titlePre')} titleEm={k('titleEm')} lead={k('lead')} />

			<div className="go-layout">
				<aside className="go-side">
					<div className="go-term">
						<div className="go-term-bar">$ curl -sI gdantas.com.br/go/…</div>
						<label className="go-input">
							<span style={{ color: OP.dim2 }}>/go/</span>
							<input
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								onBlur={() => slug && posthog.capture('shortcut_resolved', { slug, found: !!hit })}
								placeholder={k('probePlaceholder')}
								aria-label={k('probe')}
								spellCheck={false}
								autoCapitalize="off"
							/>
						</label>
						<pre className="go-resp" aria-live="polite">
							{!slug ? (
								<span style={{ color: OP.dim2 }}>{k('probeHint')}</span>
							) : hit ? (
								<>
									<span style={{ color: OP.ok }}>HTTP/2 200</span>
									{'\n'}
									<span style={{ color: OP.dim2 }}>meta refresh: </span>0; url=
									<span style={{ color: OP.amber }}>{hit.url}</span>
									{'\n'}
									<span style={{ color: OP.dim2 }}># {hit.label ?? hit.slug}</span>
								</>
							) : (
								<>
									<span style={{ color: OP.pagerText }}>HTTP/2 404</span>
									{'\n'}
									<span style={{ color: OP.dim2 }}># {k('notFound')}</span>
								</>
							)}
						</pre>
					</div>
					<div className="go-how">
						<div className="go-how-h">{k('howTitle')}</div>
						<pre>{`- slug: ${slug && !hit && /^[a-z0-9][a-z0-9-]{0,32}$/.test(slug) ? slug : 'meu-atalho'}\n  url: https://…\n  label: opcional`}</pre>
						<p>{k('howBody')}</p>
					</div>
				</aside>

				<ul ref={listRef as unknown as React.Ref<HTMLUListElement>} className="go-list">
					{shortcuts.map((s) => (
						<li key={s.slug} className={s.slug === slug ? 'is-on' : ''}>
							<a
								href={`/go/${s.slug}`}
								className="go-row"
								onMouseEnter={() => setQuery(s.slug)}
								onFocus={() => setQuery(s.slug)}
								onClick={() => posthog.capture('shortcut_clicked', { slug: s.slug })}>
								<span className="go-slug">/go/{s.slug}</span>
								<span className="go-label">{s.label ?? s.url}</span>
								<span className="go-url">{s.url}</span>
							</a>
							<span className="go-kind" style={{ color: isExternal(s.url) ? OP.dim : OP.ok }}>
								{isExternal(s.url) ? k('external') : k('internal')}
							</span>
							<button type="button" className="go-copy" onClick={() => copy(s)}>
								{copied === s.slug ? `✓ ${k('copied')}` : k('copy')}
							</button>
						</li>
					))}
					<li className="go-count">
						<span style={{ color: OP.amber }}>{shortcuts.length}</span> {k('count')} · data/shortcuts.yaml
					</li>
				</ul>
			</div>

			<style jsx>{`
				.go-layout {
					display: grid;
					grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr);
					gap: 40px;
					align-items: start;
				}
				.go-side {
					position: sticky;
					top: 88px;
					display: grid;
					gap: 16px;
				}
				.go-term {
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					background: ${OP.bg};
					overflow: hidden;
				}
				.go-term-bar {
					padding: 10px 14px;
					background: ${OP.bg3};
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim};
				}
				.go-input {
					display: flex;
					align-items: center;
					gap: 2px;
					margin: 14px;
					padding: 10px 12px;
					border: 1px solid ${OP.amberLine};
					font-family: ${OP.font};
					font-size: 16px;
				}
				.go-input input {
					flex: 1;
					min-width: 0;
					background: transparent;
					border: 0;
					outline: none;
					color: ${OP.amber};
					font: inherit;
				}
				.go-resp {
					margin: 0;
					min-height: 92px;
					padding: 0 14px 16px;
					font-family: ${OP.font};
					font-size: 12.5px;
					line-height: 1.8;
					color: ${OP.codeFg};
					white-space: pre-wrap;
					overflow-wrap: anywhere;
				}
				.go-how {
					padding: 18px;
					border-left: 2px solid ${OP.amber};
					background: ${OP.amberWash};
				}
				.go-how-h {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.amber};
				}
				.go-how pre {
					margin: 10px 0 0;
					font-family: ${OP.font};
					font-size: 12px;
					line-height: 1.6;
					color: ${OP.codeFg};
					white-space: pre-wrap;
				}
				.go-how p {
					margin: 10px 0 0;
					font-family: ${OP.sans};
					font-size: 14px;
					line-height: 1.55;
					color: ${OP.dim};
				}
				.go-list {
					list-style: none;
					margin: 0;
					padding: 0;
					border-top: 1px solid ${OP.rule2};
				}
				.go-list li {
					display: grid;
					grid-template-columns: minmax(0, 1fr) auto auto;
					gap: 14px;
					align-items: center;
					padding: 0 12px 0 0;
					border-bottom: 1px solid ${OP.rule};
					transition: background 140ms ease;
				}
				.go-list li.is-on {
					background: ${OP.bg2};
				}
				.go-row {
					display: grid;
					grid-template-columns: 170px minmax(0, 1fr);
					gap: 4px 16px;
					padding: 16px 12px;
					text-decoration: none;
					min-width: 0;
				}
				.go-slug {
					grid-row: span 2;
					font-family: ${OP.font};
					font-size: 15px;
					color: ${OP.amber};
				}
				.go-label {
					font-family: ${OP.sans};
					font-size: 15px;
					color: ${OP.fg};
					overflow-wrap: anywhere;
				}
				.go-url {
					font-family: ${OP.font};
					font-size: 11.5px;
					color: ${OP.dim2};
					overflow-wrap: anywhere;
				}
				.go-kind {
					font-family: ${OP.font};
					font-size: 11px;
				}
				.go-copy {
					min-height: 32px;
					padding: 4px 12px;
					font-family: ${OP.font};
					font-size: 11.5px;
					color: ${OP.dim};
					background: transparent;
					border: 1px solid ${OP.rule2};
					border-radius: 999px;
					cursor: pointer;
				}
				.go-copy:hover,
				.go-copy:focus-visible {
					color: ${OP.amber};
					border-color: ${OP.amberLine};
				}
				.go-list li.go-count {
					display: block;
					padding: 16px 12px;
					border-bottom: 0;
					font-family: ${OP.font};
					font-size: 12.5px;
					color: ${OP.dim};
				}
				@media (max-width: 860px) {
					.go-layout {
						grid-template-columns: minmax(0, 1fr);
					}
					.go-side {
						position: static;
					}
				}
				@media (max-width: 560px) {
					.go-list li {
						grid-template-columns: minmax(0, 1fr) auto;
					}
					.go-kind {
						display: none;
					}
					.go-row {
						grid-template-columns: minmax(0, 1fr);
					}
					.go-slug {
						grid-row: auto;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
