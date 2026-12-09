import React from 'react';

import { OP } from '~/components/Operator';

// Grupo de filtros em forma de flags de CLI: `--tipo` seguido de opções
// clicáveis. Um valor ativo por grupo; `aria-pressed` marca o escolhido.

export interface ChipOption {
	value: string;
	label: string;
	count?: number;
}

export function ChipGroup({
	name,
	options,
	value,
	onChange,
}: {
	name: string;
	options: ChipOption[];
	value: string;
	onChange: (value: string) => void;
}) {
	return (
		<div className="cg" role="group" aria-label={name}>
			<span className="cg-name">--{name}</span>
			<div className="cg-opts">
				{options.map((o) => {
					const on = o.value === value;
					return (
						<button
							key={o.value}
							type="button"
							aria-pressed={on}
							className={`cg-chip ${on ? 'is-on' : ''}`}
							onClick={() => onChange(o.value)}>
							{o.label}
							{typeof o.count === 'number' && <span className="cg-count">{o.count}</span>}
						</button>
					);
				})}
			</div>
			<style jsx>{`
				.cg {
					display: grid;
					grid-template-columns: 120px minmax(0, 1fr);
					gap: 12px;
					align-items: baseline;
				}
				.cg-name {
					font-family: ${OP.font};
					font-size: 12px;
					letter-spacing: 0.06em;
					color: ${OP.dim2};
					padding-top: 8px;
				}
				.cg-opts {
					display: flex;
					flex-wrap: wrap;
					gap: 6px;
				}
				.cg-chip {
					display: inline-flex;
					align-items: center;
					gap: 8px;
					min-height: 34px;
					padding: 6px 12px;
					font-family: ${OP.font};
					font-size: 12.5px;
					letter-spacing: 0.02em;
					color: ${OP.dim};
					background: transparent;
					border: 1px solid ${OP.rule2};
					border-radius: 999px;
					cursor: pointer;
					transition: border-color 140ms ease, color 140ms ease, background 140ms ease;
				}
				.cg-chip:hover,
				.cg-chip:focus-visible {
					color: ${OP.fg};
					border-color: ${OP.amberLine};
					outline: none;
				}
				.cg-chip.is-on {
					color: ${OP.bg};
					background: ${OP.amber};
					border-color: ${OP.amber};
				}
				.cg-count {
					font-size: 11px;
					opacity: 0.7;
				}
				@media (max-width: 760px) {
					.cg {
						grid-template-columns: minmax(0, 1fr);
						gap: 6px;
					}
					.cg-name {
						padding-top: 0;
					}
				}
			`}</style>
		</div>
	);
}
