import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

import { OP } from '~/components/Operator';
import { Notebook } from '~/components/Home/Notebook';
import { useI18n, useT } from '~/lib/i18n';
import type { CrewMood } from './BootCrewScene';

const BootCrewScene = dynamic(() => import('./BootCrewScene'), { ssr: false });

// Splash que carrega antes da homepage. Visualmente imita uma página de
// erro (estilo /error.tsx) mas a brincadeira é a pergunta "should I deploy
// today?" — o veredito vem da api real shouldideploy.today.
//
// Comportamento:
//   - typewriter no comando `curl …`
//   - fetch com timeout, fallback se a api cair
//   - HTTP code grande: 200 (deploy ok) | 418 (NÃO — homenagem ao teapot)
//   - tudo roda na tela do mesmo notebook 3D do hero: a tampa abre, o curl
//     roda e no fim o notebook voa e encaixa no hero (FLIP)
//   - Esc / click no overlay = pula direto

interface ApiResponse {
	shouldideploy: boolean;
	message: string;
}

// Mantemos o feel de "terminal carregando", mas o splash inteiro precisa
// caber em ~2.5s pra não atrapalhar a entrada na home.
const TYPE_INTERVAL_MS = 12;
const CHECK_MIN_MS = 250;
const FETCH_TIMEOUT_MS = 1200;
const VERDICT_HOLD_MS = 1400;
const FADE_OUT_MS = 260;
// Voo do notebook do centro da tela até o lugar dele no hero.
const FLY_MS = 820;
const NB_WIDTH = 'min(640px, 88vw)';

type Phase = 'typing' | 'checking' | 'verdict' | 'fading' | 'done';

export function BootSplash() {
	const t = useT();
	const { locale } = useI18n();
	const [mounted, setMounted] = useState(false);
	const [phase, setPhase] = useState<Phase>('typing');
	const [typedChars, setTypedChars] = useState(0);
	const [verdict, setVerdict] = useState<ApiResponse | null>(null);
	const [error, setError] = useState(false);
	const dismissedRef = useRef(false);
	const [lidOpen, setLidOpen] = useState(false);
	const [crewReady, setCrewReady] = useState(false);
	const [fly, setFly] = useState<React.CSSProperties | null>(null);
	const nbRef = useRef<HTMLDivElement>(null);

	// Skip sob automação (Playwright/Puppeteer setam navigator.webdriver).
	// Evita que o overlay bloqueie clicks nos testes E2E. Roda só client-side
	// (mounted=true) pra não criar mismatch de hidratação.
	useEffect(() => {
		setMounted(true);
	}, []);

	const isAutomated =
		mounted && typeof navigator !== 'undefined' && Boolean((navigator as Navigator).webdriver);

	const tz = useMemo(() => detectTz(), []);
	const command = `$ curl -s "shouldideploy.today/api?tz=${tz}&lang=${locale}"`;

	const dismiss = useCallback(() => {
		if (dismissedRef.current) return;
		dismissedRef.current = true;
		// Se o notebook do hero está na tela, o daqui voa até ele; senão só some.
		const target = document.querySelector<HTMLElement>('[data-hero-notebook]');
		const from = nbRef.current?.getBoundingClientRect();
		const to = target?.getBoundingClientRect();
		const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		if (from && to && to.top < window.innerHeight && to.bottom > 0 && !reduced) {
			const dx = to.left + to.width / 2 - (from.left + from.width / 2);
			const dy = to.top + to.height / 2 - (from.top + from.height / 2);
			setFly({ transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})` });
			setPhase('fading');
			window.setTimeout(() => setPhase('done'), FLY_MS);
			return;
		}
		setPhase('fading');
		window.setTimeout(() => setPhase('done'), FADE_OUT_MS);
	}, []);

	// Esconde o notebook do hero enquanto o splash está na tela (o daqui é que
	// vai virar ele) e abre a tampa logo depois do primeiro frame.
	useEffect(() => {
		if (!mounted || isAutomated) return;
		const root = document.documentElement;
		if (phase === 'done') {
			delete root.dataset.boot;
			return;
		}
		root.dataset.boot = 'on';
	}, [mounted, isAutomated, phase]);
	useEffect(() => {
		const tt = window.setTimeout(() => setLidOpen(true), 60);
		return () => window.clearTimeout(tt);
	}, []);

	useEffect(() => {
		if (phase !== 'typing') return;
		if (typedChars >= command.length) {
			const tt = window.setTimeout(() => setPhase('checking'), 140);
			return () => window.clearTimeout(tt);
		}
		const tt = window.setTimeout(() => setTypedChars((n) => n + 1), TYPE_INTERVAL_MS);
		return () => window.clearTimeout(tt);
	}, [phase, typedChars, command.length]);

	useEffect(() => {
		if (phase !== 'checking') return;
		const controller = new AbortController();
		const startedAt = Date.now();
		const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

		fetch(`https://shouldideploy.today/api?tz=${encodeURIComponent(tz)}&lang=${locale}`, {
			signal: controller.signal,
		})
			.then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
			.then((data: ApiResponse) => {
				const wait = Math.max(0, CHECK_MIN_MS - (Date.now() - startedAt));
				window.setTimeout(() => {
					setVerdict(data);
					setPhase('verdict');
				}, wait);
			})
			.catch(() => {
				const wait = Math.max(0, CHECK_MIN_MS - (Date.now() - startedAt));
				window.setTimeout(() => {
					setError(true);
					setPhase('verdict');
				}, wait);
			})
			.finally(() => window.clearTimeout(timeout));

		return () => {
			window.clearTimeout(timeout);
			controller.abort();
		};
	}, [phase, tz, locale]);

	useEffect(() => {
		if (phase !== 'verdict') return;
		const tt = window.setTimeout(dismiss, VERDICT_HOLD_MS);
		return () => window.clearTimeout(tt);
	}, [phase, dismiss]);

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') dismiss();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [dismiss]);

	if (!mounted || isAutomated || phase === 'done') return null;

	const status = computeStatus(verdict, error);
	const flying = phase === 'fading' && fly;
	const decided = phase === 'verdict' || phase === 'fading';
	const crewMood: CrewMood = !decided || error || !verdict ? 'wait' : verdict.shouldideploy ? 'yes' : 'no';
	const crewKey = crewMood === 'wait' ? 'Wait' : crewMood === 'yes' ? 'Yes' : 'No';

	return (
		<div
			role="status"
			aria-live="polite"
			aria-label={t('boot.aria')}
			onClick={dismiss}
			data-testid="boot-splash"
			data-phase={phase}
			className="boot"
			style={{ opacity: phase === 'fading' && !fly ? 0 : 1 }}>
			<div className="boot-bg" style={{ opacity: phase === 'fading' ? 0 : 1 }} />
			<div
				ref={nbRef}
				className="boot-nb"
				style={flying ? { ...fly, transition: `transform ${FLY_MS}ms cubic-bezier(0.7, 0, 0.2, 1)` } : undefined}>
				<Notebook width={NB_WIDTH} open={lidOpen} tilt={!!flying}>
					<div className="boot-screen" style={{ opacity: flying ? 0 : 1 }}>
						<div className="boot-cmd">
							<span style={{ color: OP.amber }}>{command.slice(0, typedChars)}</span>
							{phase === 'typing' ? <BlinkingCursor /> : null}
						</div>
						<div className="boot-code" style={{ color: phase === 'verdict' ? status.color : OP.amber }}>
							{phase === 'verdict' ? status.code : <BigSpinner color={OP.amber} />}
						</div>
						<div className="boot-q">{t('boot.question')}</div>
						{phase === 'verdict' || phase === 'fading' ? (
							<>
								<div className="boot-verdict" style={{ color: status.color }}>
									{status.verdict}
								</div>
								<div className="boot-msg">{error ? t('boot.fallback') : verdict?.message}</div>
							</>
						) : (
							<div className="boot-msg" style={{ color: OP.dim }}>
								<Spinner /> {t('boot.checking')}
							</div>
						)}
					</div>
				</Notebook>
			</div>
			{/* Tripulação 3D reagindo ao veredito: o bugadeiro quer subir, o vigia
			    segura. Balões em HTML, nos x fixos da cena (CREW_X). */}
			<div className="boot-crew" aria-hidden style={{ opacity: phase === 'fading' || !crewReady ? 0 : 1 }}>
				<BootCrewScene mood={crewMood} onReady={() => setCrewReady(true)} />
				<span className="boot-bubble" style={{ left: crewMood === 'no' ? '34%' : '50%' }}>
					{t(`boot.crew.bug${crewKey}`)}
				</span>
				<span
					className="boot-bubble boot-bubble--vigia"
					style={{
						left: crewMood === 'no' ? '62%' : '68%',
						color: crewMood === 'no' ? OP.pager : crewMood === 'yes' ? OP.ok : OP.amber,
					}}>
					{t(`boot.crew.vigia${crewKey}`)}
				</span>
			</div>
			<div className="boot-skip" style={{ opacity: phase === 'fading' ? 0 : 0.7 }}>
				{t('boot.skipHint')}
			</div>

			<style jsx>{`
				.boot {
					position: fixed;
					inset: 0;
					z-index: 9999;
					display: flex;
					flex-direction: column;
					justify-content: center;
					align-items: center;
					gap: 8px;
					color: ${OP.fg};
					font-family: ${OP.font};
					cursor: pointer;
					transition: opacity ${FADE_OUT_MS}ms ease-out;
				}
				.boot-bg {
					position: absolute;
					inset: 0;
					background: ${OP.bg};
					background-image: radial-gradient(${OP.dotGrid} 1px, transparent 1px);
					background-size: 18px 18px;
					transition: opacity ${FLY_MS}ms ease-in;
				}
				.boot-nb {
					position: relative;
					transform-origin: 50% 50%;
					will-change: transform;
				}
				.boot-screen {
					--fs: calc(${NB_WIDTH} * 0.024);
					height: 100%;
					display: flex;
					flex-direction: column;
					justify-content: center;
					align-items: center;
					text-align: center;
					gap: calc(var(--fs) * 0.6);
					padding: calc(var(--fs) * 1.2);
					font-size: var(--fs);
					transition: opacity 0.3s ease-out;
				}
				.boot-cmd {
					position: absolute;
					top: calc(var(--fs) * 1.2);
					left: calc(var(--fs) * 1.2);
					right: calc(var(--fs) * 1.2);
					text-align: left;
					font-size: 0.8em;
					color: ${OP.dim};
					overflow-wrap: anywhere;
				}
				.boot-code {
					font-size: 4.6em;
					line-height: 1;
					font-weight: 500;
					letter-spacing: -0.04em;
					min-height: 1em;
				}
				.boot-q {
					font-size: 1.1em;
					color: ${OP.dim};
				}
				.boot-verdict {
					font-size: 2.6em;
					font-weight: 600;
					line-height: 1;
				}
				.boot-msg {
					font-size: 0.95em;
					max-width: 34em;
					line-height: 1.4;
					display: flex;
					gap: 0.5em;
					align-items: center;
				}
				.boot-crew {
					position: relative;
					width: ${NB_WIDTH};
					aspect-ratio: 3.3 / 1;
					margin-top: calc(${NB_WIDTH} * -0.2);
					font-size: calc(${NB_WIDTH} * 0.022);
					transition: opacity 0.35s;
				}
				.boot-bubble {
					position: absolute;
					bottom: 84%;
					transform: translateX(-50%);
					padding: 0.35em 0.7em;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					background: ${OP.bg2};
					color: ${OP.fg};
					white-space: nowrap;
					transition: left 0.35s ease-out, color 0.2s;
				}
				.boot-bubble--vigia {
					bottom: 94%;
					font-weight: 600;
				}
				.boot-skip {
					position: relative;
					font-size: 12px;
					letter-spacing: 0.08em;
					color: ${OP.dim};
					transition: opacity 0.3s;
				}
			`}</style>
		</div>
	);
}

interface StatusInfo {
	code: string;
	color: string;
	verdict: string;
}

function computeStatus(v: ApiResponse | null, error: boolean): StatusInfo {
	// No 'checking' o spinner gigante substitui o code, então este placeholder
	// só aparece de fato em 'verdict' com erro.
	if (error || !v) return { code: '—', color: OP.amber, verdict: '—' };
	if (v.shouldideploy) return { code: '200', color: OP.ok, verdict: 'YES' };
	return { code: '418', color: OP.pager, verdict: 'NO' };
}

function detectTz(): string {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
	} catch {
		return 'UTC';
	}
}

function BlinkingCursor() {
	const [visible, setVisible] = useState(true);
	useEffect(() => {
		const id = window.setInterval(() => setVisible((v) => !v), 500);
		return () => window.clearInterval(id);
	}, []);
	return (
		<span
			style={{
				display: 'inline-block',
				width: '0.55em',
				height: '1em',
				marginLeft: 2,
				verticalAlign: 'text-bottom',
				backgroundColor: visible ? OP.amber : 'transparent',
			}}
		/>
	);
}

function Spinner() {
	const [i, setI] = useState(0);
	useEffect(() => {
		const id = window.setInterval(() => setI((n) => (n + 1) % 4), 110);
		return () => window.clearInterval(id);
	}, []);
	return <span style={{ color: OP.amber }}>{['◐', '◓', '◑', '◒'][i]}</span>;
}

// Spinner grande que ocupa o lugar do código HTTP durante o 'checking'.
// Usamos os mesmos glifos do Spinner pequeno pra manter coerência visual.
function BigSpinner({ color }: { color: string }) {
	const [i, setI] = useState(0);
	useEffect(() => {
		const id = window.setInterval(() => setI((n) => (n + 1) % 4), 110);
		return () => window.clearInterval(id);
	}, []);
	return (
		<span
			style={{
				color,
				lineHeight: 1,
				opacity: 0.85,
			}}>
			{['◐', '◓', '◑', '◒'][i]}
		</span>
	);
}
