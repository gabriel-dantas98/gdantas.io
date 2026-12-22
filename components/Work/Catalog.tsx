import React, { useState } from 'react';

import { OP } from '~/components/Operator';
import { responsive } from '~/lib/images';
import type { CatalogEntry } from './catalog-data';

// Catálogo estilo Backstage: lista com divisórias à esquerda e a ficha do
// componente selecionado à direita (About, links, imagem do repo, capa da
// talk quando o repo é de talk). No celular a ficha abre embaixo da linha.

export const LANG_COLORS: Record<string, string> = {
	TypeScript: '#3178c6',
	JavaScript: '#e8d44d',
	Python: '#4b8bbe',
	Go: '#00add8',
	HCL: '#844fba',
	HTML: '#e34c26',
	Dockerfile: '#5a7d8c',
	'Jupyter Notebook': '#f37626',
	Shell: '#89e051',
};

export const LIFECYCLE_COLOR = {
	active: OP.ok,
	stable: OP.amber,
	legacy: OP.dim2,
} as const;

export interface CatalogLabels {
	type: (e: CatalogEntry) => string;
	lifecycle: (e: CatalogEntry) => string;
	owner: string;
	push: string;
	inspect: string;
	noLang: string;
	about: string;
	links: string;
	talk: string;
	homepage: string;
	system: string;
}

export function CatalogRow({
	entry,
	selected,
	labels,
	onSelect,
}: {
	entry: CatalogEntry;
	selected: boolean;
	labels: CatalogLabels;
	onSelect: () => void;
}) {
	const lc = LIFECYCLE_COLOR[entry.lifecycle];
	return (
		<button type="button" className={`cr ${selected ? 'is-on' : ''}`} aria-pressed={selected} onClick={onSelect}>
			<span className="cr-life" style={{ background: lc }} aria-hidden="true" />
			<span className="cr-main">
				<span className="cr-name">{entry.name}</span>
				<span className="cr-sub">
					<span style={{ color: OP.amber }}>{labels.type(entry)}</span>
					<span>
						<span
							className="cr-dot"
							style={{ background: entry.language ? LANG_COLORS[entry.language] ?? OP.dim : OP.recede }}
						/>
						{entry.language ?? labels.noLang}
					</span>
					<span>★ {entry.stars}</span>
				</span>
			</span>
			<span className="cr-push">{entry.pushedAt}</span>
			<style jsx>{`
				.cr {
					width: 100%;
					display: grid;
					grid-template-columns: 4px minmax(0, 1fr) auto;
					gap: 16px;
					align-items: center;
					padding: 16px 16px 16px 0;
					background: transparent;
					border: 0;
					border-bottom: 1px solid ${OP.rule};
					text-align: left;
					color: ${OP.fg};
					cursor: pointer;
					transition: background 140ms ease;
				}
				.cr:hover,
				.cr:focus-visible {
					background: ${OP.bg2};
					outline: none;
				}
				.cr:focus-visible {
					box-shadow: inset 0 0 0 2px ${OP.amber};
				}
				.cr.is-on {
					background: ${OP.bg3};
				}
				.cr-life {
					align-self: stretch;
					border-radius: 2px;
					opacity: 0.85;
				}
				.cr-main {
					min-width: 0;
					display: flex;
					flex-direction: column;
					gap: 6px;
				}
				.cr-name {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 17px;
					line-height: 1.25;
					overflow-wrap: anywhere;
					transition: transform 160ms ease;
				}
				.cr.is-on .cr-name {
					color: ${OP.amber};
					transform: translateX(6px);
				}
				.cr-sub {
					display: flex;
					flex-wrap: wrap;
					gap: 4px 14px;
					font-family: ${OP.font};
					font-size: 11.5px;
					color: ${OP.dim};
				}
				.cr-sub > span {
					display: inline-flex;
					align-items: center;
					gap: 6px;
				}
				.cr-dot {
					width: 8px;
					height: 8px;
					border-radius: 50%;
				}
				.cr-push {
					font-family: ${OP.font};
					font-size: 11.5px;
					color: ${OP.dim2};
					white-space: nowrap;
				}
				@media (max-width: 640px) {
					.cr {
						grid-template-columns: 4px minmax(0, 1fr);
					}
					.cr-push {
						display: none;
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.cr-name {
						transition: none;
					}
					.cr.is-on .cr-name {
						transform: none;
					}
				}
			`}</style>
		</button>
	);
}

export function EntitySheet({
	entry,
	labels,
	onOpen,
}: {
	entry: CatalogEntry;
	labels: CatalogLabels;
	onOpen: (target: 'repo' | 'homepage' | 'talk') => void;
}) {
	const lc = LIFECYCLE_COLOR[entry.lifecycle];
	// Imagem social do repo (gerada pelo GitHub a partir do README/descrição).
	const ogImage = `https://opengraph.githubassets.com/1/gabriel-dantas98/${entry.name}`;
	const cover = entry.talk?.thumbnail ?? null;
	// O endpoint de imagem do GitHub às vezes devolve 429; aí cai num cartão
	// desenhado com o nome e a linguagem.
	const [ogFailed, setOgFailed] = useState(false);

	return (
		<article className="es" aria-live="polite">
			<div className="es-bar">
				<span>
					component:default/<span style={{ color: OP.fg }}>{entry.name}</span>
				</span>
				<span className="es-life" style={{ color: lc, borderColor: lc }}>
					{labels.lifecycle(entry)}
				</span>
			</div>

			<div className="es-media">
				{cover && entry.talk ? (
					<a href={`/talks/${entry.talk.slug}`} className="es-og" onClick={() => onOpen('talk')}>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							{...responsive(cover, '(max-width: 760px) 100vw, 480px')}
							alt={`${labels.talk} · ${entry.talk.event}`}
							loading="lazy"
						/>
					</a>
				) : (
					<a
						href={entry.url}
						target="_blank"
						rel="noopener noreferrer"
						className="es-og"
						onClick={() => onOpen('repo')}
						tabIndex={-1}
						aria-hidden="true">
						{ogFailed ? (
							<span className="es-fallback">
								<span className="es-fb-path">gabriel-dantas98 /</span>
								<span className="es-fb-name">{entry.name}</span>
								<span
									className="es-fb-lang"
									style={{ background: entry.language ? LANG_COLORS[entry.language] ?? OP.dim : OP.recede }}
								/>
							</span>
						) : (
							// eslint-disable-next-line @next/next/no-img-element
							<img
								src={ogImage}
								alt=""
								loading="lazy"
								width={1200}
								height={600}
								onError={() => setOgFailed(true)}
							/>
						)}
					</a>
				)}
			</div>

			<div className="es-body">
				<h3 className="es-name">
					{entry.icon && <span aria-hidden="true">{entry.icon} </span>}
					{entry.name}
				</h3>

				<div className="es-section">{labels.about}</div>
				{entry.description && <p className="es-desc">{entry.description}</p>}

				<dl className="es-grid">
					<div>
						<dt>{labels.owner}</dt>
						<dd style={{ color: OP.violetText }}>user:gdantas</dd>
					</div>
					<div>
						<dt>type</dt>
						<dd>{labels.type(entry)}</dd>
					</div>
					<div>
						<dt>language</dt>
						<dd>{entry.language ?? labels.noLang}</dd>
					</div>
					<div>
						<dt>{labels.system}</dt>
						<dd>★ {entry.stars} · ⑂ {entry.forks}</dd>
					</div>
					<div>
						<dt>{labels.push}</dt>
						<dd>{entry.pushedAt}</dd>
					</div>
				</dl>

				{entry.topics.length > 0 && (
					<ul className="es-tags">
						{entry.topics.map((x) => (
							<li key={x}>{x}</li>
						))}
					</ul>
				)}

				<div className="es-section">{labels.links}</div>
				<div className="es-links">
					<a href={entry.url} target="_blank" rel="noopener noreferrer" onClick={() => onOpen('repo')}>
						{labels.inspect} ↗
					</a>
					{entry.homepage && (
						<a href={entry.homepage} target="_blank" rel="noopener noreferrer" onClick={() => onOpen('homepage')}>
							{labels.homepage} ↗
						</a>
					)}
				</div>
			</div>

			<style jsx>{`
				.es {
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					background: ${OP.bg2};
					overflow: hidden;
				}
				.es-bar {
					display: flex;
					justify-content: space-between;
					align-items: center;
					gap: 12px;
					padding: 10px 14px;
					background: ${OP.bg3};
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 11.5px;
					color: ${OP.dim2};
					overflow-wrap: anywhere;
				}
				.es-life {
					flex: none;
					border: 1px solid;
					padding: 2px 7px;
					font-size: 10px;
					letter-spacing: 0.1em;
					text-transform: uppercase;
				}
				.es-media {
					position: relative;
					background: ${OP.bg};
				}
				.es-og {
					display: block;
				}
				.es-og img {
					display: block;
					width: 100%;
					height: auto;
					aspect-ratio: 2 / 1;
					object-fit: cover;
					filter: saturate(0.85);
				}
				.es-fallback {
					position: relative;
					display: flex;
					flex-direction: column;
					justify-content: center;
					gap: 6px;
					aspect-ratio: 2 / 1;
					padding: 0 8%;
					background-image: radial-gradient(${OP.dotGrid} 1px, transparent 1px);
					background-size: 14px 14px;
					font-family: ${OP.font};
					overflow: hidden;
				}
				.es-fb-path {
					font-size: 13px;
					color: ${OP.dim2};
				}
				.es-fb-name {
					font-stretch: 75%;
					font-size: clamp(22px, 3vw, 40px);
					line-height: 1.05;
					color: ${OP.fg};
					overflow-wrap: anywhere;
				}
				.es-fb-lang {
					position: absolute;
					left: 0;
					right: 0;
					bottom: 0;
					height: 6px;
				}
					font-size: 10.5px;
					color: ${OP.amber};
					white-space: nowrap;
					overflow: hidden;
					text-overflow: ellipsis;
				}
				.es-body {
					padding: 22px 22px 24px;
				}
				.es-name {
					margin: 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 500;
					font-size: 26px;
					line-height: 1.15;
					color: ${OP.fg};
					overflow-wrap: anywhere;
				}
				.es-section {
					margin-top: 22px;
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				.es-desc {
					margin: 8px 0 0;
					font-family: ${OP.sans};
					font-size: 15.5px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				.es-grid {
					margin: 18px 0 0;
					display: grid;
					grid-template-columns: repeat(3, minmax(0, 1fr));
					gap: 14px 18px;
				}
				.es-grid dt {
					font-family: ${OP.font};
					font-size: 10.5px;
					letter-spacing: 0.12em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				.es-grid dd {
					margin: 4px 0 0;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.codeFg};
					overflow-wrap: anywhere;
				}
				.es-tags {
					list-style: none;
					margin: 16px 0 0;
					padding: 0;
					display: flex;
					flex-wrap: wrap;
					gap: 6px;
				}
				.es-tags li {
					font-family: ${OP.font};
					font-size: 11px;
					color: ${OP.dim};
					border: 1px solid ${OP.rule2};
					padding: 2px 8px;
					border-radius: 999px;
				}
				.es-links {
					margin-top: 10px;
					display: flex;
					flex-wrap: wrap;
					gap: 10px;
				}
				.es-links a {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.bg};
					background: ${OP.amber};
					padding: 10px 16px;
					border-radius: 999px;
					text-decoration: none;
				}
				.es-links a + a {
					color: ${OP.amber};
					background: transparent;
					border: 1px solid ${OP.amberLine};
				}
				@media (max-width: 640px) {
					.es-grid {
						grid-template-columns: repeat(2, minmax(0, 1fr));
					}
					.es-body {
						padding: 18px 16px 20px;
					}
				}
			`}</style>
		</article>
	);
}
