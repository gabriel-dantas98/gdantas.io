import React, { useCallback, useEffect, useRef, useState } from 'react';
import posthog from 'posthog-js';

import { OP } from '~/components/Operator';

// Mini jogo do 404: pods entram em CrashLoopBackOff e você reinicia no
// clique. Fecha o incidente quando reiniciar GOAL pods. MTTR = tempo do
// primeiro crash até o último restart. Teclado: Tab + Enter em cada pod.

const PODS = 12;
const GOAL = 8;
const CRASH_EVERY = 900;

type State = 'idle' | 'running' | 'done';

export function PodGame({
	labels,
}: {
	labels: { start: string; restart: string; restarted: string; left: string; resolved: string; mttr: string; again: string };
}) {
	const [state, setState] = useState<State>('idle');
	const [crashed, setCrashed] = useState<Set<number>>(new Set());
	const [restarts, setRestarts] = useState(0);
	const [mttr, setMttr] = useState(0);
	const startedAt = useRef(0);

	const start = useCallback(() => {
		setCrashed(new Set([Math.floor(Math.random() * PODS)]));
		setRestarts(0);
		setState('running');
		startedAt.current = performance.now();
		posthog.capture('incident_game_started', {});
	}, []);

	// Derruba um pod saudável a cada tick enquanto o jogo roda.
	useEffect(() => {
		if (state !== 'running') return;
		const id = window.setInterval(() => {
			setCrashed((prev) => {
				const healthy = Array.from({ length: PODS }, (_, i) => i).filter((i) => !prev.has(i));
				if (!healthy.length) return prev;
				const next = new Set(prev);
				next.add(healthy[Math.floor(Math.random() * healthy.length)]);
				return next;
			});
		}, CRASH_EVERY);
		return () => window.clearInterval(id);
	}, [state]);

	const restart = (i: number) => {
		if (state !== 'running' || !crashed.has(i)) return;
		const next = new Set(crashed);
		next.delete(i);
		setCrashed(next);
		const n = restarts + 1;
		setRestarts(n);
		if (n >= GOAL) {
			const seconds = Math.round((performance.now() - startedAt.current) / 100) / 10;
			setMttr(seconds);
			setCrashed(new Set());
			setState('done');
			posthog.capture('incident_game_resolved', { mttr_seconds: seconds, restarts: n });
		}
	};

	return (
		<div className="pg">
			<div className="pg-grid" aria-label="cluster">
				{Array.from({ length: PODS }, (_, i) => {
					const down = crashed.has(i);
					return (
						<button
							key={i}
							type="button"
							className={`pg-pod ${down ? 'is-down' : ''} ${state === 'done' ? 'is-done' : ''}`}
							disabled={state !== 'running' || !down}
							onClick={() => restart(i)}
							aria-label={down ? `${labels.restart} pod-${i}` : `pod-${i} running`}>
							<span className="pg-id">pod-{String(i).padStart(2, '0')}</span>
							<span className="pg-state">{down ? 'CrashLoop' : 'Running'}</span>
						</button>
					);
				})}
			</div>

			<div className="pg-bar" aria-live="polite">
				{state === 'idle' && (
					<button type="button" className="pg-cta" onClick={start}>
						{labels.start} →
					</button>
				)}
				{state === 'running' && (
					<span>
						{labels.restarted}: <b style={{ color: OP.amber }}>{restarts}</b> · {labels.left}{' '}
						<b>{GOAL - restarts}</b>
					</span>
				)}
				{state === 'done' && (
					<>
						<span style={{ color: OP.ok }}>
							✓ {labels.resolved} · {labels.mttr} <b>{mttr}s</b>
						</span>
						<button type="button" className="pg-cta pg-cta--ghost" onClick={start}>
							{labels.again} ↻
						</button>
					</>
				)}
			</div>

			<style jsx>{`
				.pg-grid {
					display: grid;
					grid-template-columns: repeat(4, minmax(0, 1fr));
					gap: 8px;
				}
				.pg-pod {
					display: flex;
					flex-direction: column;
					align-items: flex-start;
					gap: 4px;
					padding: 12px;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					background: ${OP.bg2};
					font-family: ${OP.font};
					text-align: left;
					color: ${OP.fg};
					transition: transform 120ms ease, border-color 120ms ease;
				}
				.pg-pod:disabled {
					cursor: default;
				}
				.pg-id {
					font-size: 12px;
				}
				.pg-state {
					font-size: 10.5px;
					letter-spacing: 0.06em;
					color: ${OP.ok};
				}
				.pg-pod.is-down {
					cursor: pointer;
					border-color: ${OP.pagerText};
					background: ${OP.pagerWash};
					animation: pg-shake 0.5s ease-in-out infinite;
				}
				.pg-pod.is-down .pg-state {
					color: ${OP.pagerText};
				}
				.pg-pod.is-down:hover,
				.pg-pod.is-down:focus-visible {
					transform: scale(1.04);
					outline: none;
					border-color: ${OP.amber};
				}
				.pg-pod.is-done {
					border-color: rgba(127, 184, 134, 0.4);
				}
				@keyframes pg-shake {
					0%,
					100% {
						transform: translateX(0);
					}
					25% {
						transform: translateX(-1.5px);
					}
					75% {
						transform: translateX(1.5px);
					}
				}
				.pg-bar {
					margin-top: 16px;
					min-height: 44px;
					display: flex;
					flex-wrap: wrap;
					align-items: center;
					gap: 12px 18px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim};
				}
				.pg-cta {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.bg};
					background: ${OP.amber};
					border: 1px solid ${OP.amber};
					border-radius: 999px;
					padding: 11px 18px;
					cursor: pointer;
				}
				.pg-cta--ghost {
					color: ${OP.amber};
					background: transparent;
					border-color: ${OP.amberLine};
				}
				@media (prefers-reduced-motion: reduce) {
					.pg-pod.is-down {
						animation: none;
					}
				}
				@media (max-width: 480px) {
					.pg-grid {
						grid-template-columns: repeat(3, minmax(0, 1fr));
					}
					.pg-pod {
						padding: 10px 8px;
					}
					.pg-id {
						font-size: 11px;
					}
				}
			`}</style>
		</div>
	);
}
