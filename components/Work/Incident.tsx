import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

import { OP, useReveal } from '~/components/Operator';
import { detectLocaleFromPath, type Locale } from '~/lib/i18n';

// Moldura de incidente do 404 e da página de erro: severidade, estado,
// título grande e a "linha do tempo". O conteúdo extra (jogo, links) entra
// como children na coluna da direita.

// 404/erro são páginas únicas no export; o idioma sai do caminho real depois
// de montar (no SSR o asPath é /404).
export function usePathLocale(): Locale {
	const router = useRouter();
	const [locale, setLocale] = useState<Locale>('pt');
	useEffect(() => {
		setLocale(detectLocaleFromPath(window.location.pathname));
	}, [router.asPath]);
	return locale;
}

export function IncidentHero({
	sev,
	state,
	titlePre,
	titleEm,
	lead,
	timeline,
	aside,
	children,
}: {
	sev: string;
	state: string;
	titlePre: string;
	titleEm: string;
	lead: string;
	timeline: { k: string; v: React.ReactNode }[];
	aside?: React.ReactNode;
	children?: React.ReactNode;
}) {
	const ref = useReveal({ stagger: 0.08, y: 18 });
	const asideRef = useReveal({ delay: 0.2, y: 24 });
	return (
		<div className="ic">
			<div ref={ref} className="ic-copy">
				<div className="ic-tags">
					<span className="ic-sev">{sev}</span>
					<span className="ic-state">
						<span className="ic-blink" aria-hidden="true" />
						{state}
					</span>
				</div>
				<h1>
					{titlePre} <span style={{ color: OP.amber }}>{titleEm}</span>
				</h1>
				<p className="ic-lead">{lead}</p>
				<dl className="ic-tl">
					{timeline.map((row) => (
						<div key={row.k}>
							<dt>{row.k}</dt>
							<dd>{row.v}</dd>
						</div>
					))}
				</dl>
				{children}
			</div>
			{aside && (
				<div ref={asideRef} className="ic-aside">
					{aside}
				</div>
			)}
			<style jsx>{`
				.ic {
					display: grid;
					grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
					gap: 56px;
					align-items: start;
					padding: 48px 0 24px;
				}
				.ic-copy,
				.ic-aside {
					min-width: 0;
				}
				.ic-tags {
					display: flex;
					flex-wrap: wrap;
					gap: 10px;
					font-family: ${OP.font};
					font-size: 12px;
					letter-spacing: 0.12em;
					text-transform: uppercase;
				}
				.ic-sev {
					padding: 4px 10px;
					color: ${OP.bg};
					background: ${OP.pagerText};
				}
				.ic-state {
					display: inline-flex;
					align-items: center;
					gap: 8px;
					padding: 4px 10px;
					border: 1px solid ${OP.rule2};
					color: ${OP.dim};
				}
				.ic-blink {
					width: 8px;
					height: 8px;
					border-radius: 50%;
					background: ${OP.pagerText};
					animation: ic-blink 1.2s steps(2) infinite;
				}
				@keyframes ic-blink {
					50% {
						opacity: 0.15;
					}
				}
				h1 {
					margin: 22px 0 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 500;
					font-size: ${OP.h1};
					line-height: 1.02;
					letter-spacing: -0.03em;
					color: ${OP.fg};
				}
				.ic-lead {
					margin: 22px 0 0;
					max-width: 520px;
					font-family: ${OP.sans};
					font-size: 18px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				.ic-tl {
					margin: 28px 0 0;
					border-top: 1px solid ${OP.rule2};
				}
				.ic-tl div {
					display: grid;
					grid-template-columns: 140px minmax(0, 1fr);
					gap: 16px;
					padding: 10px 0;
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 13px;
				}
				.ic-tl dt {
					color: ${OP.dim2};
				}
				.ic-tl dd {
					margin: 0;
					color: ${OP.codeFg};
					overflow-wrap: anywhere;
				}
				@media (prefers-reduced-motion: reduce) {
					.ic-blink {
						animation: none;
					}
				}
				@media (max-width: 860px) {
					.ic {
						grid-template-columns: minmax(0, 1fr);
						gap: 40px;
						padding-top: 16px;
					}
					.ic-tl div {
						grid-template-columns: 110px minmax(0, 1fr);
					}
				}
			`}</style>
		</div>
	);
}
