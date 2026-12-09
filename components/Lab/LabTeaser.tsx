import React from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP } from '~/components/Operator';
import { useI18n, useT, withLocale } from '~/lib/i18n';

const SPRITES = ['bugadeiro', 'vigia', 'grafos', 'helm', 'jeronimo'];

// Chamada leve pro /lab: HTML + 5 sprites PNG, sem three nem .glb. Pode ir em
// qualquer página (precisa estar dentro de I18nProvider). `source` diz de
// onde veio o clique no evento lab_teaser_clicked.
export function LabTeaser({ source = 'unknown' }: { source?: string }) {
	const t = useT();
	const { locale } = useI18n();
	return (
		<Link
			href={withLocale('/lab', locale)}
			className="lab-teaser"
			onClick={() => posthog.capture('lab_teaser_clicked', { source })}>
			<div className="lab-teaser-copy">
				<div className="lab-teaser-eyebrow">
					<span style={{ color: OP.ok }}>●</span> {t('lab.teaser.eyebrow')}
				</div>
				<div className="lab-teaser-title">{t('lab.teaser.title')}</div>
				<p className="lab-teaser-body">{t('lab.teaser.body')}</p>
				<span className="lab-teaser-cta">
					{t('lab.teaser.cta')} <span aria-hidden>→</span>
				</span>
			</div>
			<div className="lab-teaser-cast" aria-hidden>
				{SPRITES.map((s, i) => (
					// Folha de 6 quadros: mostra o primeiro.
					<span
						key={s}
						className="lab-teaser-sprite"
						style={{
							backgroundImage: `url(/talks/sre-day-2026/deck/assets/${s}.png)`,
							animationDelay: `${i * 0.18}s`,
						}}
					/>
				))}
			</div>
			<style jsx global>{`
				.lab-teaser {
					display: grid;
					grid-template-columns: minmax(0, 1fr) auto;
					gap: 32px;
					align-items: center;
					padding: 28px 32px;
					border: 1px solid ${OP.rule2};
					border-radius: 16px;
					background: radial-gradient(ellipse at 85% 50%, rgba(222, 166, 39, 0.1), transparent 60%),
						${OP.bg2};
					color: ${OP.fg};
					text-decoration: none;
					transition: border-color 0.2s, transform 0.2s;
				}
				.lab-teaser:hover,
				.lab-teaser:focus-visible {
					border-color: ${OP.amberLine};
				}
				.lab-teaser-eyebrow {
					font-family: ${OP.font};
					font-size: 13px;
					letter-spacing: 0.14em;
					color: ${OP.dim2};
				}
				.lab-teaser-title {
					font-family: ${OP.font};
					font-stretch: 75%;
					font-weight: 600;
					font-size: clamp(24px, 2.6vw, 34px);
					letter-spacing: -0.02em;
					line-height: 1.1;
					margin-top: 10px;
				}
				.lab-teaser-body {
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.55;
					color: ${OP.dim};
					margin: 10px 0 0;
					max-width: 460px;
				}
				.lab-teaser-cta {
					display: inline-block;
					margin-top: 16px;
					font-family: ${OP.font};
					font-size: 14px;
					color: ${OP.amber};
				}
				.lab-teaser-cast {
					display: flex;
					align-items: flex-end;
				}
				.lab-teaser-cast .lab-teaser-sprite {
					width: 72px;
					height: 74px;
					display: inline-block;
					background-size: 600% 100%;
					background-position: 0 0;
					background-repeat: no-repeat;
					image-rendering: pixelated;
					margin-left: -14px;
					animation: lab-teaser-bob 2.4s ease-in-out infinite;
				}
				.lab-teaser:hover .lab-teaser-cast .lab-teaser-sprite {
					animation-duration: 0.8s;
				}
				@keyframes lab-teaser-bob {
					50% {
						transform: translateY(-6px);
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.lab-teaser-cast .lab-teaser-sprite {
						animation: none !important;
					}
				}
				@media (max-width: 760px) {
					.lab-teaser {
						grid-template-columns: minmax(0, 1fr);
						padding: 22px 20px;
						gap: 18px;
					}
					.lab-teaser-cast {
						order: -1;
					}
					.lab-teaser-cast .lab-teaser-sprite {
						width: 56px;
						height: 56px;
					}
				}
			`}</style>
		</Link>
	);
}
