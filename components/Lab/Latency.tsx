import React, { useEffect, useMemo, useRef, useState } from 'react';

import { OP } from '~/components/Operator';
import { useI18n, useT } from '~/lib/i18n';
import { labStarted, labTrack } from './track';
import { LabSection, Panel, chipStyle } from './ui';

// "A média mente": 2.000 requests simuladas (lognormal em torno de 80ms) e uma
// fatia lenta que você controla. A média quase não se mexe; o p99 explode.
// Embaixo, o fan-out: se a página faz N chamadas, quanta gente pega o p99.

const N = 2000;
const TAILS = [0, 0.5, 1, 2, 5];
const SLOWS = [400, 1200, 3000];
const FANOUT = [1, 5, 20, 50];

// RNG com seed: a mesma distribuição em todo render, só a cauda muda.
function seeded(seed: number) {
	return () => {
		seed = (seed * 1664525 + 1013904223) % 4294967296;
		return seed / 4294967296;
	};
}

const BASE = (() => {
	const r = seeded(42);
	const out: number[] = [];
	for (let i = 0; i < N; i++) {
		// Box-Muller
		const z = Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
		out.push(Math.exp(Math.log(80) + 0.32 * z));
	}
	return out;
})();

export function latencyMath(tailPct: number, slowMs: number) {
	const slowCount = Math.round((N * tailPct) / 100);
	// As primeiras `slowCount` viram lentas (a ordem do BASE já é aleatória).
	const xs = BASE.map((v, i) => (i < slowCount ? slowMs * (0.8 + (v / 80) * 0.25) : v));
	const sorted = [...xs].sort((a, b) => a - b);
	const pct = (p: number) => sorted[Math.min(N - 1, Math.floor((p / 100) * N))];
	const avg = xs.reduce((a, b) => a + b, 0) / N;
	return { xs, avg, p50: pct(50), p95: pct(95), p99: pct(99) };
}

export function LabLatency() {
	const t = useT();
	const { locale } = useI18n();
	const k = (key: string) => t(`lab.latency.${key}`);
	const [tail, setTail] = useState(1);
	const [slow, setSlow] = useState(1200);
	const [fan, setFan] = useState(20);
	const m = useMemo(() => latencyMath(tail, slow), [tail, slow]);
	const hit = 1 - Math.pow(0.99, fan);

	const touched = useRef(false);
	const timer = useRef<number>();
	useEffect(() => {
		if (!touched.current) return;
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => {
			labTrack('lab_latency_adjusted', {
				tail_pct: tail,
				slow_ms: slow,
				fanout: fan,
				avg_ms: Math.round(m.avg),
				p99_ms: Math.round(m.p99),
			});
		}, 700);
		return () => window.clearTimeout(timer.current);
	}, [tail, slow, fan, m.avg, m.p99]);
	const touch = () => {
		touched.current = true;
		labStarted('latency');
	};

	const nf = (n: number, d = 0) => n.toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: d });
	const ms = (v: number) => (v >= 1000 ? `${nf(v / 1000, 1)}s` : `${nf(v)}ms`);
	const gap = m.p99 / m.avg;
	const verdict = tail === 0 ? 'calm' : gap < 3 ? 'meh' : gap < 8 ? 'lying' : 'lyingHard';

	return (
		<LabSection id="latencia" label={k('eyebrow')} title={k('title')} sub={k('sub')}>
			<Panel style={{ padding: '28px 28px 24px' }}>
				<div className="lt-grid">
					<div>
						<div className="lt-label">{k('tail')}</div>
						<div className="lt-chips">
							{TAILS.map((v) => (
								<button
									key={v}
									type="button"
									aria-pressed={v === tail}
									style={chipStyle(v === tail)}
									onClick={() => {
										touch();
										setTail(v);
									}}>
									{nf(v, 1)}%
								</button>
							))}
						</div>
						<div className="lt-label" style={{ marginTop: 22 }}>
							{k('slow')}
						</div>
						<div className="lt-chips">
							{SLOWS.map((v) => (
								<button
									key={v}
									type="button"
									aria-pressed={v === slow}
									style={chipStyle(v === slow)}
									onClick={() => {
										touch();
										setSlow(v);
									}}>
									{ms(v)}
								</button>
							))}
						</div>
						<div className="lt-stats">
							<Stat label={k('avg')} value={ms(m.avg)} color={OP.fg} />
							<Stat label="p50" value={ms(m.p50)} color={OP.ok} />
							<Stat label="p95" value={ms(m.p95)} color={m.p95 > 300 ? OP.amber : OP.ok} />
							<Stat label="p99" value={ms(m.p99)} color={m.p99 > 300 ? OP.pagerText : OP.ok} />
						</div>
					</div>
					<div>
						<Histogram xs={m.xs} avg={m.avg} p99={m.p99} avgLabel={k('avg')} />
						<p aria-live="polite" className="lt-verdict" style={{ color: verdict === 'calm' ? OP.ok : verdict === 'meh' ? OP.amber : OP.pagerText }}>
							▸ {k(`verdict.${verdict}`)}
						</p>
					</div>
				</div>

				<div className="lt-fan">
					<div>
						<div className="lt-label">{k('fanout')}</div>
						<div className="lt-chips">
							{FANOUT.map((v) => (
								<button
									key={v}
									type="button"
									aria-pressed={v === fan}
									style={chipStyle(v === fan, OP.violetText)}
									onClick={() => {
										touch();
										setFan(v);
									}}>
									{v}
								</button>
							))}
						</div>
					</div>
					<p className="lt-fan-out">
						<span className="lt-fan-num">{nf(hit * 100)}%</span>
						{k('fanoutResult')}
					</p>
				</div>
			</Panel>
			<style jsx>{`
				.lt-grid {
					display: grid;
					grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
					gap: 40px;
					align-items: start;
				}
				.lt-label {
					font-family: ${OP.font};
					font-size: 12px;
					letter-spacing: 0.12em;
					color: ${OP.dim2};
				}
				.lt-chips {
					display: flex;
					flex-wrap: wrap;
					gap: 8px;
					margin-top: 10px;
				}
				.lt-stats {
					display: grid;
					grid-template-columns: repeat(4, minmax(0, 1fr));
					gap: 10px;
					margin-top: 28px;
				}
				.lt-verdict {
					font-family: ${OP.font};
					font-size: 14px;
					line-height: 1.55;
					margin: 14px 0 0;
					min-height: 44px;
				}
				.lt-fan {
					display: grid;
					grid-template-columns: auto minmax(0, 1fr);
					gap: 32px;
					align-items: center;
					margin-top: 28px;
					padding-top: 22px;
					border-top: 1px dashed ${OP.rule2};
				}
				.lt-fan-out {
					margin: 0;
					font-family: ${OP.sans};
					font-size: 16px;
					line-height: 1.5;
					color: ${OP.dim};
				}
				.lt-fan-num {
					font-family: ${OP.font};
					font-stretch: 75%;
					font-weight: 600;
					font-size: 30px;
					color: ${OP.violetText};
					margin-right: 10px;
					font-variant-numeric: tabular-nums;
				}
				@media (max-width: 860px) {
					.lt-grid,
					.lt-fan {
						grid-template-columns: minmax(0, 1fr);
						gap: 24px;
					}
					.lt-stats {
						grid-template-columns: repeat(2, minmax(0, 1fr));
					}
				}
			`}</style>
		</LabSection>
	);
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
	return (
		<div style={{ minWidth: 0 }}>
			<div style={{ fontFamily: OP.font, fontSize: 11, letterSpacing: '.1em', color: OP.dim2 }}>{label}</div>
			<div
				style={{
					fontFamily: OP.font,
					fontStretch: '75%',
					fontWeight: 600,
					fontSize: 'clamp(20px, 2.2vw, 28px)',
					color,
					marginTop: 4,
					fontVariantNumeric: 'tabular-nums',
					whiteSpace: 'nowrap',
				}}>
				{value}
			</div>
		</div>
	);
}

// Histograma em escala log (20ms → 5s), uma barra por faixa. Média tracejada,
// p99 em magenta.
function Histogram({ xs, avg, p99, avgLabel }: { xs: number[]; avg: number; p99: number; avgLabel: string }) {
	const W = 520;
	const H = 200;
	const pad = { l: 8, r: 8, t: 22, b: 24 };
	const lo = Math.log(20);
	const hi = Math.log(5000);
	const BINS = 48;
	const bins = new Array(BINS).fill(0);
	for (const v of xs) {
		const b = Math.floor(((Math.log(Math.min(Math.max(v, 20), 4999)) - lo) / (hi - lo)) * BINS);
		bins[b]++;
	}
	// Raiz quadrada na altura: a cauda é pequena e precisa aparecer.
	const max = Math.sqrt(Math.max(...bins));
	const x = (v: number) => pad.l + ((Math.log(v) - lo) / (hi - lo)) * (W - pad.l - pad.r);
	const bw = (W - pad.l - pad.r) / BINS;
	const y0 = H - pad.b;
	return (
		<svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`avg ${Math.round(avg)}ms, p99 ${Math.round(p99)}ms`} style={{ display: 'block' }}>
			{bins.map((c, i) => {
				const h = (Math.sqrt(c) / max) * (y0 - pad.t);
				const mid = Math.exp(lo + ((i + 0.5) / BINS) * (hi - lo));
				return (
					<rect
						key={i}
						x={pad.l + i * bw + 1}
						y={y0 - h}
						width={bw - 2}
						height={h}
						fill={mid > 300 ? OP.pager : OP.amber}
						opacity={c ? 0.85 : 0}
						style={{ transition: 'height 0.35s ease, y 0.35s ease' }}
					/>
				);
			})}
			<line x1={pad.l} x2={W - pad.r} y1={y0} y2={y0} stroke={OP.rule2} />
			{[20, 100, 500, 1000, 5000].map((v, i, all) => (
				<text
					key={v}
					x={x(v)}
					y={H - 6}
					fill={OP.dim2}
					fontFamily={OP.font}
					fontSize="12"
					textAnchor={i === 0 ? 'start' : i === all.length - 1 ? 'end' : 'middle'}>
					{v >= 1000 ? `${v / 1000}s` : `${v}ms`}
				</text>
			))}
			<line x1={x(avg)} x2={x(avg)} y1={pad.t - 6} y2={y0} stroke={OP.fg} strokeDasharray="4 4" />
			<text x={x(avg) - 6} y={pad.t - 8} fill={OP.fg} fontFamily={OP.font} fontSize="12" textAnchor="end">
				{avgLabel}
			</text>
			<line x1={x(p99)} x2={x(p99)} y1={pad.t - 6} y2={y0} stroke={OP.pagerText} strokeWidth="2" />
			<text
				x={x(p99) > W - 50 ? x(p99) - 6 : x(p99) + 6}
				y={pad.t - 8}
				fill={OP.pagerText}
				fontFamily={OP.font}
				fontSize="12"
				textAnchor={x(p99) > W - 50 ? 'end' : 'start'}>
				p99
			</text>
		</svg>
	);
}
