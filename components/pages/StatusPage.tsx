import React, { useMemo, useState } from 'react';
import posthog from 'posthog-js';

import { OP, OperatorPage, useReveal } from '~/components/Operator';
import { Widget as PresenceWidget } from '~/components/Status';
import { PageHero } from '~/components/Work';
import presentations from '~/data/presentations.json';
import { I18nProvider, useI18n, useT, withLocale } from '~/lib/i18n';
import { responsive } from '~/lib/images';

// /status: statuspage de brincadeira com dado real. Talks e datas saem do
// presentations.json; o healthcheck faz requisições de verdade do navegador.
// Só o histórico de incidentes é inventado (e a página diz isso).

interface TalkRow {
	slug: string;
	event?: string;
	title: string;
	date?: string;
	thumbnail?: string;
}

const TALKS = (presentations as TalkRow[])
	.filter((p) => p.date)
	.sort((a, b) => (b.date as string).localeCompare(a.date as string));

const HEALTH_ROUTES = ['/', '/talks', '/projects', '/writing', '/go'];
const INCIDENTS = 3;

type Probe = { route: string; status: number | null; ms: number | null };

function monthsBetween(from: string, to: string) {
	const [fy, fm] = from.split('-').map(Number);
	const [ty, tm] = to.split('-').map(Number);
	const out: string[] = [];
	for (let y = fy, m = fm; y < ty || (y === ty && m <= tm); m === 12 ? ((m = 1), (y += 1)) : (m += 1)) {
		out.push(`${y}-${String(m).padStart(2, '0')}`);
	}
	return out;
}

export function StatusPage({ locale = 'pt' }: { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<StatusPageInner />
		</I18nProvider>
	);
}

function StatusPageInner() {
	const t = useT();
	const { locale } = useI18n();
	const k = (key: string) => t(`workV2.status.${key}`);
	const latest = TALKS[0];

	const months = useMemo(() => {
		const first = TALKS[TALKS.length - 1].date!.slice(0, 7);
		const last = TALKS[0].date!.slice(0, 7);
		const byMonth = new Map<string, TalkRow[]>();
		TALKS.forEach((x) => {
			const key = x.date!.slice(0, 7);
			byMonth.set(key, [...(byMonth.get(key) ?? []), x]);
		});
		return monthsBetween(first, last).map((m) => ({ month: m, talks: byMonth.get(m) ?? [] }));
	}, []);
	const activeMonths = months.filter((m) => m.talks.length > 0).length;

	const [probes, setProbes] = useState<Probe[] | null>(null);
	const [running, setRunning] = useState(false);
	const runHealth = async () => {
		setRunning(true);
		setProbes(HEALTH_ROUTES.map((route) => ({ route, status: null, ms: null })));
		const results = await Promise.all(
			HEALTH_ROUTES.map(async (route) => {
				const t0 = performance.now();
				try {
					const res = await fetch(route, { cache: 'no-store' });
					return { route, status: res.status, ms: Math.round(performance.now() - t0) };
				} catch {
					return { route, status: 0, ms: null };
				}
			}),
		);
		setProbes(results);
		setRunning(false);
		posthog.capture('status_healthcheck_ran', {
			ok_count: results.filter((r) => r.status && r.status < 400).length,
			total: results.length,
		});
	};

	const gridRef = useReveal({ stagger: 0.08, y: 18, scroll: true });

	const components = [
		{ id: 'talks', detail: `${(presentations as TalkRow[]).length} ${k('talks.detail')} ${latest.event ?? ''} · ${latest.date}` },
		{ id: 'site', detail: k('site.detail') },
		{ id: 'go', detail: k('go.detail') },
	];

	return (
		<OperatorPage title={t('seo.status.title')} description={t('seo.status.description')} active="/">
			<PageHero eyebrow={k('eyebrow')} titlePre={k('titlePre')} titleEm={k('titleEm')} lead={k('lead')} />

			<div className="st-banner" role="status">
				<span className="st-pulse" aria-hidden="true" />
				<div>
					<div className="st-banner-h">{k('banner')}</div>
					<div className="st-banner-s">{k('bannerSub')}</div>
				</div>
			</div>

			<div ref={gridRef} className="st-grid">
				{/* coluna larga: componentes + atividade de palco */}
				<section className="st-main">
					<h2 className="st-h">{k('components')}</h2>
					<ul className="st-comps">
						{components.map((c) => (
							<li key={c.id}>
								<div>
									<div className="st-comp-name">{k(`${c.id}.name`)}</div>
									<div className="st-comp-detail">{c.detail}</div>
								</div>
								<span className="st-ok">● {k('operational')}</span>
							</li>
						))}
						<li className="st-presence">
							<div>
								<div className="st-comp-name">{k('presence.name')}</div>
								<div className="st-comp-detail">{k('presence.detail')}</div>
							</div>
							<div className="st-presence-widget">
								<PresenceWidget />
							</div>
						</li>
					</ul>

					<div className="st-stage">
						<div className="st-stage-head">
							<h2 className="st-h" style={{ margin: 0 }}>
								{k('stage.title')}
							</h2>
							<span>{k('stage.legend')}</span>
						</div>
						<div className="st-bars">
							{months.map((m) =>
								m.talks.length ? (
									<a
										key={m.month}
										href={withLocale(`/talks/${m.talks[0].slug}`, locale)}
										className="st-bar is-on"
										title={`${m.month} · ${m.talks.map((x) => x.event).join(', ')}`}
										aria-label={`${m.month}: ${m.talks.map((x) => x.event).join(', ')}`}
										onClick={() => posthog.capture('status_talk_clicked', { slug: m.talks[0].slug, source: 'bars' })}
									/>
								) : (
									<span key={m.month} className="st-bar" title={m.month} aria-hidden="true" />
								),
							)}
						</div>
						<div className="st-stage-foot">
							<span>
								{k('stage.since')} {months[0].month}
							</span>
							<span>
								<span style={{ color: OP.amber }}>{activeMonths}</span> {k('stage.summary')} {months.length}
							</span>
						</div>
					</div>
				</section>

				{/* coluna estreita: healthcheck + SLO */}
				<aside className="st-side">
					<div className="st-term">
						<div className="st-term-bar">$ {k('health.title').toLowerCase()} --routes</div>
						<p className="st-term-note">{k('health.note')}</p>
						<ul className="st-probes">
							{HEALTH_ROUTES.map((route, i) => {
								const p = probes?.[i];
								const ok = p?.status && p.status < 400;
								return (
									<li key={route}>
										<span>GET {route}</span>
										<span
											style={{
												color: !p ? OP.dim2 : p.status === null ? OP.amber : ok ? OP.ok : OP.pagerText,
											}}>
											{!p
												? k('health.idle')
												: p.status === null
												? '…'
												: p.status === 0
												? k('health.fail')
												: `${p.status} · ${p.ms}ms`}
										</span>
									</li>
								);
							})}
						</ul>
						<button type="button" onClick={runHealth} disabled={running} className="st-run">
							{running ? k('health.running') : k('health.run')}
						</button>
					</div>

					<div className="st-slo">
						<div className="st-slo-k">{k('slo')}</div>
						<p>{k('sloBody')}</p>
					</div>
				</aside>
			</div>

			<section className="st-rel">
				<div className="st-rel-head">
					<h2 className="st-h" style={{ margin: 0 }}>
						{k('releases.title')}
					</h2>
					<span>{k('releases.note')}</span>
				</div>
				<ol className="st-rel-list">
					{TALKS.slice(0, 5).map((x, i) => (
						<li key={x.slug} className={i === 0 ? 'is-first' : ''}>
							<a
								href={withLocale(`/talks/${x.slug}`, locale)}
								onClick={() => posthog.capture('status_talk_clicked', { slug: x.slug, source: 'releases' })}>
								{x.thumbnail && (
									// eslint-disable-next-line @next/next/no-img-element
									<img
										{...responsive(x.thumbnail, '(max-width: 760px) 100vw, 480px')}
										alt=""
										loading="lazy"
									/>
								)}
								<span className="st-rel-meta">
									<span style={{ color: OP.amber }}>{x.date}</span> · {x.event}
								</span>
								<span className="st-rel-title">{x.title}</span>
							</a>
						</li>
					))}
				</ol>
				<a href={withLocale('/talks', locale)} className="st-more">
					./{k('releases.all')} →
				</a>
			</section>

			<section className="st-inc">
				<div className="st-rel-head">
					<h2 className="st-h" style={{ margin: 0 }}>
						{k('incidents.title')} <span className="st-joke">{k('incidents.joke')}</span>
					</h2>
					<span>{k('incidents.note')}</span>
				</div>
				<ul className="st-inc-list">
					{Array.from({ length: INCIDENTS }, (_, i) => (
						<li key={i}>
							<details
								onToggle={(e) => {
									if ((e.currentTarget as HTMLDetailsElement).open)
										posthog.capture('status_incident_expanded', { incident_index: i });
								}}>
								<summary>
									<span className="st-sev">{t(`workV2.status.incidents.items[${i}].sev`)}</span>
									<span className="st-inc-title">{t(`workV2.status.incidents.items[${i}].title`)}</span>
									<span className="st-resolved">resolved</span>
								</summary>
								<p>
									<span style={{ color: OP.dim2 }}>{k('incidents.postmortem')}: </span>
									{t(`workV2.status.incidents.items[${i}].body`)}
								</p>
							</details>
						</li>
					))}
				</ul>
			</section>

			<style jsx>{`
				.st-banner {
					display: flex;
					align-items: center;
					gap: 18px;
					padding: 22px 24px;
					border: 1px solid rgba(127, 184, 134, 0.35);
					background: ${OP.okWash};
					border-radius: 8px;
				}
				.st-pulse {
					flex: none;
					width: 14px;
					height: 14px;
					border-radius: 50%;
					background: ${OP.ok};
					animation: st-pulse 2s ease-out infinite;
				}
				@keyframes st-pulse {
					0% {
						box-shadow: 0 0 0 0 rgba(127, 184, 134, 0.5);
					}
					100% {
						box-shadow: 0 0 0 14px rgba(127, 184, 134, 0);
					}
				}
				.st-banner-h {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 24px;
					color: ${OP.fg};
				}
				.st-banner-s {
					margin-top: 4px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim};
				}
				.st-grid {
					margin-top: 28px;
					display: grid;
					grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
					gap: 28px;
					align-items: start;
				}
				.st-h {
					margin: 0 0 12px;
					font-family: ${OP.font};
					font-size: 12px;
					font-weight: 400;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				.st-comps {
					list-style: none;
					margin: 0;
					padding: 0;
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					background: ${OP.bg2};
				}
				.st-comps li {
					display: flex;
					justify-content: space-between;
					align-items: center;
					gap: 16px;
					padding: 16px 20px;
				}
				.st-comps li + li {
					border-top: 1px solid ${OP.rule};
				}
				.st-comp-name {
					font-family: ${OP.font};
					font-size: 15px;
					color: ${OP.fg};
				}
				.st-comp-detail {
					margin-top: 4px;
					font-family: ${OP.sans};
					font-size: 13.5px;
					color: ${OP.dim};
				}
				.st-ok {
					flex: none;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.ok};
				}
				.st-comps li.st-presence {
					flex-wrap: wrap;
				}
				.st-presence-widget {
					flex: 1 1 280px;
					max-width: 360px;
					min-width: 0;
				}
				.st-stage {
					margin-top: 28px;
				}
				.st-stage-head,
				.st-rel-head {
					display: flex;
					flex-wrap: wrap;
					justify-content: space-between;
					align-items: baseline;
					gap: 8px 16px;
					margin-bottom: 14px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim2};
				}
				.st-bars {
					display: flex;
					gap: 3px;
					height: 44px;
				}
				.st-bar {
					flex: 1;
					min-width: 2px;
					border-radius: 2px;
					background: ${OP.recede};
					transform-origin: bottom;
				}
				.st-bar.is-on {
					background: ${OP.amber};
					transition: transform 140ms ease;
				}
				.st-bar.is-on:hover,
				.st-bar.is-on:focus-visible {
					transform: scaleY(1.15);
					outline: none;
					background: ${OP.amberHi};
				}
				.st-stage-foot {
					display: flex;
					justify-content: space-between;
					margin-top: 10px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim};
				}
				.st-side {
					display: grid;
					gap: 20px;
				}
				.st-term {
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					background: ${OP.bg};
					padding: 0 0 16px;
					overflow: hidden;
				}
				.st-term-bar {
					padding: 10px 14px;
					background: ${OP.bg3};
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.codeFg};
				}
				.st-term-note {
					margin: 12px 14px 0;
					font-family: ${OP.sans};
					font-size: 13px;
					color: ${OP.dim2};
				}
				.st-probes {
					list-style: none;
					margin: 12px 0 0;
					padding: 0 14px;
					font-family: ${OP.font};
					font-size: 12.5px;
					color: ${OP.codeFg};
				}
				.st-probes li {
					display: flex;
					justify-content: space-between;
					gap: 12px;
					padding: 6px 0;
					border-bottom: 1px dashed ${OP.rule};
				}
				.st-run {
					margin: 14px 14px 0;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.bg};
					background: ${OP.amber};
					border: 0;
					border-radius: 999px;
					padding: 10px 16px;
					cursor: pointer;
				}
				.st-run:disabled {
					opacity: 0.6;
					cursor: progress;
				}
				.st-slo {
					padding: 20px;
					border-left: 2px solid ${OP.amber};
					background: ${OP.amberWash};
				}
				.st-slo-k {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.amber};
				}
				.st-slo p {
					margin: 8px 0 0;
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.55;
					color: ${OP.fg};
				}
				.st-rel {
					margin-top: 72px;
				}
				.st-rel-list {
					list-style: none;
					margin: 0;
					padding: 0;
					display: grid;
					grid-template-columns: 1.6fr repeat(4, minmax(0, 1fr));
					gap: 14px;
					align-items: start;
				}
				.st-rel-list a {
					display: block;
					text-decoration: none;
					color: ${OP.fg};
				}
				.st-rel-list img {
					display: block;
					width: 100%;
					aspect-ratio: 16 / 9;
					object-fit: cover;
					border-radius: 6px;
					border: 1px solid ${OP.rule2};
					transition: transform 200ms ease;
				}
				.st-rel-list a:hover img,
				.st-rel-list a:focus-visible img {
					transform: translateY(-3px);
				}
				.st-rel-list .is-first img {
					aspect-ratio: 4 / 3;
				}
				.st-rel-meta {
					display: block;
					margin-top: 10px;
					font-family: ${OP.font};
					font-size: 11.5px;
					color: ${OP.dim};
				}
				.st-rel-title {
					display: block;
					margin-top: 4px;
					font-family: ${OP.sans};
					font-size: 14px;
					line-height: 1.4;
					color: ${OP.fg};
					display: -webkit-box;
					-webkit-line-clamp: 3;
					-webkit-box-orient: vertical;
					overflow: hidden;
				}
				.st-rel-list .is-first .st-rel-title {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 18px;
				}
				.st-more {
					display: inline-block;
					margin-top: 18px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
					text-decoration: none;
				}
				.st-inc {
					margin-top: 72px;
					max-width: 860px;
				}
				.st-joke {
					margin-left: 8px;
					padding: 2px 7px;
					border: 1px dashed ${OP.pagerText};
					color: ${OP.pagerText};
					letter-spacing: 0.1em;
				}
				.st-inc-list {
					list-style: none;
					margin: 0;
					padding: 0;
					border-top: 1px solid ${OP.rule2};
				}
				.st-inc-list li {
					border-bottom: 1px solid ${OP.rule};
				}
				summary {
					display: grid;
					grid-template-columns: 64px minmax(0, 1fr) auto;
					gap: 16px;
					align-items: center;
					padding: 16px 0;
					cursor: pointer;
					list-style: none;
				}
				summary::-webkit-details-marker {
					display: none;
				}
				summary:focus-visible {
					outline: 2px solid ${OP.amber};
				}
				.st-sev {
					font-family: ${OP.font};
					font-size: 11px;
					color: ${OP.pagerText};
				}
				.st-inc-title {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 17px;
					color: ${OP.fg};
				}
				.st-resolved {
					font-family: ${OP.font};
					font-size: 11px;
					color: ${OP.ok};
				}
				details p {
					margin: 0 0 18px 80px;
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				@media (prefers-reduced-motion: reduce) {
					.st-pulse {
						animation: none;
					}
					.st-bar.is-on,
					.st-rel-list img {
						transition: none;
					}
				}
				@media (max-width: 900px) {
					.st-grid {
						grid-template-columns: minmax(0, 1fr);
					}
					.st-rel-list {
						grid-template-columns: repeat(2, minmax(0, 1fr));
					}
					.st-rel-list .is-first {
						grid-column: 1 / -1;
					}
					.st-rel-list .is-first img {
						aspect-ratio: 16 / 9;
					}
				}
				@media (max-width: 640px) {
					.st-bars {
						gap: 2px;
					}
					summary {
						grid-template-columns: 52px minmax(0, 1fr);
					}
					.st-resolved {
						display: none;
					}
					details p {
						margin-left: 0;
					}
					.st-comps li {
						padding: 14px 16px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
