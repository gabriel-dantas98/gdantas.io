import React from 'react';
import posthog from 'posthog-js';

import { OP, useReveal } from '~/components/Operator';
import { useI18n, withLocale } from '~/lib/i18n';
import { Citation } from './Citation';

// "O que sai da oficina": o que o Gabriel constrói fora do crachá, tirado dos
// repos dele. Quatro builds em destaque (bento assimétrico) e uma lista curta
// do resto da bancada. Repo privado aparece sem link. Todo clique vira
// `community_item_clicked { item, kind }`.

type Kind = 'repo' | 'site' | 'deck' | 'shortener' | 'sidequest';

type Build = {
	id: string;
	/** Nome literal (repo/produto), não traduz. */
	name: string;
	url?: string;
	kind: Kind;
	stack: string[];
	/** Comando que "gera" o build, só decoração de terminal. */
	cmd: string;
};

const GH = 'https://github.com/gabriel-dantas98/';

const FEATURED: Build[] = [
	{
		id: 'tapioca',
		name: 'tapioca',
		url: `${GH}tapioca`,
		kind: 'repo',
		stack: ['Claude Code', 'Cursor', 'skills', 'agents'],
		cmd: '/plugin install tapioca',
	},
	{
		id: 'platformstack',
		name: 'PlatformStack',
		kind: 'repo',
		stack: ['Backstage', 'MCP', 'Tech Radar', 'Postgres'],
		cmd: 'yarn backstage-cli repo start',
	},
	{
		id: 'eks',
		name: 'eks-demo',
		url: `${GH}sre-day-2026-cluster-agentico-kagent`,
		kind: 'repo',
		stack: ['Terraform', 'EKS', 'Helm', 'OpenTelemetry', 'Langfuse'],
		cmd: 'terraform plan -out cluster.plan',
	},
	{
		id: 'dantas3d',
		name: '3dantas.com.br',
		url: 'https://www.3dantas.com.br',
		kind: 'site',
		stack: ['OpenSCAD', 'Three.js', '3MF', 'Web Worker'],
		cmd: 'openscad -o formatura.3mf',
	},
];

const BENCH: Build[] = [
	{
		id: 'kubeaquarium',
		name: 'kubeaquarium',
		url: `${GH}kubeaquarium`,
		kind: 'repo',
		stack: [],
		cmd: '',
	},
	{ id: 'purgeless', name: 'purgeless', url: `${GH}purgeless`, kind: 'repo', stack: [], cmd: '' },
	{
		id: 'robocode',
		name: 'robocode-arena',
		url: `${GH}robocode-arena`,
		kind: 'repo',
		stack: [],
		cmd: '',
	},
	{
		id: 'career',
		name: 'career-dev-toolkit',
		url: `${GH}career-dev-toolkit`,
		kind: 'repo',
		stack: [],
		cmd: '',
	},
	{
		id: 'ansible',
		name: 'ansible-workbench',
		url: `${GH}ansible-workbench`,
		kind: 'repo',
		stack: [],
		cmd: '',
	},
	{
		id: 'deck',
		name: 'deck-as-code',
		url: '/talks/sre-day-2026/deck/',
		kind: 'deck',
		stack: [],
		cmd: '',
	},
	{ id: 'go', name: '/go', url: '/go', kind: 'shortener', stack: [], cmd: '' },
	{
		id: 'deployou',
		name: 'DeployOu',
		url: 'https://www.reserva.ink/deployou',
		kind: 'sidequest',
		stack: [],
		cmd: '',
	},
];

function track(item: string, kind: Kind) {
	posthog.capture('community_item_clicked', { item, kind });
}

function linkProps(url: string) {
	return /^https?:\/\//.test(url) ? { target: '_blank', rel: 'noopener noreferrer' } : {};
}

export function WorkshopSection() {
	const { t, locale } = useI18n();
	const k = (key: string) => t(`homeV2.workshop.${key}`);
	const headRef = useReveal({ y: 18, scroll: true });
	const gridRef = useReveal({ stagger: 0.08, y: 22, scroll: true });
	const benchRef = useReveal({ stagger: 0.04, y: 12, scroll: true });

	return (
		<section id="oficina" className="wk">
			<div className="wk-wrap">
				<div ref={headRef} className="wk-head">
					<div className="wk-eyebrow">{k('eyebrow')}</div>
					<h2 className="wk-title">
						{k('titlePre')} <span style={{ color: OP.amber }}>{k('titleEm')}</span>
					</h2>
					<p className="wk-lead">{k('lead')}</p>
					<Citation id="platform" style={{ marginTop: 28 }} />
				</div>

				<div ref={gridRef} className="wk-grid">
					{FEATURED.map((b, i) => {
						const body = (
							<>
								<div className="wk-bar">
									<span className="wk-ok">●</span> build #
									{String(i + 1).padStart(2, '0')}
									<span className="wk-vis">
										{b.url
											? k(b.kind === 'site' ? 'status.live' : 'status.public')
											: k('status.private')}
									</span>
								</div>
								<div className="wk-cmd">
									<span style={{ color: OP.dim2 }}>$ </span>
									{b.cmd}
								</div>
								<h3 className="wk-name">{k(`builds.${b.id}.title`)}</h3>
								<p className="wk-line">{k(`builds.${b.id}.line`)}</p>
								<div className="wk-chips">
									{b.stack.map((s) => (
										<span key={s}>{s}</span>
									))}
								</div>
								<div className="wk-foot">
									<span>{b.name}</span>
									{b.url ? (
										<span className="wk-go">{k('open')} ↗</span>
									) : (
										<span>{k('noLink')}</span>
									)}
								</div>
							</>
						);
						return b.url ? (
							<a
								key={b.id}
								href={b.url}
								className={`wk-card wk-card--${i}`}
								onClick={() => track(b.id, b.kind)}
								{...linkProps(b.url)}
							>
								{body}
							</a>
						) : (
							<article key={b.id} className={`wk-card wk-card--${i}`}>
								{body}
							</article>
						);
					})}
				</div>

				<div className="wk-bench-h">{k('bench')}</div>
				<div ref={benchRef}>
					<ul className="wk-bench">
						{BENCH.map((b) => {
							const href =
								b.url && b.url.startsWith('/go')
									? withLocale(b.url, locale)
									: (b.url as string);
							return (
								<li key={b.id}>
									<a
										href={href}
										onClick={() => track(b.id, b.kind)}
										{...linkProps(href)}
									>
										<span className="wk-b-name">{b.name}</span>
										<span className="wk-b-line">
											{k(`builds.${b.id}.line`)}
										</span>
										<span className="wk-b-arrow" aria-hidden>
											↗
										</span>
									</a>
								</li>
							);
						})}
					</ul>
				</div>
			</div>

			<style jsx>{`
				.wk {
					padding: 144px 0;
					background: ${OP.bg};
					position: relative;
				}
				.wk-wrap {
					max-width: 1200px;
					margin: 0 auto;
					padding: 0 28px;
				}
				.wk-eyebrow {
					font-family: ${OP.font};
					font-size: 13px;
					letter-spacing: 0.14em;
					color: ${OP.dim2};
				}
				.wk-title {
					margin: 18px 0 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 600;
					font-size: ${OP.h2};
					line-height: 1.05;
					letter-spacing: -0.02em;
					color: ${OP.fg};
				}
				.wk-lead {
					margin: 18px 0 0;
					max-width: 60ch;
					font-family: ${OP.sans};
					font-size: 17px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				.wk-grid {
					margin-top: 56px;
					display: grid;
					grid-template-columns: repeat(6, minmax(0, 1fr));
					gap: 16px;
				}
				.wk-card {
					display: flex;
					flex-direction: column;
					padding: 20px 22px;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					background: ${OP.bg2};
					color: ${OP.fg};
					text-decoration: none;
					transition: border-color 0.2s, transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
				}
				a.wk-card:hover,
				a.wk-card:focus-visible {
					border-color: ${OP.amberLine};
					transform: translateY(-2px);
				}
				a.wk-card:active {
					transform: translateY(0);
				}
				/* bento: 4+2 em cima, 2+4 embaixo */
				.wk-card--0 {
					grid-column: span 4;
				}
				.wk-card--1 {
					grid-column: span 2;
				}
				.wk-card--2 {
					grid-column: span 2;
				}
				.wk-card--3 {
					grid-column: span 4;
				}
				.wk-bar {
					display: flex;
					gap: 8px;
					align-items: center;
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.08em;
					color: ${OP.dim2};
				}
				.wk-ok {
					color: ${OP.ok};
				}
				.wk-vis {
					margin-left: auto;
					padding: 2px 8px;
					border: 1px solid ${OP.rule2};
					border-radius: 99px;
				}
				.wk-cmd {
					margin-top: 16px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
					overflow-wrap: anywhere;
				}
				.wk-name {
					margin: 14px 0 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 600;
					font-size: 22px;
					line-height: 1.2;
					color: ${OP.fg};
				}
				.wk-line {
					margin: 10px 0 0;
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.6;
					color: ${OP.dim};
					max-width: 58ch;
				}
				.wk-chips {
					display: flex;
					flex-wrap: wrap;
					gap: 6px;
					margin-top: 16px;
				}
				.wk-chips span {
					font-family: ${OP.font};
					font-size: 11px;
					padding: 3px 8px;
					border: 1px solid ${OP.rule2};
					border-radius: 4px;
					color: ${OP.dim};
				}
				.wk-foot {
					margin-top: auto;
					padding-top: 18px;
					display: flex;
					justify-content: space-between;
					gap: 12px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim2};
				}
				.wk-go {
					color: ${OP.amber};
				}
				.wk-bench-h {
					margin-top: 64px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim2};
				}
				.wk-bench {
					list-style: none;
					margin: 12px 0 0;
					padding: 0;
					border-top: 1px solid ${OP.rule};
				}
				.wk-bench a {
					display: grid;
					grid-template-columns: minmax(160px, 220px) minmax(0, 1fr) auto;
					gap: 24px;
					align-items: baseline;
					padding: 14px 0;
					border-bottom: 1px solid ${OP.rule};
					text-decoration: none;
					transition: background 0.2s;
				}
				.wk-bench a:hover,
				.wk-bench a:focus-visible {
					background: ${OP.amberWash};
				}
				.wk-b-name {
					font-family: ${OP.font};
					font-size: 14px;
					color: ${OP.fg};
				}
				.wk-b-line {
					font-family: ${OP.sans};
					font-size: 15px;
					color: ${OP.dim};
				}
				.wk-b-arrow {
					font-family: ${OP.font};
					color: ${OP.amber};
				}
				@media (max-width: 860px) {
					.wk {
						padding: 72px 0;
					}
					/* No celular os builds viram um trilho: quatro cards empilhados
					   dominavam a página. */
					.wk-grid {
						margin: 36px -28px 0;
						padding: 0 28px;
						display: flex;
						overflow-x: auto;
						scroll-snap-type: x mandatory;
						scroll-padding: 0 28px;
						scrollbar-width: none;
					}
					.wk-card {
						flex: 0 0 84%;
						scroll-snap-align: start;
					}
					.wk-card--0,
					.wk-card--1,
					.wk-card--2,
					.wk-card--3 {
						grid-column: auto;
					}
					.wk-bench a {
						grid-template-columns: minmax(0, 1fr) auto;
						gap: 4px 12px;
					}
					.wk-b-line {
						grid-column: 1 / -1;
						grid-row: 2;
					}
				}
			`}</style>
		</section>
	);
}
