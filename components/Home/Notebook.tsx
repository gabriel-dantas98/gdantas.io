import React from 'react';

// Direto dos tokens: o splash está no _app e o barrel levaria o DS inteiro junto.
import { OP } from '~/components/Operator/tokens';

// Notebook em CSS 3D, no traço blocado dos agentes (faces chapadas, aresta de
// tinta). Sem three: aparece no primeiro frame, então serve tanto pro hero
// quanto pra tela de loading. A tela (children) é DOM de verdade.
//
// Geometria: o eixo da dobradiça fica na base da tampa. A tampa gira em X a
// partir dali (aberta ≈ 12°, fechada = -90°, deitada sobre o teclado); o tampo
// do teclado sai da dobradiça em direção a quem olha.

export const NB_INK = '#0d0c12';

export function Notebook({
	width,
	open = true,
	children,
	className,
	style,
	tilt = true,
	...rest
}: {
	width: number | string;
	open?: boolean;
	children?: React.ReactNode;
	className?: string;
	style?: React.CSSProperties;
	/** Ângulo de câmera 3/4. Sem tilt fica de frente (útil no loading). */
	tilt?: boolean;
} & React.HTMLAttributes<HTMLDivElement>) {
	const w = typeof width === 'number' ? `${width}px` : width;
	return (
		<div
			className={`nb ${className ?? ''}`}
			style={{ ['--w' as string]: w, ...style }}
			{...rest}>
			<div className={`nb-rig ${tilt ? 'nb-rig--tilt' : ''}`}>
				<div className={`nb-lid ${open ? 'nb-lid--open' : ''}`}>
					<div className="nb-lid-front">
						<div className="nb-screen">{children}</div>
						<span className="nb-cam" />
					</div>
					<div className="nb-lid-back">
						<span className="nb-sticker">$_</span>
					</div>
				</div>
				<div className="nb-deck">
					<div className="nb-keys" />
					<div className="nb-pad" />
					<div className="nb-front" />
					<div className="nb-side" />
				</div>
				<div className="nb-shadow" />
			</div>

			<style jsx>{`
				.nb {
					--h: calc(var(--w) * 0.62);
					--d: calc(var(--w) * 0.6);
					--t: calc(var(--w) * 0.04);
					position: relative;
					width: var(--w);
					height: calc(var(--h) + var(--d) * 0.78);
					perspective: calc(var(--w) * 3.2);
					perspective-origin: 50% 20%;
				}
				.nb-rig {
					position: absolute;
					inset: 0;
					transform-style: preserve-3d;
					transform: rotateX(-14deg);
					transition: transform 0.9s cubic-bezier(0.16, 1, 0.3, 1);
				}
				.nb-rig--tilt {
					transform: rotateX(-16deg) rotateY(-24deg);
				}
				.nb-lid {
					position: absolute;
					left: 0;
					top: 0;
					width: var(--w);
					height: var(--h);
					transform-origin: 50% 100%;
					transform-style: preserve-3d;
					transform: rotateX(-90deg);
					transition: transform 1.1s cubic-bezier(0.34, 1.3, 0.5, 1);
				}
				.nb-lid--open {
					transform: rotateX(10deg);
				}
				.nb-lid-front,
				.nb-lid-back {
					position: absolute;
					inset: 0;
					backface-visibility: hidden;
					-webkit-backface-visibility: hidden;
					border: 2px solid ${NB_INK};
					border-radius: calc(var(--w) * 0.018);
				}
				.nb-lid-front {
					background: #1c1a24;
					padding: calc(var(--w) * 0.03) calc(var(--w) * 0.03) calc(var(--w) * 0.045);
					box-shadow: inset 0 0 0 2px #2c2936;
				}
				.nb-screen {
					position: relative;
					width: 100%;
					height: 100%;
					overflow: hidden;
					background: ${OP.bg};
					border: 1px solid ${NB_INK};
					background-image: linear-gradient(rgba(244, 242, 248, 0.025) 50%, transparent 50%);
					background-size: 100% 3px;
				}
				.nb-cam {
					position: absolute;
					left: 50%;
					top: calc(var(--w) * 0.012);
					width: calc(var(--w) * 0.01);
					height: calc(var(--w) * 0.01);
					margin-left: calc(var(--w) * -0.005);
					border-radius: 50%;
					background: #3a3646;
				}
				.nb-lid-back {
					transform: rotateY(180deg);
					background: #2a2733;
					display: grid;
					place-items: center;
				}
				.nb-sticker {
					font-family: ${OP.font};
					font-weight: 700;
					font-size: calc(var(--w) * 0.08);
					color: ${OP.amber};
					padding: 0.1em 0.3em;
					border: 2px solid ${OP.amber};
					border-radius: 6px;
				}
				.nb-deck {
					position: absolute;
					left: 0;
					top: var(--h);
					width: var(--w);
					height: var(--d);
					transform-origin: 50% 0;
					transform: rotateX(90deg);
					transform-style: preserve-3d;
					border: 2px solid ${NB_INK};
					border-radius: calc(var(--w) * 0.018);
				}
				/* O Chromium pode recortar o fundo do próprio plano em preserve-3d. */
				.nb-deck::before {
					content: '';
					position: absolute;
					inset: 0;
					background: #2a2733;
					border-radius: inherit;
				}
				.nb-keys {
					position: absolute;
					left: 7%;
					right: 7%;
					top: 9%;
					height: 46%;
					background-color: #17151d;
					background-image: linear-gradient(90deg, #2a2733 2px, transparent 2px),
						linear-gradient(#2a2733 2px, transparent 2px);
					background-size: calc(100% / 14) calc(100% / 5);
					border: 2px solid ${NB_INK};
				}
				.nb-pad {
					position: absolute;
					left: 36%;
					right: 36%;
					top: 62%;
					height: 28%;
					background: #23202c;
					border: 2px solid ${NB_INK};
					border-radius: 4px;
				}
				.nb-front {
					position: absolute;
					left: -2px;
					right: -2px;
					top: 100%;
					height: var(--t);
					transform-origin: 50% 0;
					transform: rotateX(-90deg);
					background: #1b1922;
					border: 2px solid ${NB_INK};
					box-shadow: inset 0 2px 0 ${OP.amber};
				}
				.nb-side {
					position: absolute;
					top: -2px;
					bottom: -2px;
					left: 100%;
					width: var(--t);
					transform-origin: 0 50%;
					transform: rotateY(90deg);
					background: #15131b;
					border: 2px solid ${NB_INK};
				}
				.nb-shadow {
					position: absolute;
					left: 6%;
					right: 6%;
					top: calc(var(--h) + var(--d) * 0.1);
					height: calc(var(--d) * 0.5);
					background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.55), transparent 70%);
					transform: translateZ(calc(var(--d) * -0.2)) rotateX(90deg);
					filter: blur(6px);
					pointer-events: none;
				}
				@media (prefers-reduced-motion: reduce) {
					.nb-rig,
					.nb-lid {
						transition: none;
					}
				}
			`}</style>
		</div>
	);
}
