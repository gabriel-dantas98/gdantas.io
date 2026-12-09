import React, { useEffect, useRef, useState } from 'react';
import posthog from 'posthog-js';

import { OP, useReveal } from '~/components/Operator';
import { useT } from '~/lib/i18n';

// kubeaquarium rodando de verdade: o vídeo em loop é a capa e, no clique, a
// demo hospedada (dados sintéticos, sem cluster) entra no lugar via iframe.
// O iframe só carrega no clique pra não pesar a home.

const DEMO_URL = 'https://gabriel-dantas98.github.io/kubeaquarium/';
const REPO_URL = 'https://github.com/gabriel-dantas98/kubeaquarium';

export function AquariumSection() {
	const t = useT();
	const k = (key: string) => t(`homeV2.aquarium.${key}`);
	const [live, setLive] = useState(false);
	// O vídeo (1MB) só baixa quando a seção chega perto da tela.
	const videoRef = useRef<HTMLVideoElement>(null);
	const [near, setNear] = useState(false);
	useEffect(() => {
		const el = videoRef.current;
		if (!el || near) return;
		const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '300px' });
		io.observe(el);
		return () => io.disconnect();
	}, [near, live]);
	const textRef = useReveal({ stagger: 0.08, y: 18, scroll: true });

	const link = (target: 'demo_tab' | 'repo') => () =>
		posthog.capture('kubeaquarium_link_clicked', { target });

	return (
		<section id="aquario" className="aq">
			<div className="aq-wrap">
				<div className="aq-stage">
					<div className="aq-bar">
						<span className="aq-dot" style={{ background: OP.pager }} />
						<span className="aq-dot" style={{ background: OP.amber }} />
						<span className="aq-dot" style={{ background: OP.ok }} />
						<span style={{ marginLeft: 10 }}>$ kubeaquarium --demo</span>
						{live && <span className="aq-live">● live</span>}
					</div>
					<div className="aq-screen">
						{live ? (
							<iframe
								src={DEMO_URL}
								title={k('iframeTitle')}
								loading="lazy"
								allow="fullscreen"
								style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
							/>
						) : (
							<>
								<video
									ref={videoRef}
									src={near ? '/projects/kubeaquarium/demo.mp4' : undefined}
									poster="/projects/kubeaquarium/poster.jpg"
									autoPlay={near}
									muted
									loop
									playsInline
									preload="none"
									aria-label={k('videoAlt')}
								/>
								<button
									type="button"
									className="aq-play"
									onClick={() => {
										setLive(true);
										posthog.capture('kubeaquarium_demo_started', { source: 'home' });
									}}>
									▶ {k('play')}
								</button>
							</>
						)}
					</div>
				</div>

				<div ref={textRef} className="aq-text">
					<div className="aq-eyebrow">$ kubectl get pods --watch</div>
					<h2 className="aq-title">
						{k('titlePre')} <span style={{ color: OP.amber }}>{k('titleEm')}</span>
					</h2>
					<p className="aq-lede">{k('lede')}</p>
					<ul className="aq-legend">
						{[0, 1, 2].map((i) => (
							<li key={i}>
								<span className="aq-key">{k(`legend[${i}].key`)}</span>
								<span>{k(`legend[${i}].value`)}</span>
							</li>
						))}
					</ul>
					<div className="aq-links">
						<a href={DEMO_URL} target="_blank" rel="noopener noreferrer" onClick={link('demo_tab')}>
							{k('fullscreen')} ↗
						</a>
						<a href={REPO_URL} target="_blank" rel="noopener noreferrer" onClick={link('repo')}>
							./src ↗
						</a>
					</div>
				</div>
			</div>

			<style jsx>{`
				.aq {
					padding: 120px 0;
					background: ${OP.bg};
					border-top: 1px solid ${OP.rule};
				}
				.aq-wrap {
					max-width: 1200px;
					margin: 0 auto;
					padding: 0 28px;
					display: grid;
					grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
					gap: 48px;
					align-items: center;
				}
				.aq-stage {
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					overflow: hidden;
					background: ${OP.bg2};
				}
				.aq-bar {
					display: flex;
					align-items: center;
					gap: 6px;
					padding: 10px 14px;
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim};
				}
				.aq-dot {
					width: 9px;
					height: 9px;
					border-radius: 99px;
				}
				.aq-live {
					margin-left: auto;
					color: ${OP.ok};
				}
				.aq-screen {
					position: relative;
					aspect-ratio: 16 / 9;
					background: #06121f url('/projects/kubeaquarium/poster.jpg') center / cover;
				}
				.aq-screen video {
					width: 100%;
					height: 100%;
					object-fit: cover;
					display: block;
				}
				.aq-play {
					position: absolute;
					left: 18px;
					bottom: 18px;
					padding: 10px 16px;
					border-radius: 999px;
					border: 1px solid ${OP.amber};
					background: ${OP.amber};
					color: ${OP.bg};
					font-family: ${OP.font};
					font-size: 13px;
					font-weight: 600;
					cursor: pointer;
					transition: background 0.2s, transform 0.2s;
				}
				.aq-play:hover,
				.aq-play:focus-visible {
					background: ${OP.amberHi};
				}
				.aq-play:active {
					transform: translateY(1px);
				}
				.aq-eyebrow {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim2};
				}
				.aq-title {
					margin: 16px 0 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 600;
					font-size: ${OP.h2};
					line-height: 1.05;
					letter-spacing: -0.02em;
					color: ${OP.fg};
				}
				.aq-lede {
					margin: 18px 0 0;
					font-family: ${OP.sans};
					font-size: 16px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				.aq-legend {
					list-style: none;
					margin: 22px 0 0;
					padding: 0;
					border-top: 1px solid ${OP.rule};
				}
				.aq-legend li {
					display: grid;
					grid-template-columns: 120px minmax(0, 1fr);
					gap: 12px;
					padding: 10px 0;
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.sans};
					font-size: 15px;
					color: ${OP.dim};
				}
				.aq-key {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.fg};
				}
				.aq-links {
					display: flex;
					gap: 20px;
					margin-top: 22px;
					font-family: ${OP.font};
					font-size: 14px;
				}
				.aq-links a {
					color: ${OP.amber};
					text-decoration: none;
				}
				@media (max-width: 860px) {
					.aq {
						padding: 88px 0;
					}
					.aq-wrap {
						grid-template-columns: minmax(0, 1fr);
						gap: 32px;
					}
				}
			`}</style>
		</section>
	);
}
