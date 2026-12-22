import React, { useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, OperatorPage, useReveal } from '~/components/Operator';
import { PageHero } from '~/components/Work';
import { I18nProvider, useT } from '~/lib/i18n';
import { responsive } from '~/lib/images';

// /sidequests: projetos paralelos com personalidade. DeployOu ganha uma
// "prova de estampa" (camiseta em SVG que troca o trocadilho no clique);
// Novarum mostra as ferramentas que já estão no ar e o build log do resto.

const PRINT_COUNT = 6;
const NOVARUM_LOG = 4;
const NOVARUM_DONE = 3; // quantos passos do build log já estão feitos

// Ferramentas do Novarum no ar, com print tirado do próprio site.
const NOVARUM_APPS = [
	{ key: 'coroinhas', href: 'https://novarum-coroinhas.gdantas.com.br/' },
	{ key: 'pascom', href: 'https://novarum-pascom.gdantas.com.br/' },
] as const;

const DEPLOYOU_LINKS = [
	{ key: 'store', href: 'https://www.reserva.ink/deployou' },
	{ key: 'instagram', href: 'https://www.instagram.com/deployou' },
];

function track(quest: string, target: string) {
	posthog.capture('sidequest_link_clicked', { quest, target });
}

export function SidequestsPage({ locale = 'pt' }: { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<SidequestsPageInner />
		</I18nProvider>
	);
}

function SidequestsPageInner() {
	const t = useT();
	const k = (key: string) => t(`workV2.sidequests.${key}`);
	const gridRef = useReveal({ stagger: 0.1, y: 22, scroll: true });

	return (
		<OperatorPage
			title={t('seo.sidequests.title')}
			description={t('seo.sidequests.description')}
			active="/sidequests">
			<PageHero
				eyebrow={k('eyebrow')}
				titlePre={k('titlePre')}
				titleEm={k('titleEm')}
				lead={k('lead')}
				aside={
					<figure className="sq-photo">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							{...responsive('/photos/events/trilha-geleira.jpg', '(max-width: 760px) 100vw, 480px')}
							alt=""
							loading="eager"
						/>
						<figcaption>{k('photoCaption')}</figcaption>
					</figure>
				}
			/>

			<div ref={gridRef} className="sq-grid">
				<DeployOuQuest />
				<NovarumQuest />
			</div>

			<aside className="sq-idea">
				<div>
					<h2>{k('ideaTitle')}</h2>
					<p>{k('ideaBody')}</p>
				</div>
				<Link href="/go/cal" prefetch={false} onClick={() => track('pitch', 'cal')}>
					{k('ideaCta')} →
				</Link>
			</aside>

			<style jsx>{`
				.sq-photo {
					margin: 0;
					position: relative;
					transform: rotate(-1.5deg);
				}
				.sq-photo img {
					display: block;
					width: 100%;
					aspect-ratio: 4 / 3;
					object-fit: cover;
					border-radius: 10px;
					border: 1px solid ${OP.rule2};
					box-shadow: 0 30px 80px -30px rgba(0, 0, 0, 0.7), 0 0 0 6px ${OP.bg2};
				}
				.sq-photo figcaption {
					position: absolute;
					left: 16px;
					bottom: 16px;
					padding: 6px 10px;
					background: ${OP.headerGlass};
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.06em;
					color: ${OP.fg};
				}
				@media (max-width: 760px) {
					.sq-photo {
						transform: none;
					}
				}
				.sq-grid {
					display: grid;
					grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
					gap: 16px;
					align-items: stretch;
				}
				.sq-idea {
					margin-top: 56px;
					display: flex;
					flex-wrap: wrap;
					justify-content: space-between;
					align-items: center;
					gap: 20px;
					padding: 28px;
					border: 1px dashed ${OP.amberLine};
					border-radius: 6px;
					background: ${OP.amberWash};
				}
				.sq-idea h2 {
					margin: 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 500;
					font-size: 26px;
					color: ${OP.fg};
				}
				.sq-idea p {
					margin: 8px 0 0;
					font-family: ${OP.sans};
					font-size: 16px;
					color: ${OP.dim};
				}
				.sq-idea :global(a) {
					font-family: ${OP.font};
					font-size: 14px;
					color: ${OP.bg};
					background: ${OP.amber};
					padding: 12px 18px;
					border-radius: 999px;
					text-decoration: none;
				}
				.sq-idea :global(a:hover),
				.sq-idea :global(a:focus-visible) {
					background: ${OP.amberHi};
				}
				@media (max-width: 900px) {
					.sq-grid {
						grid-template-columns: minmax(0, 1fr);
					}
				}
				@media (max-width: 640px) {
					.sq-idea {
						padding: 20px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}

function QuestShell({
	tag,
	color,
	status,
	statusColor,
	children,
}: {
	tag: string;
	color: string;
	status: string;
	statusColor: string;
	children: React.ReactNode;
}) {
	return (
		<article className="qs">
			<div className="qs-label">
				<span className="qs-grip" aria-hidden="true" />
				<span style={{ color }}>{tag}</span>
				<span className="qs-status" style={{ color: statusColor, borderColor: statusColor }}>
					● {status}
				</span>
			</div>
			<div className="qs-body">{children}</div>
			<span className="qs-pins" aria-hidden="true" />
			<style jsx>{`
				.qs {
					display: flex;
					flex-direction: column;
					min-width: 0;
					background: ${OP.bg2};
					border: 1px solid ${OP.rule2};
					border-radius: 6px 6px 2px 2px;
				}
				.qs-label {
					display: flex;
					align-items: center;
					gap: 12px;
					margin: 10px 10px 0;
					padding: 8px 12px;
					background: ${OP.bg3};
					border: 1px solid ${OP.rule};
					border-radius: 3px;
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
				}
				.qs-grip {
					width: 22px;
					height: 10px;
					background: repeating-linear-gradient(90deg, ${OP.rule2} 0 2px, transparent 2px 5px);
				}
				.qs-status {
					margin-left: auto;
					border: 1px solid;
					padding: 2px 7px;
					font-size: 10px;
				}
				.qs-body {
					flex: 1;
					display: flex;
					flex-direction: column;
					padding: 24px 24px 22px;
					min-width: 0;
				}
				.qs-pins {
					display: block;
					height: 6px;
					margin: 0 18% -1px;
					background: repeating-linear-gradient(90deg, ${OP.amberLine} 0 6px, transparent 6px 10px);
					opacity: 0.55;
				}
				@media (max-width: 640px) {
					.qs-body {
						padding: 18px 16px;
					}
				}
			`}</style>
		</article>
	);
}

function QuestHead({ name, type, tagline }: { name: string; type: string; tagline: string }) {
	return (
		<div>
			<h2
				style={{
					margin: 0,
					fontFamily: OP.font,
					fontStretch: '87.5%',
					fontWeight: 500,
					fontSize: 'clamp(30px, 4vw, 42px)',
					lineHeight: 1.05,
					letterSpacing: '-0.02em',
					color: OP.fg,
				}}>
				{name}
			</h2>
			<div style={{ marginTop: 8, fontFamily: OP.font, fontSize: 12, color: OP.dim2, letterSpacing: '.04em' }}>
				$ {type}
			</div>
			<p style={{ margin: '16px 0 0', fontFamily: OP.sans, fontSize: 17, color: OP.amber }}>{tagline}</p>
		</div>
	);
}

function DeployOuQuest() {
	const t = useT();
	const k = (key: string) => t(`workV2.sidequests.deployou.${key}`);
	const [print, setPrint] = useState(0);

	const next = () => {
		const n = (print + 1) % PRINT_COUNT;
		setPrint(n);
		posthog.capture('sidequest_print_cycled', { quest: 'deployou', print_index: n });
	};

	return (
		<QuestShell tag={k('tag')} color={OP.pagerText} status={t('workV2.common.live')} statusColor={OP.ok}>
			<div className="dq">
				<div className="dq-copy">
					<QuestHead name={k('name')} type={k('type')} tagline={k('tagline')} />
					<p className="dq-body">{k('body')}</p>
					<div className="dq-links">
						{DEPLOYOU_LINKS.map((l) => (
							<a
								key={l.key}
								href={l.href}
								target="_blank"
								rel="noopener noreferrer"
								onClick={() => track('deployou', l.key)}>
								./{k(l.key)} ↗
							</a>
						))}
					</div>
				</div>

				<figure className="dq-press">
					<figcaption>{k('pressLabel')}</figcaption>
					<button type="button" className="dq-shirt" onClick={next} aria-label={k('pressCta')}>
						<svg viewBox="0 0 240 230" role="img" aria-hidden="true">
							<path
								d="M80 18 L52 26 L14 54 L36 92 L58 80 L58 214 L182 214 L182 80 L204 92 L226 54 L188 26 L160 18 C152 34 136 42 120 42 C104 42 88 34 80 18 Z"
								fill={OP.bg3}
								stroke={OP.rule2}
								strokeWidth="2"
								strokeLinejoin="round"
							/>
							<path d="M80 18 C88 34 104 42 120 42 C136 42 152 34 160 18" fill="none" stroke={OP.dim2} strokeWidth="2" />
							<rect x="76" y="84" width="88" height="88" fill="none" stroke={OP.amberLine} strokeDasharray="4 4" />
						</svg>
						<span key={print} className="dq-print">
							{t(`workV2.sidequests.deployou.prints[${print}]`)}
						</span>
					</button>
					<div className="dq-ctrl">
						<span>
							{String(print + 1).padStart(2, '0')}/{String(PRINT_COUNT).padStart(2, '0')}
						</span>
						<button type="button" onClick={next}>
							{k('pressCta')} →
						</button>
					</div>
					<p className="dq-note">{k('pressNote')}</p>
				</figure>
			</div>
			<style jsx>{`
				.dq {
					display: grid;
					grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
					gap: 28px;
				}
				.dq-copy {
					display: flex;
					flex-direction: column;
					min-width: 0;
				}
				.dq-body {
					margin: 14px 0 0;
					font-family: ${OP.sans};
					font-size: 15.5px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				.dq-links {
					margin-top: auto;
					padding-top: 20px;
					display: flex;
					flex-wrap: wrap;
					gap: 18px;
				}
				.dq-links a {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
					text-decoration: none;
					padding: 6px 0;
				}
				.dq-links a:hover,
				.dq-links a:focus-visible {
					text-decoration: underline;
				}
				.dq-press {
					margin: 0;
					min-width: 0;
					padding: 14px;
					background: ${OP.bg};
					border: 1px solid ${OP.rule};
					background-image: radial-gradient(${OP.dotGrid} 1px, transparent 1px);
					background-size: 12px 12px;
				}
				.dq-press figcaption {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				.dq-shirt {
					position: relative;
					display: block;
					width: 100%;
					max-width: 280px;
					margin: 10px auto 0;
					padding: 0;
					background: none;
					border: 0;
					cursor: pointer;
				}
				.dq-shirt svg {
					display: block;
					width: 100%;
					height: auto;
				}
				.dq-shirt:focus-visible {
					outline: 2px solid ${OP.amber};
					outline-offset: 4px;
				}
				.dq-print {
					position: absolute;
					left: 33%;
					right: 33%;
					top: 38%;
					height: 37%;
					display: flex;
					align-items: center;
					justify-content: center;
					text-align: center;
					font-family: ${OP.font};
					font-stretch: 75%;
					font-weight: 600;
					font-size: clamp(10px, 1.1vw, 13px);
					line-height: 1.2;
					color: ${OP.amber};
					overflow-wrap: anywhere;
					animation: dq-in 320ms ease-out;
				}
				@keyframes dq-in {
					from {
						opacity: 0;
						transform: scale(0.85);
					}
					to {
						opacity: 1;
						transform: scale(1);
					}
				}
				.dq-ctrl {
					display: flex;
					justify-content: space-between;
					align-items: center;
					margin-top: 10px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim2};
				}
				.dq-ctrl button {
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.amber};
					background: none;
					border: 1px solid ${OP.amberLine};
					border-radius: 999px;
					padding: 7px 12px;
					cursor: pointer;
				}
				.dq-ctrl button:hover,
				.dq-ctrl button:focus-visible {
					background: ${OP.amberWash};
				}
				.dq-note {
					margin: 10px 0 0;
					font-family: ${OP.sans};
					font-size: 12.5px;
					line-height: 1.5;
					color: ${OP.dim2};
				}
				@media (prefers-reduced-motion: reduce) {
					.dq-print {
						animation: none;
					}
				}
				@media (max-width: 1100px) {
					.dq {
						grid-template-columns: minmax(0, 1fr);
					}
					.dq-print {
						font-size: 13px;
					}
				}
			`}</style>
		</QuestShell>
	);
}

function NovarumQuest() {
	const t = useT();
	const k = (key: string) => t(`workV2.sidequests.novarum.${key}`);
	const steps = Array.from({ length: NOVARUM_LOG }, (_, i) => t(`workV2.sidequests.novarum.log[${i}]`));

	return (
		<QuestShell tag={k('tag')} color={OP.violetText} status={t('workV2.common.wip')} statusColor={OP.amber}>
			<QuestHead name={k('name')} type={k('type')} tagline={k('tagline')} />
			<p
				style={{
					margin: '14px 0 0',
					fontFamily: OP.sans,
					fontSize: 15.5,
					lineHeight: 1.6,
					color: OP.dim,
				}}>
				{k('body')}
			</p>
			<div className="nv-apps">
				{NOVARUM_APPS.map((a) => (
					<a
						key={a.key}
						href={a.href}
						target="_blank"
						rel="noopener noreferrer"
						className="nv-app"
						onClick={() => track('novarum', a.key)}>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src={`/projects/novarum/${a.key}.jpg`} alt={k(`apps.${a.key}.alt`)} loading="lazy" />
						<span className="nv-app-name">
							{k(`apps.${a.key}.name`)} <span aria-hidden>↗</span>
						</span>
						<span className="nv-app-line">{k(`apps.${a.key}.line`)}</span>
					</a>
				))}
			</div>
			<div className="nv-log">
				<div className="nv-log-h">{k('logTitle')}</div>
				<ol>
					{steps.map((s, i) => {
						const state = i < NOVARUM_DONE ? 'done' : i === NOVARUM_DONE ? 'run' : 'todo';
						return (
							<li key={s} className={`nv-${state}`}>
								<span aria-hidden="true" className="nv-mark">
									{state === 'done' ? '✓' : state === 'run' ? '▸' : '·'}
								</span>
								{s}
							</li>
						);
					})}
				</ol>
			</div>
			<style jsx>{`
				.nv-apps {
					display: grid;
					grid-template-columns: repeat(2, minmax(0, 1fr));
					gap: 12px;
					margin: 18px 0;
				}
				.nv-app {
					display: flex;
					flex-direction: column;
					gap: 4px;
					text-decoration: none;
					border: 1px solid ${OP.rule2};
					background: ${OP.bg};
					padding-bottom: 10px;
					transition: border-color 0.2s;
				}
				.nv-app:hover,
				.nv-app:focus-visible {
					border-color: ${OP.amberLine};
				}
				.nv-app img {
					display: block;
					width: 100%;
					aspect-ratio: 16 / 10;
					object-fit: cover;
					object-position: top;
					margin-bottom: 6px;
				}
				.nv-app-name {
					padding: 0 10px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.fg};
				}
				.nv-app-line {
					padding: 0 10px;
					font-family: ${OP.sans};
					font-size: 13px;
					line-height: 1.4;
					color: ${OP.dim};
				}
				@media (max-width: 520px) {
					.nv-apps {
						grid-template-columns: minmax(0, 1fr);
					}
				}
				.nv-log {
					margin-top: auto;
					padding: 14px 16px;
					background: ${OP.bg};
					border: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 12.5px;
				}
				.nv-log-h {
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				ol {
					list-style: none;
					margin: 10px 0 0;
					padding: 0;
					display: grid;
					gap: 8px;
				}
				li {
					display: grid;
					grid-template-columns: 18px minmax(0, 1fr);
					gap: 8px;
					line-height: 1.45;
				}
				.nv-done {
					color: ${OP.ok};
				}
				.nv-run {
					color: ${OP.amber};
				}
				.nv-run .nv-mark {
					animation: nv-blink 1.1s steps(2) infinite;
				}
				.nv-todo {
					color: ${OP.dim2};
				}
				@keyframes nv-blink {
					50% {
						opacity: 0.2;
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.nv-run .nv-mark {
						animation: none;
					}
				}
			`}</style>
			<div style={{ height: 0, marginTop: 20 }} />
		</QuestShell>
	);
}
