import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP } from './tokens';
import { useUtcClock } from './hooks';
import { MobileMenuDrawer } from './MobileMenuDrawer';
import { LangSwitcher } from './LangSwitcher';
import { useI18n, withLocale } from '~/lib/i18n';

interface NavLink {
	labelKey: string;
	href: string;
}

// A barra mostra só os destinos principais. O resto (home, carreira, cv,
// sidequests) fica no drawer e no mapa do rodapé.
const PRIMARY = ['/about', '/talks', '/projects', '/writing', '/lab'];

export const NAV_LINKS: NavLink[] = [
	{ labelKey: 'nav.about', href: '/about' },
	{ labelKey: 'nav.career', href: '/timeline' },
	{ labelKey: 'nav.cv', href: '/cv' },
	{ labelKey: 'nav.talks', href: '/talks' },
	{ labelKey: 'nav.projects', href: '/projects' },
	{ labelKey: 'nav.sidequests', href: '/sidequests' },
	{ labelKey: 'nav.writing', href: '/writing' },
	{ labelKey: 'nav.lab', href: '/lab' },
];

// Redes no topo, só ícone. Mesmo evento do bloco de contato, com `source`
// pra separar no insight.
const SOCIALS = [
	{
		label: 'github',
		url: 'https://github.com/gabriel-dantas98',
		d: 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z',
	},
	{
		label: 'linkedin',
		url: 'https://www.linkedin.com/in/gabrieldantasg/',
		d: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
	},
	{
		label: 'medium',
		url: 'https://medium.com/@_gdantas',
		d: 'M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12Zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42ZM24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12Z',
	},
];

function SocialLinks() {
	return (
		<span className="op-social">
			{SOCIALS.map((s) => (
				<a
					key={s.label}
					href={s.url}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={s.label}
					title={s.label}
					onClick={() => posthog.capture('contact_link_clicked', { label: s.label, source: 'header' })}>
					<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
						<path d={s.d} fill="currentColor" />
					</svg>
				</a>
			))}
			<style jsx>{`
				.op-social {
					display: inline-flex;
					align-items: center;
					gap: 8px;
				}
				.op-social :global(a) {
					display: inline-grid;
					place-items: center;
					width: 44px;
					height: 44px;
					border-radius: 999px;
					color: ${OP.dim};
					transition: color 0.15s, background 0.15s;
				}
				.op-social :global(a):hover,
				.op-social :global(a):focus-visible {
					color: ${OP.amber};
					background: rgba(244, 242, 248, 0.07);
				}
			`}</style>
		</span>
	);
}

const COLLAPSE_AT = 1180;
const HEADER_H = 57;

// Barra de progresso do scroll, igual à da home v2. Listener passivo + rAF,
// sem GSAP: a moldura não pode depender do loader pra funcionar.
function ScrollProgress() {
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		let frame = 0;
		const update = () => {
			frame = 0;
			const el = ref.current;
			if (!el) return;
			const max = document.documentElement.scrollHeight - window.innerHeight;
			const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
			el.style.transform = `scaleX(${p})`;
		};
		const onScroll = () => {
			if (!frame) frame = window.requestAnimationFrame(update);
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			if (frame) window.cancelAnimationFrame(frame);
		};
	}, []);
	return (
		<div
			ref={ref}
			aria-hidden
			style={{
				position: 'fixed',
				top: 0,
				left: 0,
				right: 0,
				height: 2,
				background: OP.amber,
				transformOrigin: '0 50%',
				transform: 'scaleX(0)',
				zIndex: 50,
				boxShadow: `0 0 12px ${OP.amber}88`,
				pointerEvents: 'none',
			}}
		/>
	);
}

function trackNavigation(href: string) {
	posthog.capture('link_clicked', { link_type: 'navigation', link_url: href });
}

export function OperatorHeader({ active }: { active?: string }) {
	const clock = useUtcClock();
	const { locale, t } = useI18n();
	const links = NAV_LINKS.map((l) => ({
		label: t(l.labelKey),
		href: withLocale(l.href, locale),
		canonicalHref: l.href,
	}));
	const home = withLocale('/', locale);
	const contact = `${home}#contato`;
	const drawerItems = [
		{ label: t('nav.home'), href: home },
		...links,
		{ label: t('nav.contact'), href: contact },
	];

	return (
		<>
			<ScrollProgress />
			<header className="op-header">
				<div className="op-header-inner">
					<div className="op-header-meta">
						<span aria-hidden className="op-header-dots">
							<span className="op-dot" style={{ background: OP.pager }} />
							<span className="op-dot" style={{ background: OP.amber }} />
							<span className="op-dot" style={{ background: OP.ok }} />
						</span>
						<Link
							href={home}
							className="op-header-home"
							onClick={() => trackNavigation(home)}>
							<span className="op-tty">tty/0 · </span>gdantas.io
						</Link>
						<span className="op-header-region">
							<span style={{ color: OP.dim2 }}>·</span> sa-east-1
						</span>
						<span className="op-header-clock" suppressHydrationWarning>
							<span style={{ color: OP.dim2 }}>·</span> {clock || '—'}
						</span>
					</div>

					<nav className="op-nav-desktop" aria-label={t('nav.main')}>
						{links.filter((l) => PRIMARY.includes(l.canonicalHref)).map((l) => {
							const isActive = active === l.canonicalHref;
							return (
								<Link
									key={l.href}
									href={l.href}
									onClick={() => trackNavigation(l.href)}
									aria-current={isActive ? 'page' : undefined}
									className={`op-nav-link${isActive ? ' is-active' : ''}`}>
									<span aria-hidden className="op-nav-caret">
										{isActive ? '▸' : '›'}
									</span>
									{l.label}
								</Link>
							);
						})}
					</nav>

					<div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
						<span className="op-header-social">
							<SocialLinks />
						</span>
						<Link href={contact} className="op-contact" onClick={() => trackNavigation(contact)}>
							{t('nav.contact')}
						</Link>
						<span className="op-lang-desktop">
							<LangSwitcher />
						</span>
						<MobileMenuDrawer
							items={drawerItems}
							active={active && withLocale(active, locale)}
							onNavigate={trackNavigation}
							collapseAt={COLLAPSE_AT}>
							<SocialLinks />
						</MobileMenuDrawer>
					</div>
				</div>
			</header>

			<style jsx global>{`
				.op-header {
					position: sticky;
					top: 0;
					z-index: 20;
					background: ${OP.headerGlass};
					backdrop-filter: blur(14px) saturate(140%);
					-webkit-backdrop-filter: blur(14px) saturate(140%);
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim};
				}
				.op-header-inner {
					display: flex;
					align-items: center;
					justify-content: space-between;
					gap: 20px;
					height: ${HEADER_H - 1}px;
					margin: 0 auto;
					padding: 0 28px;
				}
				.op-header-meta {
					flex-shrink: 0;
					display: flex;
					align-items: center;
					gap: 14px;
					min-width: 0;
					white-space: nowrap;
					font-size: 12px;
				}
				.op-header-dots {
					display: flex;
					gap: 7px;
					flex-shrink: 0;
				}
				.op-dot {
					width: 10px;
					height: 10px;
					border-radius: 99px;
					display: block;
				}
				.op-header-home {
					display: inline-flex;
					align-items: center;
					min-height: 44px;
					color: ${OP.fg};
					text-decoration: none;
					letter-spacing: 0.06em;
				}
				.op-tty { margin-right: 0.6em; }
				.op-header-home:hover {
					color: ${OP.amber};
				}
				.op-header-clock {
					color: ${OP.ok};
				}
				.op-header-region {
					color: ${OP.dim};
				}
				.op-nav-desktop {
					display: flex;
					align-items: center;
					gap: 2px;
					min-width: 0;
					font-stretch: 75%;
				}
				.op-nav-link {
					display: inline-flex;
					align-items: center;
					gap: 6px;
					padding: 0 11px;
					min-height: 44px;
					border-radius: 999px;
					color: ${OP.dim};
					text-decoration: none;
					letter-spacing: 0.02em;
					white-space: nowrap;
					transition: color 0.15s, background 0.15s;
				}
				.op-nav-caret {
					color: ${OP.amber};
				}
				.op-nav-link:hover,
				.op-nav-link:focus-visible {
					color: ${OP.amber};
				}
				.op-nav-link.is-active {
					color: ${OP.amber};
					background: rgba(244, 242, 248, 0.07);
					box-shadow: inset 0 0 0 1px ${OP.rule2};
				}
				.op-contact {
					display: inline-flex;
					align-items: center;
					min-height: 44px;
					padding: 0 16px;
					border: 1px solid ${OP.amberLine};
					border-radius: 999px;
					color: ${OP.amberHi};
					text-decoration: none;
					white-space: nowrap;
					transition: background 0.15s, color 0.15s;
				}
				.op-contact:hover,
				.op-contact:focus-visible {
					background: ${OP.amber};
					color: ${OP.bg};
				}
				@media (max-width: 1500px) {
					.op-header-clock {
						display: none;
					}
				}
				@media (max-width: 1320px) {
					.op-header-region {
						display: none;
					}
				}
				@media (max-width: ${COLLAPSE_AT}px) {
					.op-nav-desktop,
					.op-contact,
					.op-header-social {
						display: none !important;
					}
				}
				@media (max-width: 760px) {
					.op-header-inner {
						padding: 0 16px;
						gap: 12px;
					}
				}
				@media (max-width: 560px) {
					.op-header-dots,
					.op-tty {
						display: none;
					}
				}
			`}</style>
		</>
	);
}
