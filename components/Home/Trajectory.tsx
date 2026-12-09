import Link from 'next/link';
import posthog from 'posthog-js';
import { useState } from 'react';

import { OP, useReveal } from '~/components/Operator';
import { CAREER_LAYERS, CURRENT_LAYER_ID, STAGES, STAGE_OF, jobId, took } from '~/components/Profile/careerLayers';
import { useI18n, withLocale } from '~/lib/i18n';
import { Citation } from './Citation';

// Trajetória como pipeline de CI/CD: cada fase da carreira é um job que
// passou e virou artefato pra próxima; a fase atual é o job que ainda está
// rodando. Clicar num job abre o "log" dele (o que aquela fase destravou).
// Dados em components/Profile/careerLayers (mesma fonte da /timeline).

export function TrajectorySection() {
	const { t, locale } = useI18n();
	const k = (key: string) => t(`homeV2.trajectory.${key}`);
	const [selected, setSelected] = useState(CURRENT_LAYER_ID);
	const headRef = useReveal({ y: 18 });
	const pipeRef = useReveal({ stagger: 0.07, y: 14, delay: 0.1, scroll: true });

	const layers = CAREER_LAYERS;
	const sel = layers.find((l) => l.id === selected) ?? layers[layers.length - 1];
	const selIndex = layers.indexOf(sel);
	const selTook = took(sel, layers[selIndex + 1]);
	const stageName = (s: string) => k(`stages.${s}`);

	return (
		<section id="trajetoria" className="tj">
			<div className="tj-wrap">
				<div ref={headRef} className="tj-head">
					<div className="tj-eyebrow">{k('eyebrow')}</div>
					<h2 className="tj-title">
						{k('titlePre')} <span style={{ color: OP.amber }}>{k('titleEm')}</span> {k('titlePost')}
					</h2>
					<p className="tj-lede">{k('lede')}</p>
				</div>

				<div className="tj-run">
					<div className="tj-run-bar">
						<span className="tj-spin" aria-hidden />
						<span style={{ color: OP.fg }}>career.yml</span>
						<span>· on: push · main</span>
						<span className="tj-run-hint">{k('hint')}</span>
					</div>

					<div ref={pipeRef} className="tj-pipe" role="list">
						{STAGES.map((stage) => {
							const jobs = layers.filter((l) => STAGE_OF[l.id] === stage);
							return (
								<div key={stage} className="tj-stage" role="listitem">
									<div className="tj-stage-name">{stageName(stage)}</div>
									{jobs.map((job) => {
										const running = job.id === CURRENT_LAYER_ID;
										const on = job.id === sel.id;
										return (
											<button
												key={job.id}
												type="button"
												className={`tj-job ${on ? 'is-on' : ''} ${running ? 'is-running' : ''}`}
												aria-pressed={on}
												onClick={() => {
													setSelected(job.id);
													posthog.capture('trajectory_job_opened', { job: job.id, year: job.year });
												}}>
												<span className="tj-job-top">
													<span className={running ? 'tj-dot-run' : 'tj-ok'} aria-hidden>
														{running ? '' : '✓'}
													</span>
													<span className="tj-job-co">{job.company}</span>
												</span>
												<span className="tj-job-role">{k(`layers.${job.id}.role`)}</span>
												<span className="tj-job-meta">{job.year}</span>
											</button>
										);
									})}
								</div>
							);
						})}
					</div>

					{/* Log do job selecionado */}
					<div className="tj-log" aria-live="polite">
						<div className="tj-log-cmd">
							<span style={{ color: OP.dim2 }}>$ </span>gh run view career --job {jobId(sel)} --log
						</div>
						<div className="tj-log-line">
							<span className="tj-log-ts">{sel.ym}</span>
							<span style={{ color: OP.fg, fontWeight: 600 }}>{k(`layers.${sel.id}.role`)}</span>
							<a
								href={sel.url}
								target="_blank"
								rel="noopener noreferrer"
								onClick={() =>
									posthog.capture('trajectory_item_clicked', { title: sel.title, year: sel.year })
								}>
								@ {sel.company} ↗
							</a>
						</div>
						<p className="tj-log-body">{k(`layers.${sel.id}.unlock`)}</p>
						<div className="tj-log-status">
							{selTook ? (
								<>
									<span style={{ color: OP.ok }}>✓ {k('passed')}</span> · {k('took')} {selTook}
								</>
							) : (
								<span style={{ color: OP.amber }}>● {k('running')}</span>
							)}
						</div>
					</div>
				</div>

				<Citation id="accelerate" style={{ marginTop: 28 }} />

				<Link
					href={withLocale('/timeline', locale)}
					onClick={() => posthog.capture('trajectory_cta_clicked', { locale })}
					className="tj-cta">
					$ {k('cta')} →
				</Link>
			</div>

			<style jsx>{`
				.tj {
					padding: 144px 0;
					background: ${OP.bg};
					color: ${OP.fg};
				}
				.tj-wrap {
					max-width: 1200px;
					margin: 0 auto;
					padding: 0 28px;
				}
				.tj-head {
					max-width: 860px;
					margin-bottom: 48px;
				}
				.tj-eyebrow {
					font-family: ${OP.font};
					font-size: 13px;
					letter-spacing: 0.14em;
					color: ${OP.dim2};
					margin-bottom: 20px;
				}
				.tj-title {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 700;
					font-size: ${OP.h2};
					line-height: 1.05;
					letter-spacing: -0.02em;
					margin: 0;
				}
				.tj-lede {
					font-family: ${OP.sans};
					font-size: 18px;
					line-height: 1.55;
					color: ${OP.dim};
					margin: 24px 0 0;
					max-width: 640px;
				}
				.tj-run {
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					background: ${OP.bg2};
					overflow: hidden;
				}
				.tj-run-bar {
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
				.tj-run-hint {
					margin-left: auto;
				}
				.tj-spin,
				.tj-dot-run {
					display: inline-block;
					width: 10px;
					height: 10px;
					border-radius: 50%;
					border: 2px solid ${OP.amber};
					border-right-color: transparent;
					animation: tj-spin 0.9s linear infinite;
				}
				@keyframes tj-spin {
					to {
						transform: rotate(360deg);
					}
				}
				.tj-pipe {
					display: grid;
					grid-template-columns: repeat(${STAGES.length}, minmax(150px, 1fr));
					overflow-x: auto;
					padding: 22px 18px 26px;
					gap: 0;
					background-image: radial-gradient(${OP.dotGrid} 1px, transparent 1px);
					background-size: 14px 14px;
				}
				.tj-stage {
					position: relative;
					display: flex;
					flex-direction: column;
					gap: 10px;
					padding: 0 7px;
				}
				/* conector entre stages */
				.tj-stage + .tj-stage::before {
					content: '';
					position: absolute;
					left: -7px;
					top: 58px;
					width: 14px;
					height: 2px;
					background: ${OP.rule2};
				}
				.tj-stage-name {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.12em;
					text-transform: uppercase;
					color: ${OP.dim2};
					padding-bottom: 4px;
				}
				.tj-job {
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
				.tj-job:hover,
				.tj-job:focus-visible {
					border-color: ${OP.amberLine};
				}
				.tj-job:active {
					transform: translateY(1px);
				}
				.tj-job.is-on {
					border-color: ${OP.amber};
					background: ${OP.amberWash};
				}
				.tj-job.is-running {
					border-style: dashed;
				}
				.tj-job-top {
					display: flex;
					align-items: center;
					gap: 6px;
					font-family: ${OP.font};
					font-size: 12.5px;
					letter-spacing: -0.02em;
					font-weight: 600;
				}
				.tj-job-co {
					min-width: 0;
					overflow: hidden;
					text-overflow: ellipsis;
					white-space: nowrap;
				}
				.tj-ok,
				.tj-dot-run {
					flex: none;
				}
				.tj-ok {
					display: inline-grid;
					place-items: center;
					width: 14px;
					height: 14px;
					border-radius: 50%;
					background: ${OP.ok};
					color: ${OP.bg};
					font-size: 10px;
				}
				.tj-job-role {
					font-family: ${OP.sans};
					font-size: 13px;
					line-height: 1.35;
					color: ${OP.dim};
				}
				.tj-job-meta {
					font-family: ${OP.font};
					font-size: 11px;
					color: ${OP.dim2};
				}
				.tj-log {
					border-top: 1px solid ${OP.rule};
					padding: 18px 22px 20px;
					background: ${OP.bg};
					font-family: ${OP.font};
					font-size: 13px;
					min-height: 150px;
				}
				.tj-log-cmd {
					color: ${OP.amber};
					overflow-wrap: anywhere;
				}
				.tj-log-line {
					display: flex;
					flex-wrap: wrap;
					gap: 4px 12px;
					margin-top: 12px;
				}
				.tj-log-ts {
					color: ${OP.dim2};
				}
				.tj-log-line a {
					color: ${OP.dim};
					text-decoration: none;
					border-bottom: 1px dashed ${OP.rule2};
				}
				.tj-log-body {
					margin: 10px 0 0;
					max-width: 70ch;
					font-family: ${OP.sans};
					font-size: 16px;
					line-height: 1.6;
					color: ${OP.fg};
				}
				.tj-log-status {
					margin-top: 12px;
					color: ${OP.dim2};
				}
				.tj :global(.tj-cta) {
					display: inline-block;
					margin-top: 28px;
					font-family: ${OP.font};
					font-size: 14px;
					color: ${OP.amber};
					text-decoration: none;
				}
				@media (max-width: 760px) {
					.tj {
						padding: 96px 0;
					}
					.tj-pipe {
						grid-template-columns: minmax(0, 1fr);
						gap: 18px;
					}
					.tj-stage {
						padding: 0;
					}
					.tj-stage + .tj-stage::before {
						left: 18px;
						top: -14px;
						width: 2px;
						height: 10px;
					}
					.tj-run-hint {
						margin-left: 0;
						width: 100%;
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.tj-spin,
					.tj-dot-run {
						animation: none;
					}
				}
			`}</style>
		</section>
	);
}
