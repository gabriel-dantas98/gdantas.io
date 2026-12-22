import '~/lib/i18n-en';
import React, { useEffect, useState } from 'react';
import posthog from 'posthog-js';

import { OP, OperatorPage } from '~/components/Operator';
import { AgentCameo } from '~/components/Lab/AgentCameo';
import { IncidentHero, PodGame, usePathLocale } from '~/components/Work';
import { I18nProvider, useT, withLocale } from '~/lib/i18n';

// 404 como incidente SEV-4: linha do tempo com o caminho que falhou, o
// Bugadeiro de plantão, um mini jogo de reiniciar pods e as rotas que
// funcionam.

const ROUTES = ['home', 'talks', 'projects', 'links', 'go'] as const;
const HREF: Record<(typeof ROUTES)[number], string> = {
	home: '/',
	talks: '/talks',
	projects: '/projects',
	links: '/links',
	go: '/go',
};

export default function NotFoundPage() {
	const locale = usePathLocale();
	return (
		<I18nProvider locale={locale}>
			<NotFoundInner />
		</I18nProvider>
	);
}

function NotFoundInner() {
	const t = useT();
	const k = (key: string) => t(`workV2.notFound.${key}`);
	const locale = usePathLocale();
	const [path, setPath] = useState('/404');
	const [at, setAt] = useState('');
	useEffect(() => {
		setPath(window.location.pathname);
		setAt(new Date().toISOString().slice(11, 19) + 'Z');
	}, []);

	return (
		<OperatorPage title={`${k('sev')} · 404`} description={k('lead')} active="/" noIndex>
			<IncidentHero
				sev={`${k('sev')} · 404`}
				state={k('state')}
				titlePre={k('title')}
				titleEm={k('titleEm')}
				lead={k('lead')}
				timeline={[
					{
						k: k('detected'),
						v: (
							<>
								{at && <span style={{ color: OP.dim2 }}>{at} · </span>}
								GET <span style={{ color: OP.amber }}>{path}</span> → 404
							</>
						),
					},
					{ k: k('impact'), v: k('impactBody') },
					{ k: k('cause'), v: k('causeBody') },
				]}
				aside={
					<section className="nf-game">
						<div className="nf-oncall">
							<AgentCameo
								name="bugadeiro"
								source="404"
								size={104}
								label={k('oncall')}
							/>
							<div>
								<h2>{k('gameTitle')}</h2>
								<div className="nf-who">{k('oncall')}</div>
							</div>
						</div>
						<p>{k('gameLead')}</p>
						<PodGame
							labels={{
								start: k('start'),
								restart: k('restart'),
								restarted: k('restarted'),
								left: k('left'),
								resolved: k('resolved'),
								mttr: k('mttr'),
								again: k('again'),
							}}
						/>
					</section>
				}
			>
				<nav className="nf-routes" aria-label={k('routes')}>
					<div className="nf-routes-h">{k('routes')}</div>
					<ul>
						{ROUTES.map((r) => (
							<li key={r}>
								<a
									href={r === 'go' ? HREF[r] : withLocale(HREF[r], locale)}
									onClick={() =>
										posthog.capture('not_found_link_clicked', { target: r })
									}
								>
									<span style={{ color: OP.dim2 }}>cd </span>
									{HREF[r]}
									<span className="nf-label">{k(r)}</span>
								</a>
							</li>
						))}
					</ul>
				</nav>
			</IncidentHero>

			<style jsx>{`
				.nf-game {
					padding: 22px;
					border: 1px solid ${OP.rule2};
					border-radius: 10px;
					background: ${OP.bg};
					background-image: radial-gradient(${OP.dotGrid} 1px, transparent 1px);
					background-size: 14px 14px;
				}
				.nf-oncall {
					display: flex;
					align-items: center;
					gap: 14px;
				}
				.nf-game h2 {
					margin: 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 500;
					font-size: 22px;
					color: ${OP.fg};
				}
				.nf-who {
					margin-top: 4px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.amber};
				}
				.nf-game p {
					margin: 14px 0 18px;
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.55;
					color: ${OP.dim};
				}
				.nf-routes {
					margin-top: 32px;
				}
				.nf-routes-h {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				.nf-routes ul {
					list-style: none;
					margin: 10px 0 0;
					padding: 0;
					display: flex;
					flex-wrap: wrap;
					gap: 8px;
				}
				.nf-routes a {
					display: inline-flex;
					align-items: center;
					gap: 4px;
					min-height: 40px;
					padding: 8px 14px;
					border: 1px solid ${OP.rule2};
					border-radius: 999px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
					text-decoration: none;
				}
				.nf-routes a:hover,
				.nf-routes a:focus-visible {
					border-color: ${OP.amberLine};
					background: ${OP.amberWash};
				}
				.nf-label {
					margin-left: 8px;
					color: ${OP.dim};
				}
				@media (prefers-reduced-motion: reduce) {
					.nf-sprite {
						animation: none;
					}
				}
				@media (max-width: 640px) {
					.nf-game {
						padding: 16px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
