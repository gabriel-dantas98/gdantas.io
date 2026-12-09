import React from 'react';

import { OP, useReveal } from '~/components/Operator';
import { Emblem } from './Emblem';
import { Rescue } from './Rescue';
import { useI18n, useT } from '~/lib/i18n';

// "So Others May Live": o lema do primeiro time de plataforma do Gabriel.
// Em cima, o lema do jeito que ele usa nos slides (emblema + quatro linhas);
// embaixo, o resto do MANIFESTO.md original (chaves doctrine.manifesto*).

// **negrito** na copy vira <strong>.
function bold(line: string) {
	return line.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));
}

export function ManifestoSection() {
	const t = useT();
	const { locale } = useI18n();
	const cardRef = useReveal({ stagger: 0.12, y: 24, scroll: true });
	const fileRef = useReveal({ stagger: 0.06, y: 18, scroll: true });

	const amber = (key: string) => <span style={{ color: OP.amber }}>{t(key)}</span>;
	const lines = [0, 1, 2, 3].map((i) => t(`homeV2.manifesto.lines[${i}]`));

	return (
		<section id="manifesto" className="mf">
			<div className="mf-photo" aria-hidden />
			<div className="mf-wrap">
				<div className="mf-eyebrow">$ cat ~/.doctrine</div>

				{/* O lema como no emblema: patch à esquerda, as quatro linhas à direita. */}
				<figure ref={cardRef} className="mf-card">
					<Emblem label={t('homeV2.manifesto.emblemAria')} />
					<blockquote className="mf-motto" lang={locale === 'en' ? 'en' : 'pt-BR'}>
						{lines.map((line, i) => (
							<p key={i}>{bold(line)}</p>
						))}
					</blockquote>
				</figure>
				<figcaption className="mf-caption">{t('homeV2.manifesto.caption')}</figcaption>

				<div className="mf-grid">
					<div className="mf-side">
						{/* So others may live, na prática: um agente tirando o outro da água. */}
						<Rescue label={t('homeV2.manifesto.rescueAria')} />
						<div className="mf-attrib">U.S. Coast Guard · Rescue Swimmers</div>
					</div>
					<div ref={fileRef} className="mf-file">
						<div className="mf-chrome">
							<span className="mf-dot" style={{ background: OP.pager }} />
							<span className="mf-dot" style={{ background: OP.amber }} />
							<span className="mf-dot" style={{ background: OP.ok }} />
							<span style={{ marginLeft: 10 }}>{t('doctrine.manifestoTag')}</span>
						</div>
						<div className="mf-body">
							<p>
								{t('doctrine.manifestoP1Pre')}
								{amber('doctrine.manifestoP1Amber')}
								{t('doctrine.manifestoP1Post')}
							</p>
							<p>
								{t('doctrine.manifestoP3Pre')}
								{amber('doctrine.manifestoP3Amber')}
							</p>
							<p style={{ color: OP.fg }}>{t('doctrine.manifestoP4')}</p>
							<div className="mf-sig">
								<span>{t('doctrine.sig')}</span>
							</div>
						</div>
					</div>
				</div>
			</div>

			<style jsx>{`
				.mf {
					position: relative;
					padding: 160px 0;
					background: ${OP.bg};
					overflow: hidden;
					border-top: 1px solid ${OP.rule};
					border-bottom: 1px solid ${OP.rule};
				}
				.mf-photo {
					position: absolute;
					inset: 0 0 0 38%;
					background: url('/photos/events/trilha-geleira.jpg') center / cover no-repeat;
					opacity: 0.16;
					filter: grayscale(1) contrast(1.1);
					mask-image: linear-gradient(90deg, transparent, #000 45%);
					-webkit-mask-image: linear-gradient(90deg, transparent, #000 45%);
				}
				.mf-wrap {
					position: relative;
					max-width: 1200px;
					margin: 0 auto;
					padding: 0 28px;
				}
				.mf-eyebrow {
					font-family: ${OP.font};
					font-size: 13px;
					letter-spacing: 0.14em;
					color: ${OP.dim2};
				}
				.mf-card {
					margin: 24px 0 0;
					display: grid;
					grid-template-columns: auto minmax(0, 1fr);
					gap: 48px;
					align-items: center;
					padding: 36px 48px;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					background: ${OP.headerGlass};
					backdrop-filter: blur(10px);
					-webkit-backdrop-filter: blur(10px);
					box-shadow: inset 0 1px 0 rgba(244, 242, 248, 0.06);
				}
				.mf-motto {
					margin: 0;
					text-align: center;
					font-family: ${OP.sans};
					font-style: italic;
					font-weight: 300;
					font-size: clamp(18px, 1.9vw, 26px);
					line-height: 1.5;
					color: ${OP.dim};
				}
				.mf-motto p {
					margin: 0 0 14px;
				}
				.mf-motto p:last-child {
					margin: 0;
				}
				.mf-motto :global(strong) {
					font-weight: 700;
					color: ${OP.fg};
				}
				.mf-motto p:first-child::before {
					content: '\\201C';
					color: ${OP.amber};
				}
				.mf-motto p:last-child::after {
					content: '\\201D';
					color: ${OP.amber};
				}
				.mf-caption {
					margin: 16px auto 0;
					max-width: 760px;
					text-align: center;
					font-family: ${OP.sans};
					font-size: 14px;
					line-height: 1.6;
					color: ${OP.dim2};
				}
				.mf-grid {
					display: grid;
					grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
					gap: 48px;
					align-items: end;
					margin-top: 72px;
				}
				.mf-side {
					display: flex;
					flex-direction: column;
					align-items: stretch;
					gap: 16px;
				}
				.mf-file {
					background: ${OP.headerGlass};
					backdrop-filter: blur(10px);
					-webkit-backdrop-filter: blur(10px);
					border: 1px solid ${OP.rule2};
					box-shadow: inset 0 1px 0 rgba(244, 242, 248, 0.06);
				}
				.mf-chrome {
					display: flex;
					align-items: center;
					gap: 6px;
					padding: 10px 14px;
					border-bottom: 1px solid ${OP.rule};
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim};
				}
				.mf-dot {
					width: 9px;
					height: 9px;
					border-radius: 99px;
				}
				.mf-body {
					padding: 22px 24px 20px;
					font-family: ${OP.sans};
					font-size: 16px;
					line-height: 1.65;
					color: ${OP.dim};
				}
				.mf-body p {
					margin: 0 0 14px;
				}
				.mf-sig {
					display: flex;
					justify-content: space-between;
					align-items: center;
					gap: 16px;
					margin-top: 18px;
					padding-top: 14px;
					border-top: 1px dashed ${OP.rule2};
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim2};
				}
				@media (max-width: 760px) {
					.mf {
						padding: 96px 0;
					}
					.mf-photo {
						inset: 0;
						mask-image: linear-gradient(180deg, transparent, #000 60%);
						-webkit-mask-image: linear-gradient(180deg, transparent, #000 60%);
					}
					.mf-grid,
					.mf-card {
						grid-template-columns: minmax(0, 1fr);
						gap: 32px;
					}
					.mf-card {
						padding: 28px 20px;
						justify-items: center;
					}
					.mf-grid {
						margin-top: 48px;
					}
				}
			`}</style>
		</section>
	);
}
