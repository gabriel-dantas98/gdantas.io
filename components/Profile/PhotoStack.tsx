import React, { useState } from 'react';
import posthog from 'posthog-js';

import { OP } from '~/components/Operator';
import { responsive } from '~/lib/images';

// Pilha de fotos (polaroids fora de esquadro). Clique ou Enter manda a de cima
// pro fundo. Fotos em public/photos/events/.

export type StackPhoto = { file: string; caption: string; alt: string; position?: string };

const TILT = [-4, 3, -1.5, 5, -6];

export function PhotoStack({ photos, hint, label }: { photos: StackPhoto[]; hint: string; label: string }) {
	const [order, setOrder] = useState(() => photos.map((_, i) => i));
	const top = photos[order[0]];

	const cycle = () => {
		const next = [...order.slice(1), order[0]];
		setOrder(next);
		posthog.capture('about_photo_cycled', { photo: photos[next[0]].file });
	};

	return (
		<div className="photo-stack-wrap">
			<button type="button" className="photo-stack" onClick={cycle} aria-label={`${label}: ${top.caption}`}>
				{order
					.slice(0, 4)
					.reverse()
					.map((idx, depth, arr) => {
						const p = photos[idx];
						const pos = arr.length - 1 - depth; // 0 = topo
						return (
							<span
								key={p.file}
								className="photo-card"
								style={{
									zIndex: 10 - pos,
									transform: `translate(${pos * 10}px, ${pos * 8}px) rotate(${TILT[(idx + pos) % TILT.length]}deg)`,
									opacity: pos > 2 ? 0 : 1,
								}}>
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img
									// O LCP do /about é uma das três visíveis (girada, a de trás
									// tem a caixa maior), então nenhuma delas espera. O React 18
									// só repassa fetchpriority em minúsculas.
									{...(pos > 2 ? {} : { fetchpriority: 'high' })}
									{...responsive(
										`/photos/events/${p.file}.jpg`,
										'(max-width: 476px) calc(100vw - 80px), 396px',
									)}
									alt={pos === 0 ? p.alt : ''}
									loading={pos > 2 ? 'lazy' : 'eager'}
									style={{ objectPosition: p.position || 'center' }}
								/>
								<span className="photo-cap">{p.caption}</span>
							</span>
						);
					})}
			</button>
			<div
				style={{
					display: 'flex',
					justifyContent: 'space-between',
					fontFamily: OP.font,
					fontSize: 11,
					letterSpacing: '.14em',
					color: OP.dim2,
					marginTop: 52,
				}}>
				<span>{hint}</span>
				<span>
					{String(order[0] + 1).padStart(2, '0')}/{String(photos.length).padStart(2, '0')}
				</span>
			</div>

			<style jsx>{`
				.photo-stack-wrap {
					width: 100%;
					max-width: 420px;
					margin: 0 auto;
				}
				.photo-stack {
					position: relative;
					display: block;
					width: 100%;
					aspect-ratio: 4 / 5;
					padding: 0;
					border: 0;
					background: none;
					cursor: pointer;
				}
				.photo-stack:focus-visible {
					outline: 2px solid ${OP.amber};
					outline-offset: 10px;
					border-radius: 6px;
				}
				.photo-card {
					position: absolute;
					inset: 0;
					display: flex;
					flex-direction: column;
					padding: 10px 10px 0;
					background: #fbf6ee;
					border: 2px solid #1d1b19;
					border-radius: 6px;
					box-shadow: 6px 6px 0 #1d1b19;
					transition: transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.3s;
				}
				.photo-card img {
					flex: 1;
					min-height: 0;
					width: 100%;
					object-fit: cover;
					border-radius: 3px;
					display: block;
				}
				.photo-cap {
					font-family: ${OP.font};
					font-size: 12px;
					font-weight: 600;
					letter-spacing: 0.04em;
					color: #1d1b19;
					padding: 10px 2px 12px;
					text-align: left;
					white-space: nowrap;
					overflow: hidden;
					text-overflow: ellipsis;
				}
				.photo-stack:hover .photo-card:last-child {
					transform: translate(-4px, -6px) rotate(-2deg) !important;
				}
				@media (prefers-reduced-motion: reduce) {
					.photo-card {
						transition: none;
					}
				}
			`}</style>
		</div>
	);
}
