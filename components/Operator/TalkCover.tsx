import React, { useCallback, useRef, useState } from 'react';

import type { NormalizedPreview } from '~/lib/preview';
import { responsive } from '~/lib/images';
import { autoplaySrc } from '~/lib/preview';
import { CoverAutoplay } from './CoverAutoplay';
import { OP } from './tokens';

// Capa de talk (`/talks/thumbs/<slug>.jpg`). Com `tilt`, a capa inclina na
// direção do mouse e um spotlight segue o cursor. Só mexe em transform e
// opacity, escreve CSS vars direto no elemento (sem re-render) e desliga com
// prefers-reduced-motion ou em toque. Se a imagem quebrar, vira um cartaz
// tipográfico com o nome do evento, pra nunca sobrar um buraco.

export function TalkCover({
	src,
	alt,
	label,
	ratio = '16 / 9',
	sizes = '(max-width: 760px) 100vw, 480px',
	tilt = false,
	eager = false,
	dim = 0,
	className,
	style,
	children,
	autoplay,
}: {
	src?: string;
	alt: string;
	/** Texto do cartaz de fallback (normalmente o evento). */
	label?: string;
	ratio?: string;
	/** Largura em que a capa aparece, pro navegador escolher a variante. */
	sizes?: string;
	tilt?: boolean;
	eager?: boolean;
	/** 0..1: escurece a capa pra texto por cima ficar legível. */
	dim?: number;
	className?: string;
	style?: React.CSSProperties;
	children?: React.ReactNode;
	/** Toca a talk atrás da capa no hover (ou no centro da tela, no toque). */
	autoplay?: { slug: string; preview: NormalizedPreview | null };
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [broken, setBroken] = useState(!src);

	const onMove = useCallback(
		(e: React.PointerEvent<HTMLDivElement>) => {
			if (!tilt || e.pointerType === 'touch') return;
			const el = ref.current;
			if (!el) return;
			const r = el.getBoundingClientRect();
			const x = (e.clientX - r.left) / r.width;
			const y = (e.clientY - r.top) / r.height;
			el.style.setProperty('--ry', `${(x - 0.5) * 12}deg`);
			el.style.setProperty('--rx', `${(0.5 - y) * 9}deg`);
			el.style.setProperty('--mx', `${x * 100}%`);
			el.style.setProperty('--my', `${y * 100}%`);
			el.style.setProperty('--glow', '1');
		},
		[tilt],
	);

	const onLeave = useCallback(() => {
		const el = ref.current;
		if (!el) return;
		el.style.setProperty('--ry', '0deg');
		el.style.setProperty('--rx', '0deg');
		el.style.setProperty('--glow', '0');
	}, []);

	return (
		<div
			ref={ref}
			className={`op-cover${tilt ? ' op-cover-tilt' : ''}${className ? ` ${className}` : ''}`}
			onPointerMove={tilt ? onMove : undefined}
			onPointerLeave={tilt ? onLeave : undefined}
			style={{
				position: 'relative',
				aspectRatio: ratio,
				overflow: 'hidden',
				background: OP.bg3,
				...style,
			}}>
			{!broken && src ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img
					{...responsive(src, sizes)}
					alt={alt}
					loading={eager ? 'eager' : 'lazy'}
					decoding="async"
					onError={() => setBroken(true)}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						objectFit: 'cover',
						display: 'block',
					}}
				/>
			) : (
				<div
					role="img"
					aria-label={alt}
					style={{
						position: 'absolute',
						inset: 0,
						display: 'flex',
						alignItems: 'flex-end',
						padding: '14px 16px',
						backgroundImage: `radial-gradient(${OP.dotGrid} 1px, transparent 1px)`,
						backgroundSize: '14px 14px',
						fontFamily: OP.font,
						fontSize: 'clamp(14px, 2vw, 22px)',
						fontWeight: 600,
						lineHeight: 1.1,
						color: OP.fg,
					}}>
					<span>
						<span style={{ color: OP.amber }}>$ </span>
						{label || alt}
					</span>
				</div>
			)}
			{autoplay && (
				<CoverAutoplay
					host={ref}
					src={autoplaySrc(autoplay.preview)}
					slug={autoplay.slug}
					kind={autoplay.preview?.kind ?? 'none'}
					title={alt || autoplay.slug}
				/>
			)}
			{dim > 0 && (
				<div
					aria-hidden
					style={{
						position: 'absolute',
						inset: 0,
						background: `linear-gradient(180deg, rgba(9,8,13,${dim * 0.35}) 0%, rgba(9,8,13,${dim}) 100%)`,
						pointerEvents: 'none',
					}}
				/>
			)}
			{tilt && <div aria-hidden className="op-cover-glow" />}
			{children}
			<style jsx global>{`
				.op-cover-tilt {
					--rx: 0deg;
					--ry: 0deg;
					--mx: 50%;
					--my: 50%;
					--glow: 0;
					transform: perspective(1000px) rotateX(var(--rx)) rotateY(var(--ry));
					transition: transform 380ms cubic-bezier(0.2, 0.8, 0.2, 1);
					will-change: transform;
				}
				.op-cover-tilt:hover {
					transition-duration: 90ms;
				}
				.op-cover-glow {
					position: absolute;
					inset: 0;
					pointer-events: none;
					opacity: var(--glow);
					transition: opacity 300ms ease;
					background: radial-gradient(
						520px circle at var(--mx) var(--my),
						rgba(240, 195, 90, 0.16),
						transparent 45%
					);
				}
				.op-cover:has(.op-cover-kb) img {
					animation: op-cover-kb 9s ease-out forwards;
				}
				@keyframes op-cover-kb {
					to {
						transform: scale(1.12) translate(-2%, -1.5%);
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.op-cover-tilt {
						transform: none !important;
					}
					.op-cover-glow {
						display: none;
					}
				}
			`}</style>
		</div>
	);
}
