import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import posthog from 'posthog-js';

import { Notebook } from '~/components/Home/Notebook';
import { OP } from '~/components/Operator/tokens';
import { Cursor, Prompt } from '~/components/Operator/primitives';
import { useI18n } from '~/lib/i18n';
import type { CrewMood } from './BootCrewScene';

const BootCrewScene = dynamic(() => import('./BootCrewScene'), { ssr: false });
// Sem interação, a abertura inteira cabe em 2,5 s: 60 ms até a tampa abrir,
// AUTO_MS de pergunta, até TIMEOUT_MS de consulta, VERDICT_MS e o voo.
const AUTO_MS = 400;
const CHECK_MIN_MS = 250;
const TIMEOUT_MS = 600;
const VERDICT_MS = 900;
const FLY_MS = 500;
type Verdict = 'yes' | 'no' | 'offline';
type Phase = 'closed' | 'ask' | 'checking' | Verdict | 'done';

const WORDMARK = ` █████╗ ██████╗  █████╗ ███╗  ██╗████████╗ █████╗ ███████╗
██╔═══╝ ██╔══██╗██╔══██╗████╗ ██║╚══██╔══╝██╔══██╗██╔════╝
██║ ███╗██║  ██║███████║██╔██╗██║   ██║   ███████║███████╗
██║  ██║██║  ██║██╔══██║██║╚████║   ██║   ██╔══██║╚════██║
╚█████╔╝██████╔╝██║  ██║██║ ╚███║   ██║   ██║  ██║███████║
 ╚════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚══╝   ╚═╝   ╚═╝  ╚═╝╚══════╝`;

export function BootSplash() {
	const { locale, t } = useI18n();
	const dialog = useRef<HTMLDialogElement>(null);
	const notebook = useRef<HTMLDivElement>(null);
	const [phase, setPhase] = useState<Phase>('closed');
	const [message, setMessage] = useState('');
	const [flight, setFlight] = useState('');
	const flying = Boolean(flight);
	const decided = phase === 'yes' || phase === 'no' || phase === 'offline';
	const mood: CrewMood = phase === 'yes' || phase === 'no' ? phase : 'wait';

	useEffect(() => {
		const el = dialog.current;
		const root = document.documentElement;
		if (!el || root.dataset.boot !== 'on') {
			setPhase('done');
			return;
		}
		el.showModal();
		const lid = window.setTimeout(() => setPhase((p) => p === 'closed' ? 'ask' : p), 60);
		return () => {
			clearTimeout(lid);
			el.close();
			if (!el.isConnected) delete root.dataset.boot;
		};
	}, []);

	function finish() {
		try {
			localStorage.setItem('gdantas:entered', '1');
		} catch {
			// Acesso ao armazenamento pode mudar durante a visita.
		}
		dialog.current?.close();
		delete document.documentElement.dataset.boot;
		setPhase('done');
	}

	function skip(via: 'keyboard' | 'click') {
		posthog.capture('cta_clicked', { cta: 'terminal_skip', via, locale });
		finish();
	}

	useEffect(() => {
		if (phase === 'ask') {
			const timer = window.setTimeout(() => setPhase('checking'), AUTO_MS);
			return () => clearTimeout(timer);
		}
		if (phase !== 'checking') return;

		const controller = new AbortController();
		const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
		let cancelled = false;
		let reveal: number;
		const started = performance.now();
		async function check() {
			let result: Verdict = 'offline';
			let text = '';
			try {
				const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
				const query = new URLSearchParams({ tz, lang: locale });
				const response = await fetch(`https://shouldideploy.today/api?${query}`, { signal: controller.signal });
				if (response.ok) {
					const data = await response.json();
					if (typeof data?.shouldideploy === 'boolean') {
						result = data.shouldideploy ? 'yes' : 'no';
						if (typeof data.message === 'string') text = data.message;
					}
				}
			} catch {
				// Sem resposta válida, não atribua ao oráculo um sim ou um não.
			} finally {
				clearTimeout(timeout);
			}
			if (cancelled) return;
			// Mesmo com a API em cache, deixe a tampa abrir antes do veredito.
			reveal = window.setTimeout(() => {
				setMessage(text);
				setPhase(result);
			}, Math.max(0, CHECK_MIN_MS - (performance.now() - started)));
		}
		void check();
		return () => {
			cancelled = true;
			clearTimeout(timeout);
			clearTimeout(reveal);
			controller.abort();
		};
	}, [phase, locale]);

	useEffect(() => {
		if (flying) {
			const timer = window.setTimeout(finish, FLY_MS);
			return () => clearTimeout(timer);
		}
		if (!decided) return;
		const timer = window.setTimeout(() => {
			const from = notebook.current?.getBoundingClientRect();
			const to = document.querySelector('[data-hero-notebook]')?.getBoundingClientRect();
			if (!from || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
			const dx = to.left + to.width / 2 - (from.left + from.width / 2);
			const dy = to.top + to.height / 2 - (from.top + from.height / 2);
			setFlight(`translate(${dx}px, ${dy}px) scale(${to.width / from.width})`);
		}, VERDICT_MS);
		return () => clearTimeout(timer);
	}, [decided, flying]);

	if (phase === 'done') return null;
	const reply = mood === 'yes' ? 'Yes' : mood === 'no' ? 'No' : 'Wait';

	return (
		<dialog
			ref={dialog}
			className="boot"
			data-reply={decided ? phase : 'wait'}
			data-testid="boot-splash"
			data-phase={flying ? 'flying' : phase}
			aria-label={t('boot.aria')}
			onCancel={(e) => { e.preventDefault(); skip('keyboard'); }}>
			<div className="backdrop" />
			<div className="stage">
				<div className="computer" ref={notebook} style={{ transform: flight || undefined }}>
					<Notebook width="var(--size)" open={phase !== 'closed'} tilt={flying}>
						<div className="screen">
							<div className="command" aria-hidden>
								<Prompt><span>curl -s shouldideploy.today/api</span><Cursor /></Prompt>
							</div>
							<div className="content">
								{!decided && !flying && <pre aria-hidden>{WORDMARK}</pre>}
								<div className="question" lang="en">{t('boot.question')}</div>
								<div role="status" aria-live="polite" aria-atomic="true">
									{phase === 'checking' && <div className="checking">{t('boot.checking')}</div>}
									{decided && (
										<>
											<strong className="verdict">{t(`boot.${phase}`)}</strong>
											<div className="message">{phase === 'offline' ? t('boot.fallback') : message}</div>
										</>
									)}
								</div>
								{(phase === 'ask' || phase === 'closed') && (
									<button type="button" className="enter" aria-describedby="boot-hint"
										onClick={(event) => {
											posthog.capture('cta_clicked', { cta: 'terminal_enter', via: event.detail ? 'click' : 'keyboard', locale });
											setPhase('checking');
										}}>
										{t('boot.enter')} <kbd aria-hidden>↵</kbd>
									</button>
								)}
							</div>
						</div>
					</Notebook>
				</div>
				<div className="crew" aria-hidden>
					{phase !== 'closed' && <BootCrewScene mood={mood} />}
					{phase !== 'offline' && (
						<div className="bubbles">
							<span>{t(`boot.crew.bug${reply}`)}</span>
							<span>{t(`boot.crew.vigia${reply}`)}</span>
						</div>
					)}
				</div>
			</div>
			<div className="actions">
				{phase === 'ask' && <span id="boot-hint">{t('boot.auto')}</span>}
				<button type="button" className="skip" onClick={(e) => skip(e.detail ? 'click' : 'keyboard')}>
					<kbd>Esc</kbd> {t('boot.skip')}
				</button>
			</div>
			<style jsx>{`
				:global(html[data-boot='on']) { overflow: hidden; }
				:global(html[data-boot='on']) .boot { display: flex; }
				.boot {
					--size: min(680px, 83vw, 73vh);
					--accent: ${OP.amberHi};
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
					background: transparent;
					color: ${OP.fg};
					font: 14px/1.4 ${OP.font};
					flex-direction: column;
					align-items: center;
					justify-content: center;
					overflow: hidden;
				}
				.boot[data-reply='yes'] { --accent: ${OP.ok}; }
				.boot[data-reply='no'] { --accent: ${OP.pagerText}; }
				.boot::backdrop { background: transparent; }
				.backdrop {
					position: absolute;
					inset: 0;
					background: radial-gradient(${OP.dotGrid} 1px, transparent 1px) center / 20px 20px, ${OP.bg};
					transition: opacity ${FLY_MS - 100}ms ease-in;
				}
				.stage { position: relative; width: var(--size); }
				.computer { transition: transform ${FLY_MS}ms cubic-bezier(.65,0,.2,1); }
				.screen {
					height: 100%;
					font-size: calc(var(--size) * .026);
					padding: 1.25em;
					display: flex;
					flex-direction: column;
					transition: opacity 240ms;
				}
				.command { font-size: .89em; white-space: nowrap; }
				.command span { color: ${OP.codeFg}; }
				.content { margin: auto 0; text-align: center; }
				pre {
					color: ${OP.amber};
					font: calc(var(--size) * .019)/1 monospace;
					text-shadow: 0 0 18px ${OP.amberSoft};
					white-space: pre;
					margin: 0 auto 1.25em;
				}
				.question { font-size: 1.67em; letter-spacing: -.055em; font-weight: 600; }
				.checking { color: ${OP.amber}; font-size: 1.2em; margin-top: 1.25em; }
				.verdict { display: block; margin: .24em 0 .14em; font-size: 4.2em; color: var(--accent); line-height: 1.05; }
				.boot[data-reply='offline'] .verdict { font-size: 2em; margin: .65em 0; }
				.message {
					font-size: max(11px, 1.08em);
					line-height: 1.4;
					overflow-wrap: anywhere;
					display: -webkit-box;
					-webkit-box-orient: vertical;
					-webkit-line-clamp: 3;
					overflow: hidden;
				}
				button { font: inherit; cursor: pointer; }
				.enter {
					font-size: clamp(12px, .85em, 15px);
					color: ${OP.amberHi};
					background: transparent;
					margin-top: .55em;
					padding: 0 .65em;
					min-height: 44px;
					border: none;
				}
				.enter kbd { border-color: ${OP.amberLine}; }
				.enter:hover, .enter:focus-visible {
					outline: none;
					text-decoration: underline;
					text-underline-offset: .3em;
				}
				.enter:active { transform: translateY(1px); }
				.skip:focus-visible { outline: 2px solid ${OP.amber}; outline-offset: 4px; }
				.crew {
					position: absolute;
					width: 114%;
					left: -7%;
					bottom: -4%;
					aspect-ratio: 3.55;
					opacity: 1;
					transition: opacity 280ms;
					pointer-events: none;
				}
				.bubbles {
					position: absolute;
					bottom: 99%;
					left: 0;
					width: 100%;
					display: grid;
					grid-template-columns: 55% 1fr;
					align-items: end;
					gap: 2%;
					font-size: clamp(11px, calc(var(--size) * .022), 15px);
				}
				.bubbles span {
					position: relative;
					justify-self: end;
					background: ${OP.bg2};
					padding: .43em .8em;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
				}
				.bubbles span::after {
					content: '';
					position: absolute;
					bottom: -5px;
					width: 8px;
					height: 8px;
					background: ${OP.bg2};
					transform: rotate(45deg);
					border: solid ${OP.rule2};
					border-width: 0 1px 1px 0;
				}
				.bubbles span:first-child::after { right: calc(var(--size) * .057 - 4px); }
				.bubbles span + span { justify-self: start; color: var(--accent); font-weight: 600; }
				.bubbles span + span::after { left: min(45%, calc(var(--size) * .074 - 4px)); }
				.boot[data-reply='no'] .bubbles span + span::after { left: .7em; }
				.actions {
					position: relative;
					display: flex;
					align-items: center;
					justify-content: center;
					gap: 1.6em;
					color: ${OP.dim};
					margin-top: calc(var(--size) * .05);
					font-size: clamp(12px, 2.9vw, 13px);
					transition: opacity 200ms;
				}
				.skip { color: ${OP.fg}; min-height: 44px; background: transparent; border: 0; padding: 0; }
				kbd { border: 1px solid ${OP.rule2}; border-radius: 3px; padding: .2em .4em; font: inherit; }
				.boot[data-phase='closed'] .crew, .boot[data-phase='flying'] .backdrop,
				.boot[data-phase='flying'] .crew, .boot[data-phase='flying'] .screen,
				.boot[data-phase='flying'] .actions { opacity: 0; }
				@media (max-width: 450px), (max-height: 480px) {
					.enter { margin-top: 0; }
					.question { font-size: 1.92em; }
					.actions { flex-direction: column; gap: 0; min-height: 61px; justify-content: end; }
					.command { display: none; }
				}
				@media (max-height: 420px) and (orientation: landscape) {
					.boot { --size: 78vh; }
					.actions { position: absolute; right: 12px; bottom: 8px; min-height: 44px; }
					.actions span { display: none; }
				}
			`}</style>
		</dialog>
	);
}
