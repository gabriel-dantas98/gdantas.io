import React from 'react';

import { OP, useReveal } from '~/components/Operator';

export const eyebrow: React.CSSProperties = {
	fontFamily: OP.font,
	fontSize: 13,
	letterSpacing: '.14em',
	color: OP.dim2,
};

// Cabeçalho de cada experimento: eyebrow, título com uma palavra em âmbar
// (opcional) e a linha de contexto.
export function LabSection({
	id,
	label,
	title,
	sub,
	children,
}: {
	id: string;
	label: string;
	title: string;
	sub: string;
	children: React.ReactNode;
}) {
	const ref = useReveal({ stagger: 0.08, y: 20, scroll: true });
	return (
		<section id={id} className="lab-section" style={{ scrollMarginTop: 80 }}>
			<div ref={ref}>
				<div style={eyebrow}>{label}</div>
				<h2
					style={{
						fontFamily: OP.font,
						fontStretch: '75%',
						fontWeight: 600,
						fontSize: 'clamp(30px, 3.6vw, 48px)',
						lineHeight: 1.05,
						letterSpacing: '-0.03em',
						color: OP.fg,
						margin: '16px 0 0',
					}}>
					{title}
				</h2>
				<p
					style={{
						fontFamily: OP.sans,
						fontSize: 17,
						lineHeight: 1.6,
						color: OP.dim,
						maxWidth: 640,
						margin: '14px 0 0',
					}}>
					{sub}
				</p>
				<div style={{ marginTop: 28 }}>{children}</div>
			</div>
			<style jsx>{`
				.lab-section {
					padding: 72px 0;
					border-top: 1px solid ${OP.rule};
				}
				@media (max-width: 760px) {
					.lab-section {
						padding: 56px 0;
					}
				}
			`}</style>
		</section>
	);
}

// Moldura de "janela" dos experimentos: borda, pontinhos e rótulo no canto.
export function Panel({
	tag,
	children,
	style,
}: {
	tag?: React.ReactNode;
	children: React.ReactNode;
	style?: React.CSSProperties;
}) {
	return (
		<div
			style={{
				position: 'relative',
				border: `1px solid ${OP.rule2}`,
				borderRadius: 16,
				background: `radial-gradient(ellipse at 50% 20%, rgba(222,166,39,.06), transparent 60%), ${OP.bg2}`,
				overflow: 'hidden',
				...style,
			}}>
			{tag && (
				<div
					style={{
						position: 'absolute',
						top: 12,
						left: 14,
						zIndex: 2,
						fontFamily: OP.font,
						fontSize: 11,
						letterSpacing: '.12em',
						color: OP.dim2,
						pointerEvents: 'none',
					}}>
					{tag}
				</div>
			)}
			{children}
		</div>
	);
}

export const dotGrid: React.CSSProperties = {
	position: 'absolute',
	inset: 0,
	backgroundImage: `radial-gradient(${OP.dotGrid} 1px, transparent 1px)`,
	backgroundSize: '18px 18px',
	pointerEvents: 'none',
};

export function chipStyle(active: boolean, color: string = OP.amber): React.CSSProperties {
	return {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 8,
		padding: '9px 14px',
		borderRadius: 999,
		border: `1px solid ${active ? color : OP.rule2}`,
		background: active ? `${color}1f` : 'transparent',
		color: active ? OP.fg : OP.dim,
		fontFamily: OP.font,
		fontSize: 13,
		letterSpacing: '0.02em',
		cursor: 'pointer',
		transition: 'border-color .15s, background .15s, color .15s',
		minHeight: 40,
	};
}
