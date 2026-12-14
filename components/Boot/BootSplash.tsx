import React, { useCallback, useEffect, useRef } from 'react';
import posthog from 'posthog-js';

import { OP } from '~/components/Operator/tokens';
import { Cursor, Prompt } from '~/components/Operator/primitives';
import { useI18n } from '~/lib/i18n';

// A marca em _document aparece antes da hidratação. O diálogo assume o foco
// e só então começam a digitação e a contagem para abrir a plataforma.
const WAIT_MS = 3000;
const WORDMARK = ` █████╗ ██████╗  █████╗ ███╗  ██╗████████╗ █████╗ ███████╗
██╔═══╝ ██╔══██╗██╔══██╗████╗ ██║╚══██╔══╝██╔══██╗██╔════╝
██║ ███╗██║  ██║███████║██╔██╗██║   ██║   ███████║███████╗
██║  ██║██║  ██║██╔══██║██║╚████║   ██║   ██╔══██║╚════██║
╚█████╔╝██████╔╝██║  ██║██║ ╚███║   ██║   ██║  ██║███████║
 ╚════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚══╝   ╚═╝   ╚═╝  ╚═╝╚══════╝`;

export function BootSplash() {
	const { locale, t } = useI18n();
	const dialog = useRef<HTMLDialogElement>(null);
	const leaving = useRef(false);

	const enter = useCallback((via: 'keyboard' | 'click' | 'auto') => {
		const el = dialog.current;
		if (!el?.open || leaving.current) return;
		leaving.current = true;
		if (via !== 'auto') posthog.capture('cta_clicked', { cta: 'terminal_enter', via, locale });
		try {
			sessionStorage.setItem('gdantas:entered', '1');
		} catch {
			// O acesso ao armazenamento pode mudar durante a visita.
		}

		const finish = () => {
			el.close();
			delete document.documentElement.dataset.boot;
		};
		const screen = document.querySelector('[data-hero-notebook] .nb-screen')?.getBoundingClientRect();
		if (!el.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
		// Só encolhe até o notebook quando a tela toda dele está à vista.
		const dock = screen && screen.top > 0 && screen.bottom < innerHeight;
		const end = dock
			? `translate(${screen.left}px, ${screen.top}px) scale(${screen.width / el.offsetWidth}, ${screen.height / el.offsetHeight})`
			: 'translateY(-8%)';
		const animation = el.animate(
			[{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.5 }, { transform: end, opacity: 0 }],
			{ duration: dock ? 620 : 320, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' },
		);
		animation.onfinish = animation.oncancel = finish;
	}, [locale]);

	useEffect(() => {
		const el = dialog.current;
		const root = document.documentElement;
		if (!el || root.dataset.boot !== 'on') return;
		el.showModal();
		const timer = window.setTimeout(() => enter('auto'), WAIT_MS);
		return () => {
			clearTimeout(timer);
			el.close();
			if (!el.isConnected) delete root.dataset.boot;
		};
	}, [enter]);

	return (
		<dialog
			ref={dialog}
			className="boot"
			data-testid="boot-splash"
			aria-label={t('boot.aria')}
			aria-describedby="boot-hint"
			onClick={(e) => enter(e.detail ? 'click' : 'keyboard')}
			onCancel={(e) => { e.preventDefault(); enter('keyboard'); }}
			onKeyDown={(e) => {
				if (e.key === 'Enter') {
					e.preventDefault();
					if (!e.repeat) enter('keyboard');
				}
			}}>
			<div className="chrome" aria-hidden>
				<i style={{ background: OP.pager }} /><i style={{ background: OP.amber }} /><i style={{ background: OP.ok }} />
				<span>tty/0 · gdantas.io</span>
			</div>
			<div className="shell">
				<div className="session">
					<div aria-hidden><Prompt>whoami</Prompt></div>
					<pre aria-hidden>{WORDMARK}</pre>
					<div className="name">Gabriel Dantas <span>· {t('hero.role')}</span></div>
					<div className="command" aria-hidden>
						<Prompt><span className="typed">./start --ui</span><Cursor /></Prompt>
					</div>
					<div className="actions">
						<button type="button"><kbd>Enter ↵</kbd> {t('boot.enter')}</button>
						<span id="boot-hint">{t('boot.auto')}</span>
					</div>
				</div>
			</div>
			<style jsx>{`
				:global(html[data-boot='on']) { overflow: hidden; }
				:global(html[data-boot='on']) .boot {
					display: flex;
					flex-direction: column;
				}
				.boot {
					display: none;
					position: fixed;
					inset: 0;
					z-index: 9999;
					width: 100%;
					height: 100%;
					max-width: none;
					max-height: none;
					border: 0;
					margin: 0;
					padding: 0;
					background: ${OP.bg};
					color: ${OP.fg};
					font: clamp(13px, 1.5vw, 17px)/1.6 ${OP.font};
					transform-origin: top left;
					cursor: pointer;
					overflow: auto;
				}
				.boot::backdrop { background: transparent; }
				.chrome {
					display: flex;
					align-items: center;
					gap: 7px;
					min-height: 57px;
					padding: 0 clamp(16px, 3vw, 28px);
					border-bottom: 1px solid ${OP.rule};
					font-size: 13px;
				}
				.chrome i { width: 10px; height: 10px; border-radius: 50%; }
				.chrome span { margin-left: 8px; }
				.shell { flex: 1; display: grid; place-items: center; padding: 24px 6vw 9vh; }
				.session { width: min(88vw, 760px); }
				pre {
					margin: clamp(18px, 4vh, 36px) 0 14px;
					color: ${OP.amber};
					font: min(2.42vw, 21px)/1 monospace;
					letter-spacing: 0;
					text-shadow: 0 0 20px ${OP.amberSoft};
					white-space: pre;
				}
				.name span { text-transform: capitalize; }
				.name span, .actions > span { color: ${OP.dim}; }
				.command { margin: clamp(24px, 6vh, 60px) 0 18px; }
				.typed {
					display: inline-block;
					vertical-align: bottom;
					white-space: pre;
					overflow: hidden;
					width: 0;
				}
				.boot[open] .typed {
					animation: type 680ms steps(12) 440ms both;
				}
				@keyframes type { from { width: 0; } to { width: 12ch; } }
				.actions { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 22px; font-size: 13px; }
				button {
					display: inline-flex;
					position: relative;
					align-items: center;
					gap: 12px;
					padding: 10px 16px;
					min-height: 48px;
					border: 1px solid ${OP.amberLine};
					background: ${OP.amberWash};
					color: ${OP.amberHi};
					cursor: pointer;
					font: inherit;
				}
				.boot[open] button::after {
					content: '';
					position: absolute;
					inset: auto 0 0;
					height: 2px;
					background: ${OP.amber};
					transform-origin: left;
					animation: countdown ${WAIT_MS}ms linear;
				}
				@keyframes countdown { from { transform: scaleX(0); } }
				button:hover, button:focus-visible { outline: 1px solid ${OP.amber}; outline-offset: -1px; background: ${OP.amberSoft}; }
				kbd { font: inherit; color: ${OP.bg}; background: ${OP.amberHi}; border-radius: 3px; padding: 1px 6px; }
				@media (max-width: 360px) {
					.name { font-size: 11px; }
				}
				@media (max-height: 450px) {
					.shell { padding-block: 16px; }
					.command { margin: 14px 0; }
					pre { font-size: min(2.42vw, 3.4vh); margin: 10px 0; }
				}
			`}</style>
		</dialog>
	);
}
