import React, { useEffect, useRef, useState } from 'react';
import posthog from 'posthog-js';

import { OP, useReveal } from '~/components/Operator';
import { useT } from '~/lib/i18n';

const DEMO_URL = 'https://gabriel-dantas98.github.io/kubeaquarium/demo/';
const REPO_URL = 'https://github.com/gabriel-dantas98/kubeaquarium';

const FLEET = [
	{ id: 'nautilus', name: 'Nautilus' },
	{ id: 'manta', name: 'Manta' },
	{ id: 'atlas', name: 'Atlas' },
	{ id: 'prometoast', name: 'Prometoast' },
	{ id: 'argo-squid', name: 'Argo Squid' },
	{ id: 'chaos-chimp', name: 'Chaos Chimp' },
];

// Bolhas do fundo: posição (%), tamanho (px), duração e adiantamento (s).
const BUBBLES = [
	[6, 10, 19, 3],
	[17, 5, 24, 14],
	[33, 7, 21, 9],
	[52, 4, 26, 19],
	[68, 9, 18, 6],
	[81, 5, 23, 12],
	[94, 12, 20, 16],
];

export function AquariumSection() {
	const t = useT();
	const k = (key: string) => t(`homeV2.aquarium.${key}`);
	const [live, setLive] = useState(false);
	const videoRef = useRef<HTMLVideoElement>(null);
	const closeRef = useRef<HTMLButtonElement>(null);
	const pausedByUser = useRef(false);
	const [playing, setPlaying] = useState(false);

	useEffect(() => {
		if (live) {
			closeRef.current?.focus({ preventScroll: true });
			closeRef.current?.closest('.aq-stage')?.scrollIntoView({ block: 'center' });
			return;
		}
		const video = videoRef.current;
		if (!video) return;
		video.muted = true;
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		let inView = false;

		const sync = () => {
			if (!inView || motion.matches || pausedByUser.current || document.hidden) {
				video.pause();
				return;
			}
			// O botão de reprodução continua disponível se o navegador bloquear o autoplay.
			void video.play().catch(() => {});
		};
		const observer = new IntersectionObserver(([entry]) => {
			inView = entry.isIntersecting;
			sync();
		});
		observer.observe(video);
		motion.addEventListener('change', sync);
		document.addEventListener('visibilitychange', sync);
		return () => {
			observer.disconnect();
			motion.removeEventListener('change', sync);
			document.removeEventListener('visibilitychange', sync);
		};
	}, [live]);

	const textRef = useReveal({ stagger: 0.08, y: 18, scroll: true });

	const link = (target: 'demo_tab' | 'repo') => () =>
		posthog.capture('kubeaquarium_link_clicked', { target });

	return (
		<section id="aquario" className="aq">
			<div className="aq-sea" aria-hidden>
				<div className="aq-rays" />
				{BUBBLES.map(([left, size, dur, delay]) => (
					<span
						key={left}
						style={{
							left: `${left}%`,
							width: size,
							height: size,
							animationDuration: `${dur}s`,
							animationDelay: `-${delay}s`,
						}}
					/>
				))}
			</div>
			<div className="aq-wrap">
				<div className="aq-stage">
					<div className="aq-bar">
						<span className="aq-dot" style={{ background: OP.pager }} />
						<span className="aq-dot" style={{ background: OP.amber }} />
						<span className="aq-dot" style={{ background: OP.ok }} />
						<span style={{ marginLeft: 10 }}>$ kubeaquarium --demo</span>
						{live ? (
							<button
								ref={closeRef}
								type="button"
								className="aq-toggle"
								aria-label={k('close')}
								title={k('close')}
								onClick={() => {
									setLive(false);
									posthog.capture('cta_clicked', { cta: 'kubeaquarium_demo_close', source: 'home' });
								}}>
								×
							</button>
						) : (
							<button
								className="aq-toggle"
								type="button"
								aria-label={playing ? k('pause') : k('resume')}
								title={playing ? k('pause') : k('resume')}
								onClick={() => {
									const video = videoRef.current;
									if (!video) return;
									pausedByUser.current = !video.paused;
									posthog.capture('cta_clicked', {
										cta: video.paused ? 'kubeaquarium_preview_play' : 'kubeaquarium_preview_pause',
										source: 'home',
									});
									if (video.paused) void video.play().catch(() => {});
									else video.pause();
								}}>
								{playing ? 'Ⅱ' : '▶'}
							</button>
						)}
					</div>
					<div className="aq-screen" data-live={live}>
						{live ? (
							<iframe
								src={DEMO_URL}
								title={k('iframeTitle')}
								loading="lazy"
								allow="fullscreen"
								style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
							/>
						) : (
							<video
								ref={videoRef}
								poster="/projects/kubeaquarium/poster.jpg"
								onPlaying={() => setPlaying(true)}
								onPause={() => setPlaying(false)}
								muted
								loop
								playsInline
								preload="none"
								aria-label={k('videoAlt')}>
								<source src="/projects/kubeaquarium/preview.webm" type="video/webm" />
								<source src="/projects/kubeaquarium/preview.mp4" type="video/mp4" />
							</video>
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
						{[0, 1, 2, 3].map((i) => (
							<li key={i}>
								<span className="aq-key">{k(`legend[${i}].key`)}</span>
								<span>{k(`legend[${i}].value`)}</span>
							</li>
						))}
					</ul>
					<div className="aq-links">
						{!live && (
							<button
								type="button"
								className="aq-play"
								onClick={() => {
									setPlaying(false);
									setLive(true);
									posthog.capture('kubeaquarium_demo_started', { source: 'home' });
								}}>
								{k('play')} →
							</button>
						)}
						<a href={DEMO_URL} target="_blank" rel="noopener noreferrer" onClick={link('demo_tab')}>
							{k('fullscreen')} ↗
						</a>
						<a href={REPO_URL} target="_blank" rel="noopener noreferrer" onClick={link('repo')}>
							./src ↗
						</a>
					</div>
				</div>

				<div className="aq-fleet">
					<div className="aq-fleet-head">
						<h3>{k('fleetTitle')}</h3>
						<p>{k('fleetNote')}</p>
					</div>
					<ul>
						{FLEET.map((sub, i) => (
							<li key={sub.id} style={{ animationDelay: `-${i * 1.3}s` }}>
								<img
									src={`/projects/kubeaquarium/fleet/${sub.id}.webp`}
									alt=""
									width={256}
									height={160}
									loading="lazy"
									decoding="async"
								/>
								<span>{sub.name}</span>
							</li>
						))}
					</ul>
				</div>
			</div>

			<style jsx>{`
				/* O mar: a seção escurece nas pontas pra emendar nas vizinhas. */
				.aq {
					position: relative;
					overflow: hidden;
					padding: 176px 0;
					background: linear-gradient(
						180deg,
						${OP.bg} 0%,
						#07283a 22%,
						#062233 58%,
						#050f1b 82%,
						${OP.bg} 100%
					);
				}
				.aq-sea {
					position: absolute;
					inset: 0;
					pointer-events: none;
				}
				.aq-rays {
					position: absolute;
					inset: 4% -20% 25%;
					background: repeating-linear-gradient(
						104deg,
						transparent 0 90px,
						rgba(110, 215, 245, 0.1) 150px,
						transparent 220px 330px
					);
					-webkit-mask-image: linear-gradient(180deg, transparent, #000 22%, transparent);
					mask-image: linear-gradient(180deg, transparent, #000 22%, transparent);
					animation: aq-rays 16s ease-in-out infinite alternate;
				}
				.aq-sea span {
					position: absolute;
					bottom: 6%;
					border-radius: 50%;
					border: 1px solid rgba(170, 232, 250, 0.45);
					opacity: 0;
					animation: aq-bubble linear infinite;
				}
				@keyframes aq-rays {
					from {
						transform: translateX(-3%);
					}
					to {
						transform: translateX(3%);
					}
				}
				@keyframes aq-bubble {
					15% {
						opacity: 0.8;
					}
					80% {
						opacity: 0.5;
					}
					100% {
						transform: translate(18px, -900px);
						opacity: 0;
					}
				}
				@keyframes aq-float {
					50% {
						transform: translateY(-9px) rotate(1.5deg);
					}
				}
				.aq-wrap {
					position: relative;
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
					padding: 0 12px;
					min-height: 46px;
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
				.aq-screen {
					position: relative;
					aspect-ratio: 16 / 9;
					background: ${OP.bg2};
				}
				.aq-screen[data-live='true'] {
					aspect-ratio: auto;
					height: clamp(420px, 72svh, 600px);
				}
				.aq-toggle {
					margin-left: auto;
					width: 44px;
					height: 44px;
					background: transparent;
					border: none;
					color: ${OP.amber};
					cursor: pointer;
				}
				.aq-screen video {
					width: 100%;
					height: 100%;
					object-fit: cover;
					display: block;
				}
				.aq-play {
					background: transparent;
					border: 1px solid ${OP.amberLine};
					padding: 0 12px;
					min-height: 44px;
					color: ${OP.amberHi};
					font: inherit;
					cursor: pointer;
				}
				.aq-play:hover, .aq-play:focus-visible {
					background: ${OP.amberWash};
					border-color: ${OP.amber};
				}
				.aq-eyebrow {
					font-family: ${OP.font};
					font-size: 13px;
					color: #a9c3cf;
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
					color: #a9c3cf;
				}
				.aq-legend {
					list-style: none;
					margin: 22px 0 0;
					padding: 0;
					border-top: 1px solid rgba(170, 232, 250, 0.16);
				}
				.aq-legend li {
					display: grid;
					grid-template-columns: 120px minmax(0, 1fr);
					gap: 12px;
					padding: 10px 0;
					border-bottom: 1px solid rgba(170, 232, 250, 0.16);
					font-family: ${OP.sans};
					font-size: 15px;
					color: #a9c3cf;
				}
				.aq-key {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.fg};
				}
				.aq-links {
					display: flex;
					flex-wrap: wrap;
					align-items: center;
					gap: 12px 18px;
					margin-top: 22px;
					font-family: ${OP.font};
					font-size: 14px;
				}
				.aq-links a {
					color: ${OP.amber};
					text-decoration: none;
				}
				.aq-fleet {
					grid-column: 1 / -1;
					display: grid;
					grid-template-columns: minmax(0, 260px) minmax(0, 1fr);
					gap: 32px;
					align-items: center;
					padding-top: 32px;
					border-top: 1px solid ${OP.rule};
				}
				.aq-fleet h3 {
					margin: 0;
					font-family: ${OP.font};
					font-weight: 600;
					font-size: 18px;
					color: ${OP.fg};
				}
				.aq-fleet p {
					margin: 8px 0 0;
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.5;
					color: #a9c3cf;
				}
				.aq-fleet ul {
					list-style: none;
					margin: 0;
					padding: 0;
					display: grid;
					grid-template-columns: repeat(6, minmax(0, 1fr));
					gap: 12px;
				}
				.aq-fleet li {
					text-align: center;
					font-family: ${OP.font};
					font-size: 12px;
					color: #a9c3cf;
				}
				.aq-fleet img {
					display: block;
					width: 100%;
					height: auto;
					transition: transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
				}
				@media (hover: hover) and (prefers-reduced-motion: no-preference) {
					.aq-fleet li:hover img {
						transform: translateY(-8px) rotate(-3deg);
					}
				}
				@media (prefers-reduced-motion: no-preference) {
					.aq-fleet li {
						animation: aq-float 6s ease-in-out infinite;
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.aq-rays {
						animation: none;
					}
					.aq-sea span {
						display: none;
					}
				}
				@media (max-width: 860px) {
					.aq-fleet {
						grid-template-columns: minmax(0, 1fr);
						gap: 20px;
					}
					.aq-fleet ul {
						grid-template-columns: repeat(3, minmax(0, 1fr));
					}
					.aq {
						padding: 120px 0;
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
