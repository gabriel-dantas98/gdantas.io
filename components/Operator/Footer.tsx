import React from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP } from './tokens';
import { Prompt } from './primitives';
import { useUptime } from './hooks';
import { NAV_LINKS } from './Header';
import { useI18n, useT, withLocale } from '~/lib/i18n';

interface ContactLink {
	url: string;
	label: string;
}

const CONTACTS: ContactLink[] = [
	{ url: 'https://www.linkedin.com/in/gabrieldantasg/', label: 'linkedin/gabrieldantasg' },
	{ url: 'https://github.com/gabriel-dantas98', label: 'github/gabriel-dantas98' },
	{ url: 'https://medium.com/@_gdantas', label: 'medium/@_gdantas' },
];

// Mesmo bloco de contato que fecha a home v2, agora em todas as páginas
// internas. O evento é o mesmo (contact_link_clicked) pra somar no insight.
export function OperatorFooter() {
	const t = useT();
	const { locale } = useI18n();
	const uptime = useUptime();
	return (
		<footer className="op-footer">
			<div className="op-footer-inner">
				<div>
					<div style={{ fontSize: 13, color: OP.dim }}>
						<Prompt path="~">{t('footer.prompt')}</Prompt>
					</div>
					<div
						style={{
							fontSize: OP.h2,
							fontWeight: 500,
							letterSpacing: '-0.025em',
							marginTop: 14,
							color: OP.fg,
						}}>
						— <span style={{ color: OP.amber }}>gd</span>
					</div>
					<div style={{ fontSize: 13, color: OP.dim, marginTop: 8 }}>{t('footer.baseValue')}</div>
				</div>
				<nav className="op-footer-map" aria-label={t('footer.map')}>
					{NAV_LINKS.map((l) => (
						<Link
							key={l.href}
							href={withLocale(l.href, locale)}
							onClick={() =>
								posthog.capture('link_clicked', {
									link_type: 'footer',
									link_url: withLocale(l.href, locale),
								})
							}>
							{t(l.labelKey)}
						</Link>
					))}
				</nav>
				<div className="op-footer-contacts">
					<div style={{ color: OP.dim2, letterSpacing: '.14em', fontSize: 12 }}>
						{t('footer.contactLabel')}
					</div>
					{CONTACTS.map((c) => (
						<a
							key={c.url}
							href={c.url}
							target="_blank"
							rel="noreferrer noopener"
							className="op-footer-link"
							onClick={() => posthog.capture('contact_link_clicked', { label: c.label })}>
							{c.label} <span aria-hidden>↗</span>
						</a>
					))}
				</div>
			</div>
			<div className="op-footer-strip">
				{/* lema do primeiro time de plataforma dele; não se traduz */}
				<span>
					<span style={{ color: OP.dim2 }}># </span>
					<span style={{ color: OP.amber }}>So Others May Live</span>
				</span>
				<Link
					href={withLocale('/agents', locale)}
					className="op-footer-agents"
					onClick={() => posthog.capture('footer_agents_clicked', {})}>
					<span style={{ color: OP.dim2 }}>$ </span>
					{t('footer.agents')} <span aria-hidden>→</span>
				</Link>
				<span suppressHydrationWarning>
					uptime {uptime || '—'} <span style={{ color: OP.dim2 }}>·</span> sa-east-1{' '}
					<span style={{ color: OP.dim2 }}>·</span> <span style={{ color: OP.ok }}>● healthy</span>
				</span>
			</div>
			<style jsx>{`
				.op-footer {
					padding-top: 120px;
					background: ${OP.bg};
					font-family: ${OP.font};
					color: ${OP.dim};
				}
				.op-footer-inner {
					max-width: 1200px;
					margin: 0 auto;
					padding: 48px 28px 40px;
					border-top: 1px solid ${OP.rule};
					display: grid;
					grid-template-columns: 1fr auto auto;
					gap: 32px 72px;
					align-items: end;
				}
				.op-footer-strip {
					max-width: 1200px;
					margin: 0 auto;
					padding: 16px 28px 28px;
					border-top: 1px dashed ${OP.rule};
					display: flex;
					flex-wrap: wrap;
					justify-content: space-between;
					gap: 8px 24px;
					font-size: 12px;
					letter-spacing: 0.04em;
				}
				.op-footer-strip :global(.op-footer-agents) {
					color: ${OP.dim};
					text-decoration: none;
				}
				.op-footer-strip :global(.op-footer-agents:hover),
				.op-footer-strip :global(.op-footer-agents:focus-visible) {
					color: ${OP.amber};
				}
				.op-footer-map {
					display: grid;
					grid-template-columns: repeat(2, auto);
					gap: 0 32px;
					font-size: 14px;
				}
				.op-footer-map :global(a) {
					color: ${OP.dim};
					text-decoration: none;
					padding: 6px 0;
				}
				.op-footer-map :global(a:hover),
				.op-footer-map :global(a:focus-visible) {
					color: ${OP.amber};
				}
				.op-footer-contacts {
					display: flex;
					flex-direction: column;
					align-items: flex-end;
					gap: 2px;
					font-size: 14px;
				}
				.op-footer-link {
					color: ${OP.fg};
					text-decoration: none;
					padding: 6px 0;
					transition: color 0.15s;
				}
				.op-footer-link:hover,
				.op-footer-link:focus-visible {
					color: ${OP.amber};
				}
				@media (max-width: 760px) {
					.op-footer {
						padding-top: 80px;
					}
					.op-footer-inner {
						grid-template-columns: minmax(0, 1fr);
						padding: 40px 28px 48px;
					}
					.op-footer-contacts {
						align-items: flex-start;
					}
				}
			`}</style>
		</footer>
	);
}
