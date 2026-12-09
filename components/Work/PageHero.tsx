import React from 'react';

import { OP, useReveal } from '~/components/Operator';

// Cabeçalho comum das páginas de trabalho: eyebrow, título com uma palavra em
// amber e lead em prosa. `aside` ocupa a coluna da direita (cena, painel) e
// desce pra baixo do texto abaixo de 760px.

export function PageHero({
	eyebrow,
	titlePre,
	titleEm,
	lead,
	aside,
	children,
}: {
	eyebrow: React.ReactNode;
	titlePre: string;
	titleEm: string;
	lead: string;
	aside?: React.ReactNode;
	children?: React.ReactNode;
}) {
	const textRef = useReveal({ stagger: 0.08, y: 20 });
	const asideRef = useReveal({ delay: 0.2, y: 24, duration: 0.9 });

	return (
		<header className={`wh ${aside ? 'wh--split' : ''}`}>
			<div ref={textRef} className="wh-copy">
				<div
					style={{
						fontFamily: OP.font,
						fontSize: 13,
						letterSpacing: '.14em',
						color: OP.dim2,
						overflowWrap: 'anywhere',
					}}>
					{eyebrow}
				</div>
				<h1
					style={{
						margin: '20px 0 0',
						fontFamily: OP.font,
						fontStretch: '87.5%',
						fontWeight: 500,
						fontSize: OP.h1,
						lineHeight: 1.02,
						letterSpacing: '-0.03em',
						color: OP.fg,
					}}>
					{titlePre} <span style={{ color: OP.amber }}>{titleEm}</span>
				</h1>
				<p
					style={{
						margin: '24px 0 0',
						maxWidth: 620,
						fontFamily: OP.sans,
						fontSize: 18,
						lineHeight: 1.6,
						color: OP.dim,
					}}>
					{lead}
				</p>
				{children}
			</div>
			{aside && (
				<div ref={asideRef} className="wh-aside">
					{aside}
				</div>
			)}

			<style jsx>{`
				.wh {
					padding: 56px 0 72px;
				}
				.wh--split {
					display: grid;
					grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
					gap: 56px;
					align-items: center;
				}
				.wh-copy,
				.wh-aside {
					min-width: 0;
				}
				@media (max-width: 760px) {
					.wh {
						padding: 24px 0 48px;
					}
					.wh--split {
						grid-template-columns: minmax(0, 1fr);
						gap: 40px;
					}
				}
			`}</style>
		</header>
	);
}
