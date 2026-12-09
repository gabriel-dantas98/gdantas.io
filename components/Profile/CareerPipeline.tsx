import React, { useRef, useState } from 'react';
import posthog from 'posthog-js';

import { OP } from '~/components/Operator';
import { useT } from '~/lib/i18n';
import { CURRENT_LAYER_ID, STAGES, STAGE_OF, jobId, took, type CareerLayer } from './careerLayers';

// /timeline: a versão completa do pipeline da home. Cada fase da carreira é um
// job; clique num job (ou use as setas) e o painel abre o log inteiro: o que
// entrou, a stack, de qual job ele precisou (needs) e qual ele destravou.

type Input = 'job' | 'keyboard' | 'dependency';

export function CareerPipeline({ layers }: { layers: CareerLayer[] }) {
	const t = useT();
	const [selected, setSelected] = useState(CURRENT_LAYER_ID);
	const jobs = useRef<Record<string, HTMLButtonElement | null>>({});
	const idx = Math.max(
		0,
		layers.findIndex((l) => l.id === selected),
	);
	const layer = layers[idx];
	const prev = idx > 0 ? layers[idx - 1] : null;
	const next = idx < layers.length - 1 ? layers[idx + 1] : null;
	const role = (id: string) => t(`homeV2.trajectory.layers.${id}.role`);
	const k = (key: string) => t(`homeV2.trajectory.${key}`);
	const d = (key: string) => t(`profileV2.timeline.${key}`);

	const select = (id: string, input: Input) => {
		if (id === selected) return;
		setSelected(id);
		const l = layers.find((x) => x.id === id);
		posthog.capture('timeline_layer_selected', { layer_id: id, year: l?.year, input });
	};

	// Setas andam pelo pipeline na ordem de execução (mais antigo → atual).
	const onKey = (e: React.KeyboardEvent, i: number) => {
		const last = layers.length - 1;
		let n = -1;
		if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = i === last ? 0 : i + 1;
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = i === 0 ? last : i - 1;
		else if (e.key === 'Home') n = 0;
		else if (e.key === 'End') n = last;
		if (n < 0) return;
		e.preventDefault();
		jobs.current[layers[n].id]?.focus();
		select(layers[n].id, 'keyboard');
	};

	const log = d(`layers.${layer.id}.log`).split('\n').filter(Boolean);
	const stack = d(`layers.${layer.id}.stack`).split(' · ').filter(Boolean);
	const duration = took(layer, next ?? undefined);
	const passed = layers.length - 1;

	return (
		<div className="cp">
			<div className="cp-run">
				<div className="cp-bar">
					<span className="cp-spin" aria-hidden />
					<span style={{ color: OP.fg }}>career.yml</span>
					<span>· on: push · main</span>
					<span className="cp-sum">
						<span style={{ color: OP.ok }}>
							✓ {passed} {k('passed')}
						</span>{' '}
						· <span style={{ color: OP.amber }}>● 1 {k('running')}</span>
					</span>
				</div>

				<div className="cp-pipe" role="tablist" aria-label={d('tablist')}>
					{STAGES.map((stage) => (
						<div key={stage} className="cp-stage" role="presentation">
							<div className="cp-stage-name">{k(`stages.${stage}`)}</div>
							{layers
								.filter((l) => STAGE_OF[l.id] === stage)
								.map((job) => {
									const i = layers.indexOf(job);
									const on = job.id === layer.id;
									const running = job.id === CURRENT_LAYER_ID;
									return (
										<button
											key={job.id}
											ref={(el) => {
												jobs.current[job.id] = el;
											}}
											type="button"
											role="tab"
											id={`cp-tab-${job.id}`}
											aria-selected={on}
											aria-controls="cp-panel"
											tabIndex={on ? 0 : -1}
											onClick={() => select(job.id, 'job')}
											onKeyDown={(e) => onKey(e, i)}
											className={`cp-job${on ? ' is-on' : ''}${running ? ' is-running' : ''}`}>
											<span className="cp-job-top">
												<span className={running ? 'cp-dot-run' : 'cp-ok'} aria-hidden>
													{running ? '' : '✓'}
												</span>
												<span className="cp-job-co">{job.company}</span>
											</span>
											<span className="cp-job-role">{role(job.id)}</span>
											<span className="cp-job-meta">{job.year}</span>
										</button>
									);
								})}
						</div>
					))}
				</div>

				<div role="tabpanel" id="cp-panel" aria-labelledby={`cp-tab-${layer.id}`} className="cp-panel" key={layer.id}>
					<div className="cp-cmd">
						<span style={{ color: OP.dim2 }}>$ </span>gh run view career --job {jobId(layer)} --log
					</div>

					<div className="cp-cols">
						<div>
							<div className="cp-meta">
								<span style={{ color: OP.dim2 }}>{layer.ym}</span>
								<span style={{ color: OP.dim2 }}>sha {layer.sha}</span>
								{duration ? (
									<span style={{ color: OP.ok }}>
										✓ {k('passed')} · {k('took')} {duration}
									</span>
								) : (
									<span style={{ color: OP.amber }}>● {k('running')}</span>
								)}
							</div>
							<h3 className="cp-role">{role(layer.id)}</h3>
							{layer.url && (
								<a
									href={layer.url}
									target="_blank"
									rel="noopener noreferrer"
									className="cp-company"
									onClick={() => posthog.capture('timeline_link_clicked', { title: layer.title, year: layer.year })}>
									@ {layer.company} ↗
								</a>
							)}
							<p className="cp-unlock">{k(`layers.${layer.id}.unlock`)}</p>

							<div className="cp-label">{d('logLabel')}</div>
							<ol className="cp-log">
								{log.map((line, i) => (
									<li key={i}>
										<span className="cp-ln" aria-hidden>
											{String(i + 1).padStart(2, '0')}
										</span>
										{line}
									</li>
								))}
							</ol>
						</div>

						<div className="cp-side">
							<div className="cp-label" style={{ marginTop: 0 }}>
								{d('stackLabel')}
							</div>
							<div className="cp-chips">
								{stack.map((s) => (
									<span key={s}>{s}</span>
								))}
							</div>

							<div className="cp-label">needs</div>
							{prev ? (
								<button type="button" className="cp-dep" onClick={() => select(prev.id, 'dependency')}>
									<span className="cp-dep-id">← {jobId(prev)}</span>
									{prev.year} · {role(prev.id)}
								</button>
							) : (
								<span className="cp-dep cp-dep--none">{d('bedrock')}</span>
							)}

							<div className="cp-label">{d('unblocksLabel')}</div>
							{next ? (
								<button type="button" className="cp-dep" onClick={() => select(next.id, 'dependency')}>
									<span className="cp-dep-id">→ {jobId(next)}</span>
									{next.year} · {role(next.id)}
								</button>
							) : (
								<span className="cp-dep cp-dep--none">{d('building')}</span>
							)}
						</div>
					</div>
				</div>
			</div>

			<div className="cp-foot">
				{t('timeline.footerPromptPre')}{' '}
				<span style={{ color: OP.amber }}>
					{layers.length} {t('timeline.footerCommits')}
				</span>{' '}
				{t('timeline.footerNote')}
			</div>

			<style jsx>{`
				.cp {
					margin-top: 56px;
				}
				.cp-run {
					border: 1px solid ${OP.rule2};
					border-radius: 10px;
					background: ${OP.bg2};
					overflow: hidden;
				}
				.cp-bar {
					display: flex;
					flex-wrap: wrap;
					align-items: center;
					gap: 10px;
					padding: 12px 18px;
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim2};
				}
				.cp-sum {
					margin-left: auto;
				}
				.cp-spin,
				.cp-dot-run {
					display: inline-block;
					flex: none;
					width: 10px;
					height: 10px;
					border-radius: 50%;
					border: 2px solid ${OP.amber};
					border-right-color: transparent;
					animation: cp-spin 0.9s linear infinite;
				}
				@keyframes cp-spin {
					to {
						transform: rotate(360deg);
					}
				}
				.cp-pipe {
					display: grid;
					grid-template-columns: repeat(${STAGES.length}, minmax(150px, 1fr));
					overflow-x: auto;
					padding: 22px 18px 26px;
					background-image: radial-gradient(${OP.dotGrid} 1px, transparent 1px);
					background-size: 14px 14px;
				}
				.cp-stage {
					position: relative;
					display: flex;
					flex-direction: column;
					gap: 10px;
					padding: 0 7px;
				}
				.cp-stage + .cp-stage::before {
					content: '';
					position: absolute;
					left: -7px;
					top: 58px;
					width: 14px;
					height: 2px;
					background: ${OP.rule2};
				}
				.cp-stage-name {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.12em;
					text-transform: uppercase;
					color: ${OP.dim2};
					padding-bottom: 4px;
				}
				.cp-job {
					display: flex;
					flex-direction: column;
					gap: 4px;
					text-align: left;
					padding: 10px;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					background: ${OP.bg};
					color: ${OP.fg};
					cursor: pointer;
					font: inherit;
					transition: border-color 0.2s, background 0.2s, transform 0.2s;
				}
				.cp-job:hover {
					border-color: ${OP.amberLine};
				}
				.cp-job:focus-visible,
				.cp-dep:focus-visible {
					outline: 2px solid ${OP.amber};
					outline-offset: 2px;
				}
				.cp-job:active {
					transform: translateY(1px);
				}
				.cp-job.is-on {
					border-color: ${OP.amber};
					background: ${OP.amberWash};
				}
				.cp-job.is-running {
					border-style: dashed;
				}
				.cp-job-top {
					display: flex;
					align-items: center;
					gap: 6px;
					font-family: ${OP.font};
					font-size: 12.5px;
					letter-spacing: -0.02em;
					font-weight: 600;
				}
				.cp-job-co {
					min-width: 0;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}
				.cp-ok {
					display: inline-grid;
					flex: none;
					place-items: center;
					width: 14px;
					height: 14px;
					border-radius: 50%;
					background: ${OP.ok};
					color: ${OP.bg};
					font-size: 10px;
				}
				.cp-job-role {
					font-family: ${OP.sans};
					font-size: 13px;
					line-height: 1.35;
					color: ${OP.dim};
				}
				.cp-job-meta {
					font-family: ${OP.font};
					font-size: 11px;
					color: ${OP.dim2};
				}
				.cp-panel {
					border-top: 1px solid ${OP.rule};
					background: ${OP.bg};
					padding: 22px 26px 28px;
					animation: cp-in 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
				}
				@keyframes cp-in {
					from {
						opacity: 0;
						transform: translateY(6px);
					}
					to {
						opacity: 1;
						transform: none;
					}
				}
				.cp-cmd {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
					overflow-wrap: anywhere;
				}
				.cp-cols {
					display: grid;
					grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
					gap: 48px;
					margin-top: 18px;
				}
				.cp-meta {
					display: flex;
					flex-wrap: wrap;
					gap: 6px 16px;
					font-family: ${OP.font};
					font-size: 12px;
				}
				.cp-role {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 600;
					font-size: clamp(26px, 3vw, 34px);
					line-height: 1.1;
					letter-spacing: -0.02em;
					color: ${OP.fg};
					margin: 12px 0 0;
				}
				.cp-company {
					display: inline-block;
					margin-top: 8px;
					font-family: ${OP.font};
					font-size: 14px;
					color: ${OP.dim};
					text-decoration: none;
					border-bottom: 1px dashed ${OP.rule2};
				}
				.cp-company:hover {
					color: ${OP.amber};
				}
				.cp-unlock {
					font-family: ${OP.sans};
					font-size: 18px;
					line-height: 1.6;
					color: ${OP.fg};
					margin: 18px 0 0;
					max-width: 62ch;
				}
				.cp-label {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
					margin: 24px 0 10px;
				}
				.cp-log {
					list-style: none;
					margin: 0;
					padding: 12px 0;
					background: ${OP.bg2};
					border: 1px solid ${OP.rule};
					border-radius: 6px;
				}
				.cp-log li {
					display: flex;
					gap: 14px;
					padding: 3px 16px;
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.55;
					color: ${OP.dim};
				}
				.cp-ln {
					flex: none;
					font-family: ${OP.font};
					font-size: 12px;
					line-height: 25px;
					color: ${OP.dim2};
				}
				.cp-chips {
					display: flex;
					flex-wrap: wrap;
					gap: 6px;
				}
				.cp-chips span {
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.codeFg};
					background: ${OP.bg3};
					border: 1px solid ${OP.rule};
					border-radius: 6px;
					padding: 4px 9px;
				}
				.cp-dep {
					display: block;
					width: 100%;
					text-align: left;
					font-family: ${OP.sans};
					font-size: 14px;
					line-height: 1.45;
					color: ${OP.fg};
					background: transparent;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					padding: 10px 12px;
					cursor: pointer;
					transition: border-color 0.2s, background 0.2s;
				}
				button.cp-dep:hover {
					border-color: ${OP.amberLine};
					background: ${OP.amberWash};
				}
				.cp-dep-id {
					display: block;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.amber};
					margin-bottom: 4px;
				}
				.cp-dep--none {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim2};
					border-style: dashed;
					cursor: default;
				}
				.cp-foot {
					margin-top: 18px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim};
				}
				@media (max-width: 860px) {
					.cp {
						margin-top: 40px;
					}
					.cp-pipe {
						grid-template-columns: minmax(0, 1fr);
						gap: 18px;
					}
					.cp-stage {
						padding: 0;
					}
					.cp-stage + .cp-stage::before {
						left: 18px;
						top: -14px;
						width: 2px;
						height: 10px;
					}
					.cp-sum {
						margin-left: 0;
						width: 100%;
					}
					.cp-panel {
						padding: 20px 16px 24px;
					}
					.cp-cols {
						grid-template-columns: minmax(0, 1fr);
						gap: 8px;
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.cp-spin,
					.cp-dot-run,
					.cp-panel {
						animation: none;
					}
				}
			`}</style>
		</div>
	);
}
