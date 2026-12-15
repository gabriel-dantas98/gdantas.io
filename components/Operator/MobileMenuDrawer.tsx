import React, { useEffect, useRef, useState } from 'react';
import { Dialog } from '@headlessui/react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import posthog from 'posthog-js';

import { fontVars } from '~/lib/fonts';
import { useI18n } from '~/lib/i18n';
import { OP } from './tokens';
import { LangSwitcher } from './LangSwitcher';

interface MobileMenuDrawerProps {
	items: { label: string; href: string }[];
	active?: string;
	collapseAt: number;
	onNavigate: (href: string) => void;
	children: React.ReactNode;
}

export function MobileMenuDrawer({
	items,
	active,
	collapseAt,
	onNavigate,
	children,
}: MobileMenuDrawerProps) {
	const { events } = useRouter();
	const { t, locale } = useI18n();
	const [open, setOpen] = useState(false);
	const closeRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		if (!open) return;
		const close = () => setOpen(false);
		const media = window.matchMedia(`(max-width: ${collapseAt}px)`);
		media.addEventListener('change', close);
		events.on('routeChangeComplete', close);
		return () => {
			media.removeEventListener('change', close);
			events.off('routeChangeComplete', close);
		};
	}, [open, events, collapseAt]);

	function toggle(next: boolean) {
		posthog.capture('cta_clicked', { cta: next ? 'menu_open' : 'menu_close', locale });
		setOpen(next);
	}

	return (
		<>
			<button
				type="button"
				className="op-menu-toggle op-nav-burger"
				aria-label={t('nav.openMenu')}
				aria-haspopup="dialog"
				aria-expanded={open}
				onClick={() => toggle(true)}>
				[ ≡ ]
			</button>
			{/* O Dialog cuida do foco, Esc e bloqueio de rolagem. O portal precisa das fontes. */}
			<Dialog
				open={open}
				onClose={setOpen}
				initialFocus={closeRef}
				className={fontVars}
				aria-label={t('nav.main')}
				style={{ position: 'fixed', inset: 0, zIndex: 60, background: OP.bg, overflowY: 'auto' }}>
				<Dialog.Panel className="op-menu-panel">
					<div className="op-menu-bar">
						<span style={{ marginRight: 'auto', color: OP.dim }}>$ ls ~/</span>
						<LangSwitcher />
						<button
							ref={closeRef}
							type="button"
							className="op-menu-toggle"
							aria-label={t('nav.closeMenu')}
							onClick={() => toggle(false)}>
							[ × ]
						</button>
					</div>
					<nav aria-label={t('nav.main')}>
						{items.map(({ href, label }) => (
							<Link
								key={href}
								href={href}
								aria-current={active === href ? 'page' : undefined}
								onClick={() => {
									onNavigate(href);
									setOpen(false);
								}}>
								<span aria-hidden>{active === href ? '▸' : '›'}</span>
								{label}
							</Link>
						))}
					</nav>
					<div style={{ marginTop: 16 }}>{children}</div>
				</Dialog.Panel>
			</Dialog>
			<style jsx global>{`
				.op-menu-toggle {
					min-width: 52px;
					min-height: 44px;
					border-radius: 999px;
					border: 1px solid ${OP.rule2};
					background: transparent;
					color: ${OP.amber};
					font: 13px ${OP.font};
					cursor: pointer;
				}
				.op-nav-burger { display: none; }
				@media (max-width: ${collapseAt}px) {
					.op-nav-burger { display: block; }
				}
				.op-menu-panel {
					max-width: 640px;
					margin: auto;
					padding: 0 16px max(24px, env(safe-area-inset-bottom));
					font: 13px ${OP.font};
				}
				.op-menu-bar {
					position: sticky;
					top: 0;
					display: flex;
					align-items: center;
					gap: 12px;
					min-height: 56px;
					background: ${OP.bg};
				}
				.op-menu-panel nav a {
					display: flex;
					gap: 12px;
					align-items: center;
					min-height: 54px;
					padding: 0 8px;
					border-bottom: 1px solid ${OP.rule};
					font-size: 18px;
					color: ${OP.dim};
					text-decoration: none;
					scroll-margin-top: 64px;
				}
				.op-menu-panel nav a span { color: ${OP.amber}; }
				.op-menu-panel nav a[aria-current], .op-menu-panel nav a:hover { color: ${OP.fg}; }
				.op-menu-panel :focus-visible, .op-header :focus-visible {
					outline: 2px solid ${OP.amber};
					outline-offset: 2px;
				}
			`}</style>
		</>
	);
}
