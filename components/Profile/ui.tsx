import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, useReveal } from '~/components/Operator';
import { useI18n, useT, withLocale } from '~/lib/i18n';

// Peças comuns das páginas de perfil (/about, /timeline, /cv):
// cabeçalho de página, cabeçalho de seção, moldura da cena do deck e a trilha
// "próximo" entre as quatro. Mesma linguagem da home v2.

export const eyebrowStyle: React.CSSProperties = {
	fontFamily: OP.font,
	fontSize: 13,
	letterSpacing: '.14em',
	color: OP.dim2,
};

type TitleParts = { lead: string; em: string; tail?: string };

// Pontuação cola na palavra em destaque; o resto ganha espaço.
function joinTail(tail?: string) {
	if (!tail) return '';
	return /^[.,;:!?)]/.test(tail) ? tail : ` ${tail}`;
}

export function ProfileHead({
	eyebrow,
	title,
	lede,
	children,
}: {
	eyebrow: string;
	title: TitleParts;
	lede?: string;
	children?: React.ReactNode;
}) {
	const ref = useReveal({ stagger: 0.08, y: 22 });
	return (
		<header ref={ref as any} style={{ maxWidth: 940, padding: '40px 0 0' }}>
			<div style={eyebrowStyle}>{eyebrow}</div>
			<h1
				style={{
					fontFamily: OP.font,
					fontStretch: '75%',
					fontWeight: 600,
					fontSize: OP.h1,
					lineHeight: 1.02,
					letterSpacing: '-0.03em',
					color: OP.fg,
					margin: '22px 0 0',
				}}>
				{title.lead} <span style={{ color: OP.amber }}>{title.em}</span>
				{joinTail(title.tail)}
			</h1>
			{lede && (
				<p
					style={{
						fontFamily: OP.sans,
						fontSize: 19,
						lineHeight: 1.6,
						color: OP.dim,
						maxWidth: 680,
						margin: '26px 0 0',
					}}>
					{lede}
				</p>
			)}
			{children}
		</header>
	);
}

const PROFILE_PAGES = ['about', 'timeline', 'cv'] as const;
export type ProfilePageId = (typeof PROFILE_PAGES)[number];

/** Fecha cada página de perfil apontando pras outras. */
export function ProfileNext({ from }: { from: ProfilePageId }) {
	const t = useT();
	const { locale } = useI18n();
	const ref = useReveal({ stagger: 0.08, y: 20, scroll: true });
	const k = (key: string) => t(`profileV2.next.${key}`);
	const targets = PROFILE_PAGES.filter((p) => p !== from);

	return (
		<section style={{ padding: '120px 0 96px', borderTop: `1px solid ${OP.rule}`, marginTop: 120 }}>
			<div style={eyebrowStyle}>{k('eyebrow')}</div>
			<div ref={ref} className="profile-next-grid">
				{targets.map((p) => (
					<Link
						key={p}
						href={withLocale(`/${p}`, locale)}
						className="profile-next-card"
						onClick={() => posthog.capture('profile_nav_clicked', { from, to: p })}>
						<span style={{ ...eyebrowStyle, fontSize: 12, color: OP.amber }}>{k(`${p}.cmd`)}</span>
						<span
							style={{
								fontFamily: OP.font,
								fontStretch: '87.5%',
								fontWeight: 600,
								fontSize: 26,
								lineHeight: 1.15,
								letterSpacing: '-0.02em',
								color: OP.fg,
							}}>
							{k(`${p}.title`)}
						</span>
						<span style={{ fontFamily: OP.sans, fontSize: 15, lineHeight: 1.55, color: OP.dim }}>
							{k(`${p}.sub`)}
						</span>
						<span className="profile-next-arrow" aria-hidden>
							→
						</span>
					</Link>
				))}
			</div>
			<style jsx>{`
				.profile-next-grid {
					margin-top: 28px;
					border-top: 1px solid ${OP.rule2};
				}
				.profile-next-grid :global(.profile-next-card) {
					display: grid;
					grid-template-columns: minmax(0, 3fr) minmax(0, 4fr) minmax(0, 5fr) 32px;
					gap: 24px;
					align-items: baseline;
					padding: 28px 8px;
					border-bottom: 1px solid ${OP.rule2};
					text-decoration: none;
					transition: background 0.25s, transform 0.25s;
				}
				.profile-next-grid :global(.profile-next-card:hover),
				.profile-next-grid :global(.profile-next-card:focus-visible) {
					background: ${OP.amberWash};
					transform: translateX(6px);
				}
				.profile-next-grid :global(.profile-next-arrow) {
					font-family: ${OP.font};
					font-size: 20px;
					color: ${OP.dim2};
					text-align: right;
					transition: color 0.2s, transform 0.2s;
				}
				.profile-next-grid :global(.profile-next-card:hover .profile-next-arrow) {
					color: ${OP.amber};
					transform: translateX(4px);
				}
				@media (prefers-reduced-motion: reduce) {
					.profile-next-grid :global(.profile-next-card),
					.profile-next-grid :global(.profile-next-arrow) {
						transition: none;
					}
					.profile-next-grid :global(.profile-next-card:hover) {
						transform: none;
					}
				}
				@media (max-width: 760px) {
					.profile-next-grid :global(.profile-next-card) {
						grid-template-columns: minmax(0, 1fr) 24px;
						gap: 8px;
					}
					.profile-next-grid :global(.profile-next-card > span:nth-child(1)) {
						grid-column: 1 / -1;
					}
					.profile-next-grid :global(.profile-next-card > span:nth-child(3)) {
						grid-column: 1;
					}
					.profile-next-grid :global(.profile-next-arrow) {
						grid-row: 2;
						grid-column: 2;
					}
				}
			`}</style>
		</section>
	);
}

