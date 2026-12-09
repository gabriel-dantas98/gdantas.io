import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import posthog from 'posthog-js';

import { Cursor, HeroIconRain, OP, Prompt, useReveal, useUptime } from '~/components/Operator';
import { useT } from '~/lib/i18n';
import { Notebook } from './Notebook';
import { Citation } from './Citation';

const HeroBattleScene = dynamic(() => import('./three/HeroBattleScene'), { ssr: false });

// Só monta o 3D depois que o splash saiu e o navegador ficou ocioso: o hero
// (texto + notebook) pinta antes, sem esperar three.js. Reduced-motion fica
// só com a nuvem de logos.
function useBattleGate() {
	const [go, setGo] = useState(false);
	useEffect(() => {
		if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
		let idle = 0;
		const tryStart = () => {
			if (document.documentElement.dataset.boot === 'on') {
				idle = window.setTimeout(tryStart, 300);
				return;
			}
			const ric = (window as any).requestIdleCallback as undefined | ((cb: () => void, o?: object) => number);
			if (ric) ric(() => setGo(true), { timeout: 1500 });
			else idle = window.setTimeout(() => setGo(true), 400);
		};
		tryStart();
		return () => window.clearTimeout(idle);
	}, []);
	return go;
}

// Primeira dobra da home: a tese à esquerda, o painel de status à direita e,
// atrás de tudo, a nuvem de ferramentas da plataforma (HeroIconRain).

const eyebrow: React.CSSProperties = {
	fontFamily: OP.font,
	fontSize: 13,
	letterSpacing: '.14em',
	color: OP.dim2,
};

function track(target: 'palco' | 'oficina') {
	posthog.capture('hero_cta_clicked', { target });
}

export function HeroSection() {
	const t = useT();
	const k = (key: string) => t(`homeV2.hero.${key}`);
	const uptime = useUptime();
	const battle = useBattleGate();
	const [battleReady, setBattleReady] = useState(false);

	const textRef = useReveal({ stagger: 0.09, y: 22 });
	const panelRef = useReveal({ delay: 0.25, y: 18 });

	return (
		<section id="hero" className="hero-v2">
			<div className="hero-v2-rain" style={{ opacity: battleReady ? 0 : 1 }}>
				<HeroIconRain />
			</div>
			{battle && (
				<div className="hero-v2-battle" style={{ opacity: battleReady ? 1 : 0 }}>
					<HeroBattleScene onReady={() => setBattleReady(true)} />
				</div>
			)}
			<div className="hero-v2-grid">
				<div ref={textRef}>
					<div style={eyebrow}>{k('eyebrow')}</div>
					<h1 className="hero-v2-title">
						{k('titleLead')} <span style={{ color: OP.amber }}>{k('titleEm')}</span>
					</h1>
					<p className="hero-v2-lede">{k('lede')}</p>
					<div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 32 }}>
						<a href="#palco" className="hero-v2-cta hero-v2-cta--primary" onClick={() => track('palco')}>
							{k('cta.talks')} <span aria-hidden>→</span>
						</a>
						<a href="#oficina" className="hero-v2-cta" onClick={() => track('oficina')}>
							{k('cta.workshop')} <span aria-hidden>→</span>
						</a>
					</div>
				</div>

				<div ref={panelRef} className="hero-v2-side">
					{/* O mesmo notebook da tela de loading: ele encolhe até aqui. */}
					<Notebook width="min(420px, 82vw)" className="hero-nb" data-hero-notebook>
						<div className="hero-v2-panel">
							<div className="hero-v2-prompt">
								<Prompt path="~">
									uptime <Cursor />
								</Prompt>
							</div>
							<dl>
								<dt>{t('hero.uptimeLabel')}</dt>
								<dd className="hero-v2-uptime" suppressHydrationWarning>
									{uptime || '—'}
								</dd>
								<dt>{t('hero.statusLabel')}</dt>
								<dd style={{ color: OP.ok, display: 'flex', alignItems: 'center', gap: 8 }}>
									<span className="hero-v2-dot" />
									{t('hero.statusValue')}
								</dd>
								<dt>{t('hero.baseLabel')}</dt>
								<dd>{t('hero.baseValue')}</dd>
							</dl>
						</div>
					</Notebook>
					<Citation id="sreTarget" align="center" style={{ marginTop: 4, maxWidth: 420 }} />
				</div>
			</div>

			<style jsx>{`
				.hero-v2 {
					position: relative;
					overflow: hidden;
					background: ${OP.bg};
					padding: 96px 0 200px;
				}
				.hero-v2-rain,
				.hero-v2-battle {
					position: absolute;
					inset: 0;
					transition: opacity 1.2s ease;
				}
				.hero-v2-grid {
					position: relative;
					z-index: 1;
					max-width: 1200px;
					margin: 0 auto;
					padding: 0 28px;
					display: grid;
					grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
					gap: 64px;
					align-items: center;
				}
				.hero-v2-title {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 600;
					font-size: clamp(32px, 3.4vw, 48px);
					line-height: 1.08;
					letter-spacing: -0.025em;
					color: ${OP.fg};
					margin: 20px 0 0;
					max-width: 18ch;
				}
				.hero-v2-lede {
					font-family: ${OP.sans};
					font-size: 17px;
					line-height: 1.6;
					color: ${OP.dim};
					max-width: 54ch;
					margin: 22px 0 0;
				}
				.hero-v2-side {
					display: flex;
					flex-direction: column;
					align-items: center;
				}
				:global(html[data-boot='on']) .hero-v2-side :global(.hero-nb) {
					visibility: hidden;
				}
				.hero-v2-panel {
					height: 100%;
					padding: 14px 16px;
					font-family: ${OP.font};
					font-size: 12px;
				}
				.hero-v2-prompt {
					font-size: 12px;
					color: ${OP.dim};
				}
				.hero-v2-panel dl {
					margin: 6px 0 0;
				}
				.hero-v2-panel dt {
					font-size: 10px;
					letter-spacing: 0.14em;
					color: ${OP.dim2};
					margin-top: 10px;
				}
				.hero-v2-panel dd {
					margin: 2px 0 0;
					font-size: 13px;
					color: ${OP.fg};
				}
				.hero-v2-uptime {
					font-size: 18px !important;
					font-variant-numeric: tabular-nums;
					letter-spacing: -0.01em;
				}
				.hero-v2-dot {
					width: 8px;
					height: 8px;
					border-radius: 99px;
					background: ${OP.ok};
					animation: hero-v2-pulse 1.8s ease-out infinite;
				}
				@keyframes hero-v2-pulse {
					0% {
						box-shadow: 0 0 0 0 rgba(127, 184, 134, 0.7);
					}
					70% {
						box-shadow: 0 0 0 10px rgba(127, 184, 134, 0);
					}
					100% {
						box-shadow: 0 0 0 0 rgba(127, 184, 134, 0);
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.hero-v2-dot {
						animation: none;
					}
				}
				.hero-v2-cta {
					display: inline-flex;
					align-items: center;
					gap: 10px;
					padding: 12px 18px;
					border-radius: 999px;
					border: 1px solid ${OP.rule2};
					background: rgba(9, 8, 13, 0.6);
					color: ${OP.fg};
					font-family: ${OP.font};
					font-size: 14px;
					letter-spacing: 0.02em;
					text-decoration: none;
					transition: border-color 0.2s, background 0.2s, color 0.2s;
				}
				.hero-v2-cta:hover,
				.hero-v2-cta:focus-visible {
					border-color: ${OP.amberLine};
					background: ${OP.amberWash};
				}
				.hero-v2-cta:active {
					transform: translateY(1px);
				}
				.hero-v2-cta--primary {
					background: ${OP.amber};
					border-color: ${OP.amber};
					color: ${OP.bg};
					font-weight: 600;
				}
				.hero-v2-cta--primary:hover,
				.hero-v2-cta--primary:focus-visible {
					background: ${OP.amberHi};
					border-color: ${OP.amberHi};
					color: ${OP.bg};
				}
				@media (max-width: 760px) {
					.hero-v2 {
						padding: 48px 0 230px;
					}
					.hero-v2-grid {
						grid-template-columns: minmax(0, 1fr);
						gap: 40px;
					}
				}
			`}</style>
		</section>
	);
}
