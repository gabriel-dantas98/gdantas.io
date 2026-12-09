import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/router';

import { OP } from './tokens';
import { LangSwitcher } from './LangSwitcher';

interface NavItem {
	label: string;
	href: string;
}

interface MobileMenuDrawerProps {
	items: NavItem[];
	active?: string;
	/** offset do topo do drawer (px) — deixa o header sticky visível acima dele */
	topOffset?: number;
	/** largura (px) a partir da qual o burger aparece. Tem que bater com o
	 *  ponto em que quem monta o drawer esconde a nav desktop. */
	collapseAt?: number;
}

// Burger + drawer em tela cheia. O overlay vai via Portal pro document.body
// porque o <header> tem backdrop-filter, que vira containing block pra
// position:fixed — sem portal o drawer fica preso na altura do header.
export function MobileMenuDrawer({
	items,
	active,
	topOffset = 57,
	collapseAt = 900,
}: MobileMenuDrawerProps) {
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	useEffect(() => {
		const close = () => setOpen(false);
		router.events.on('routeChangeComplete', close);
		return () => router.events.off('routeChangeComplete', close);
	}, [router.events]);

	useEffect(() => {
		if (!open) return;
		document.body.style.overflow = 'hidden';
		const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
		window.addEventListener('keydown', onKey);
		return () => {
			document.body.style.overflow = '';
			window.removeEventListener('keydown', onKey);
		};
	}, [open]);

	const overlay = open ? (
		<div
			role="dialog"
			aria-modal="true"
			style={{
				position: 'fixed',
				top: topOffset,
				left: 0,
				right: 0,
				bottom: 0,
				background: 'rgba(9,8,13,0.97)',
				backdropFilter: 'blur(10px)',
				WebkitBackdropFilter: 'blur(10px)',
				zIndex: 30,
				padding: '20px 20px 40px',
				overflowY: 'auto',
				fontFamily: OP.font,
			}}>
			<div
				style={{
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					marginBottom: 12,
					fontSize: 12,
					letterSpacing: '.14em',
					color: OP.dim2,
				}}>
				<span>$ ls ~/</span>
				<LangSwitcher />
			</div>
			<nav style={{ display: 'flex', flexDirection: 'column' }}>
				{items.map((l) => {
					const isActive = active === l.href;
					return (
						<Link
							key={l.href}
							href={l.href}
							aria-current={isActive ? 'page' : undefined}
							onClick={() => setOpen(false)}
							style={{
								color: isActive ? OP.fg : OP.dim,
								background: isActive ? 'rgba(244,242,248,0.05)' : 'transparent',
								textDecoration: 'none',
								fontSize: 20,
								letterSpacing: '0.02em',
								padding: '15px 8px',
								borderBottom: `1px solid ${OP.rule}`,
								display: 'flex',
								alignItems: 'center',
								gap: 12,
							}}>
							<span aria-hidden style={{ color: OP.amber, width: 14 }}>
								{isActive ? '▸' : '›'}
							</span>
							{l.label}
						</Link>
					);
				})}
			</nav>
		</div>
	) : null;

	return (
		<>
			<button
				type="button"
				aria-label={open ? 'Fechar menu' : 'Abrir menu'}
				aria-expanded={open}
				onClick={() => setOpen((v) => !v)}
				className="op-nav-burger"
				style={{
					display: 'none',
					background: open ? OP.amberWash : 'transparent',
					border: `1px solid ${open ? OP.amberLine : OP.rule2}`,
					borderRadius: 999,
					color: OP.amber,
					fontFamily: OP.font,
					fontSize: 13,
					padding: '7px 14px',
					letterSpacing: '0.08em',
					cursor: 'pointer',
					flexShrink: 0,
				}}>
				{open ? '[ × ]' : '[ ≡ ]'}
			</button>
			{mounted && overlay && createPortal(overlay, document.body)}
			{/* CSS responsivo viaja com o componente: vale pra moldura das
			   páginas internas e pra topbar bespoke da home. */}
			<style jsx global>{`
				@media (max-width: ${collapseAt}px) {
					.op-nav-burger {
						display: inline-block !important;
					}
				}
			`}</style>
		</>
	);
}
