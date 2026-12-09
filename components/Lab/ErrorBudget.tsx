import React, { useEffect, useMemo, useRef, useState } from 'react';

import { OP } from '~/components/Operator';
import { useI18n, useT } from '~/lib/i18n';
import { labStarted, labTrack } from './track';
import { LabSection, Panel, chipStyle } from './ui';

const SLOS = [99, 99.5, 99.9, 99.95, 99.99];
const MONTH_MIN = 30 * 24 * 60;

// Slider em escala log: 0 → 0,001%, 100 → 5%. Erro baixo precisa de
// resolução; erro alto só precisa doer.
const toRate = (v: number) => 0.001 * Math.pow(5000, v / 100);
const toSlider = (rate: number) => (Math.log(rate / 0.001) / Math.log(5000)) * 100;

type Status = 'chill' | 'ok' | 'warn' | 'fire' | 'tooStrict';

export function budgetMath(slo: number, ratePct: number) {
	const allowed = 100 - slo; // % de erro permitido
	const budgetMin = (MONTH_MIN * allowed) / 100;
	const burn = ratePct / allowed;
	const exhaustMin = burn > 0 ? MONTH_MIN / burn : Infinity;
	const leftPct = Math.max(0, 1 - burn) * 100;
	let status: Status = 'chill';
	if (burn >= 50 && slo >= 99.99) status = 'tooStrict';
	else if (burn >= 6) status = 'fire';
	else if (burn > 1) status = 'warn';
	else if (burn >= 0.5) status = 'ok';
	return { budgetMin, burn, exhaustMin, leftPct, status };
}

const STATUS_COLOR: Record<Status, string> = {
	chill: OP.ok,
	ok: OP.ok,
	warn: OP.amber,
	fire: OP.pagerText,
	tooStrict: OP.pagerText,
};

export function LabErrorBudget() {
	const t = useT();
	const { locale } = useI18n();
	const [slo, setSlo] = useState(99.9);
	const [slider, setSlider] = useState(() => toSlider(0.05));
	const rate = toRate(slider);
	const m = useMemo(() => budgetMath(slo, rate), [slo, rate]);
	const timer = useRef<number>();

	// Evento só depois que a pessoa solta o controle (debounce), não a cada pixel.
	const touched = useRef(false);
	useEffect(() => {
		if (!touched.current) return;
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => {
			labTrack('lab_slo_adjusted', {
				slo,
				error_rate: Number(rate.toFixed(4)),
				burn_rate: Number(m.burn.toFixed(2)),
				status: m.status,
			});
		}, 700);
		return () => window.clearTimeout(timer.current);
	}, [slo, rate, m.burn, m.status]);

	const touch = () => {
		touched.current = true;
		labStarted('slo');
	};

	const nf = (n: number, d = 1) =>
		n.toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: d });
	const dur = (min: number) => {
		if (!isFinite(min)) return t('lab.slo.never');
		if (min >= 60 * 24) return `${nf(min / 1440)}${t('lab.slo.days')}`;
		if (min >= 60) return `${nf(min / 60)}${t('lab.slo.hours')}`;
		return `${nf(min, min < 10 ? 1 : 0)} ${t('lab.slo.minutes')}`;
	};

	const color = STATUS_COLOR[m.status];
	const exhaustDay = Math.min(30, 30 / Math.max(m.burn, 1e-9));

	return (
		<LabSection id="slo" label={t('lab.slo.eyebrow')} title={t('lab.slo.title')} sub={t('lab.slo.sub')}>
			<Panel style={{ padding: '28px 28px 24px' }}>
				<div className="slo-grid">
					<div className="slo-controls">
						<div className="slo-label">{t('lab.slo.target')}</div>
						<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
							{SLOS.map((s) => (
								<button
									key={s}
									type="button"
									aria-pressed={s === slo}
									onClick={() => {
										touch();
										setSlo(s);
									}}
									style={chipStyle(s === slo)}>
									{nf(s, 2)}%
								</button>
							))}
						</div>

						<label className="slo-label" htmlFor="slo-rate" style={{ display: 'block', marginTop: 28 }}>
							{t('lab.slo.errorRate')}
							<span style={{ float: 'right', color: OP.fg, fontVariantNumeric: 'tabular-nums' }}>
								{nf(rate, rate < 0.01 ? 4 : rate < 1 ? 3 : 2)}%
							</span>
						</label>
						<input
							id="slo-rate"
							className="slo-range"
							type="range"
							min={0}
							max={100}
							step={0.5}
							value={slider}
							onChange={(e) => {
								touch();
								setSlider(Number(e.target.value));
							}}
							style={{ ['--p' as any]: `${slider}%`, ['--c' as any]: color }}
						/>

						<div className="slo-stats">
							<Metric label={t('lab.slo.budget')} value={dur(m.budgetMin)} />
							<Metric label={t('lab.slo.burnRate')} value={`${nf(m.burn, m.burn < 10 ? 2 : 0)}×`} color={color} />
							<Metric
								label={m.burn > 1 ? t('lab.slo.exhausts') : t('lab.slo.left')}
								value={m.burn > 1 ? dur(m.exhaustMin) : `${nf(m.leftPct, 0)}%`}
								color={m.burn > 1 ? color : OP.ok}
							/>
						</div>
					</div>

					<div className="slo-chart">
						<BurnChart burn={m.burn} color={color} exhaustDay={exhaustDay} />
						<p
							aria-live="polite"
							style={{
								fontFamily: OP.font,
								fontSize: 14,
								lineHeight: 1.55,
								color,
								margin: '14px 0 0',
								minHeight: 44,
							}}>
							▸ 
							{t(`lab.slo.status.${m.status}`)}
						</p>
					</div>
				</div>
			</Panel>
			<style jsx>{`
				.slo-grid {
					display: grid;
					grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
					gap: 40px;
					align-items: start;
				}
				.slo-label {
					font-family: ${OP.font};
					font-size: 12px;
					letter-spacing: 0.12em;
					color: ${OP.dim2};
				}
				.slo-range {
					width: 100%;
					margin: 16px 0 0;
					appearance: none;
					-webkit-appearance: none;
					height: 28px;
					background: transparent;
					cursor: pointer;
					touch-action: pan-y;
				}
				.slo-range::-webkit-slider-runnable-track {
					height: 6px;
					border-radius: 99px;
					background: linear-gradient(90deg, var(--c) var(--p), ${OP.bg4} var(--p));
				}
				.slo-range::-moz-range-track {
					height: 6px;
					border-radius: 99px;
					background: linear-gradient(90deg, var(--c) var(--p), ${OP.bg4} var(--p));
				}
				.slo-range::-webkit-slider-thumb {
					-webkit-appearance: none;
					width: 22px;
					height: 22px;
					margin-top: -8px;
					border-radius: 99px;
					background: ${OP.fg};
					border: 3px solid var(--c);
				}
				.slo-range::-moz-range-thumb {
					width: 18px;
					height: 18px;
					border-radius: 99px;
					background: ${OP.fg};
					border: 3px solid var(--c);
				}
				.slo-range:focus-visible {
					outline: 2px solid ${OP.amber};
					outline-offset: 4px;
				}
				.slo-stats {
					display: grid;
					grid-template-columns: repeat(3, minmax(0, 1fr));
					gap: 12px;
					margin-top: 28px;
				}
				@media (max-width: 860px) {
					.slo-grid {
						grid-template-columns: minmax(0, 1fr);
						gap: 28px;
					}
				}
				@media (max-width: 760px) {
					.slo-stats {
						gap: 8px;
					}
				}
			`}</style>
		</LabSection>
	);
}

function Metric({ label, value, color = OP.fg }: { label: string; value: string; color?: string }) {
	return (
		<div style={{ minWidth: 0 }}>
			<div
				style={{
					fontFamily: OP.font,
					fontSize: 11,
					letterSpacing: '.1em',
					color: OP.dim2,
					minHeight: 28,
				}}>
				{label}
			</div>
			<div
				style={{
					fontFamily: OP.font,
					fontStretch: '75%',
					fontWeight: 600,
					fontSize: 'clamp(22px, 2.4vw, 30px)',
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

// Burndown de 30 dias: 100% no dia 0, cai na inclinação do burn rate. Depois
// de zerar, a linha corre no chão em magenta (é o "devendo").
function BurnChart({ burn, color, exhaustDay }: { burn: number; color: string; exhaustDay: number }) {
	const W = 520;
	const H = 220;
	const pad = { l: 34, r: 12, t: 12, b: 26 };
	const x = (d: number) => pad.l + (d / 30) * (W - pad.l - pad.r);
	const y = (p: number) => pad.t + (1 - p) * (H - pad.t - pad.b);
	const endP = Math.max(0, 1 - burn);
	const line =
		burn > 1
			? `M${x(0)},${y(1)} L${x(exhaustDay)},${y(0)} L${x(30)},${y(0)}`
			: `M${x(0)},${y(1)} L${x(30)},${y(endP)}`;
	const area =
		burn > 1
			? `M${x(0)},${y(0)} L${x(0)},${y(1)} L${x(exhaustDay)},${y(0)} Z`
			: `M${x(0)},${y(0)} L${x(0)},${y(1)} L${x(30)},${y(endP)} L${x(30)},${y(0)} Z`;
	return (
		<svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`burn ${burn.toFixed(2)}x`} style={{ display: 'block' }}>
			{[0, 0.5, 1].map((p) => (
				<g key={p}>
					<line x1={pad.l} x2={W - pad.r} y1={y(p)} y2={y(p)} stroke={OP.rule2} strokeDasharray="3 5" />
					<text x={pad.l - 8} y={y(p) + 4} fill={OP.dim2} fontSize="11" textAnchor="end" fontFamily="monospace">
						{p * 100}%
					</text>
				</g>
			))}
			{[0, 10, 20, 30].map((d) => (
				<text key={d} x={x(d)} y={H - 6} fill={OP.dim2} fontSize="11" textAnchor="middle" fontFamily="monospace">
					d{d}
				</text>
			))}
			{/* referência: gastar exatamente o orçamento no mês */}
			<line x1={x(0)} y1={y(1)} x2={x(30)} y2={y(0)} stroke={OP.dim2} strokeOpacity={0.5} strokeDasharray="2 4" />
			<path d={area} fill={color} fillOpacity={0.12} className="burn-anim" />
			<path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" className="burn-anim" />
			{burn > 1 && exhaustDay < 30 && (
				<line x1={x(exhaustDay)} y1={y(0)} x2={x(30)} y2={y(0)} stroke={OP.pager} strokeWidth={4} strokeLinecap="round" />
			)}
			<style>{`
				.burn-anim { transition: d .25s ease-out; }
				@media (prefers-reduced-motion: reduce) { .burn-anim { transition: none; } }
			`}</style>
		</svg>
	);
}
