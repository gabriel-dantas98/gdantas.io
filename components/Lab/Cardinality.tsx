import React, { useState } from 'react';

import { OP } from '~/components/Operator';
import { useI18n, useT } from '~/lib/i18n';
import { labStarted, labTrack } from './track';
import { LabSection, Panel, chipStyle } from './ui';

// Explosão de cardinalidade: uma métrica, labels que você liga e desliga.
// Cada label multiplica as séries. Os primeiros são inofensivos; o último é
// o que derruba o Prometheus numa sexta à tarde.

const LABELS = [
	{ key: 'method', values: 5 },
	{ key: 'status_code', values: 12 },
	{ key: 'route', values: 40 },
	{ key: 'region', values: 3 },
	{ key: 'pod', values: 60 },
	{ key: 'customer_id', values: 25000 },
] as const;

// Ordem de grandeza: ~3KB por série ativa na memória do Prometheus.
const BYTES_PER_SERIES = 3 * 1024;

type Level = 'fine' | 'warm' | 'hot' | 'dead';

export function LabCardinality() {
	const t = useT();
	const { locale } = useI18n();
	const k = (key: string) => t(`lab.cardinality.${key}`);
	const [on, setOn] = useState<Record<string, boolean>>({ method: true, status_code: true });

	const series = LABELS.reduce((acc, l) => (on[l.key] ? acc * l.values : acc), 1);
	const level: Level = series < 5_000 ? 'fine' : series < 200_000 ? 'warm' : series < 5_000_000 ? 'hot' : 'dead';
	const color = level === 'fine' ? OP.ok : level === 'warm' ? OP.amber : OP.pagerText;
	const nf = (n: number, d = 0) => n.toLocaleString(locale === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: d });
	const mem = series * BYTES_PER_SERIES;
	const memLabel =
		mem >= 1024 ** 4
			? `${nf(mem / 1024 ** 4, 1)} TB`
			: mem >= 1024 ** 3
			? `${nf(mem / 1024 ** 3, 1)} GB`
			: mem >= 1024 ** 2
			? `${nf(mem / 1024 ** 2, 1)} MB`
			: `${nf(mem / 1024)} KB`;
	// Barra em log10: 1 série → 0%, 1 bilhão → 100%.
	const fill = Math.min(100, (Math.log10(series) / 9) * 100);

	const toggle = (key: string) => {
		labStarted('cardinality');
		const next = { ...on, [key]: !on[key] };
		setOn(next);
		const s = LABELS.reduce((acc, l) => (next[l.key] ? acc * l.values : acc), 1);
		labTrack('lab_cardinality_toggled', { label: key, enabled: !!next[key], series: s });
	};

	const active = LABELS.filter((l) => on[l.key]);

	return (
		<LabSection id="cardinalidade" label={k('eyebrow')} title={k('title')} sub={k('sub')}>
			<Panel style={{ padding: '28px 28px 24px' }}>
				<div className="cd-query">
					<span style={{ color: OP.violetText }}>http_requests_total</span>
					<span style={{ color: OP.dim2 }}>{'{'}</span>
					{active.map((l, i) => (
						<span key={l.key}>
							<span style={{ color: l.key === 'customer_id' ? OP.pagerText : OP.amber }}>{l.key}</span>
							<span style={{ color: OP.dim2 }}>=&quot;…&quot;</span>
							{i < active.length - 1 && <span style={{ color: OP.dim2 }}>, </span>}
						</span>
					))}
					<span style={{ color: OP.dim2 }}>{'}'}</span>
				</div>

				<div className="cd-chips">
					{LABELS.map((l) => (
						<button
							key={l.key}
							type="button"
							aria-pressed={!!on[l.key]}
							style={chipStyle(!!on[l.key], l.key === 'customer_id' ? OP.pagerText : OP.amber)}
							onClick={() => toggle(l.key)}>
							{l.key} <span style={{ opacity: 0.6 }}>×{nf(l.values)}</span>
						</button>
					))}
				</div>

				<div className="cd-out">
					<div>
						<div className="cd-label">{k('series')}</div>
						<div className="cd-num" style={{ color }}>
							{nf(series)}
						</div>
					</div>
					<div>
						<div className="cd-label">{k('memory')}</div>
						<div className="cd-num" style={{ color }}>
							~{memLabel}
						</div>
					</div>
				</div>
				<div className="cd-bar" aria-hidden>
					<span style={{ width: `${fill}%`, background: color }} />
				</div>
				<p aria-live="polite" className="cd-verdict" style={{ color }}>
					▸ {k(`level.${level}`)}
				</p>
				<p className="cd-note">{k('note')}</p>
			</Panel>
			<style jsx>{`
				.cd-query {
					font-family: ${OP.font};
					font-size: 14px;
					line-height: 1.6;
					padding: 12px 14px;
					background: ${OP.bg};
					border: 1px solid ${OP.rule};
					overflow-wrap: anywhere;
				}
				.cd-chips {
					display: flex;
					flex-wrap: wrap;
					gap: 8px;
					margin-top: 18px;
				}
				.cd-out {
					display: grid;
					grid-template-columns: repeat(2, minmax(0, 1fr));
					gap: 16px;
					margin-top: 26px;
				}
				.cd-label {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.1em;
					color: ${OP.dim2};
				}
				.cd-num {
					font-family: ${OP.font};
					font-stretch: 75%;
					font-weight: 600;
					font-size: clamp(26px, 3.4vw, 44px);
					margin-top: 4px;
					font-variant-numeric: tabular-nums;
					transition: color 0.3s;
				}
				.cd-bar {
					height: 6px;
					border-radius: 99px;
					background: ${OP.bg4};
					margin-top: 18px;
					overflow: hidden;
				}
				.cd-bar span {
					display: block;
					height: 100%;
					transition: width 0.45s cubic-bezier(0.16, 1, 0.3, 1), background 0.3s;
				}
				.cd-verdict {
					font-family: ${OP.font};
					font-size: 14px;
					line-height: 1.55;
					margin: 14px 0 0;
					min-height: 22px;
				}
				@media (max-width: 520px) {
					.cd-out {
						grid-template-columns: minmax(0, 1fr);
						gap: 12px;
					}
				}
				.cd-note {
					font-family: ${OP.sans};
					font-size: 13px;
					color: ${OP.dim2};
					margin: 10px 0 0;
				}
			`}</style>
		</LabSection>
	);
}
