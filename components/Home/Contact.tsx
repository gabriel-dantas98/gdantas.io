import React, { useState } from 'react';
import posthog from 'posthog-js';

import { OP, useReveal } from '~/components/Operator';
import { AgentCameo } from '~/components/Lab/AgentCameo';
import { useT } from '~/lib/i18n';

const LINKEDIN = 'https://www.linkedin.com/in/gabrieldantasg/';
const TOPICS = [0, 1, 2];

// Fecho da home: a pessoa escolhe o assunto e já sai com a mensagem escrita.
// O LinkedIn não aceita texto pronto na URL, por isso o botão copia e abre.
export function ContactSection() {
	const t = useT();
	const [topic, setTopic] = useState(0);
	const [drafts, setDrafts] = useState<Record<number, string>>({});
	const [copied, setCopied] = useState(false);
	const headRef = useReveal({ stagger: 0.08, y: 18, scroll: true });
	const cta = (i: number, key: string) => t(`ping.ctas[${i}].${key}`);
	const message = drafts[topic] ?? cta(topic, 'message');

	const send = () => {
		posthog.capture('cta_clicked', { cta_type: cta(topic, 'tag'), cta_title: cta(topic, 'title') });
		// O link abre de qualquer jeito; sem permissão de cópia só não tem o aviso.
		navigator.clipboard?.writeText(message).then(
			() => setCopied(true),
			() => setCopied(false),
		);
	};

	return (
		<section id="contato" className="ct">
			<div className="ct-wrap">
				<div ref={headRef} className="ct-head">
					<div className="ct-eyebrow">{t('ping.eyebrow')}</div>
					<h2 className="ct-title">
						{t('ping.titleLead')} <span style={{ color: OP.amber }}>{t('ping.titleEm')}</span>
					</h2>
					<p className="ct-lede">{t('ping.intro')}</p>
					<div className="ct-cameo">
						<AgentCameo name="helm" source="home_contact" size={168} />
					</div>
				</div>

				<div className="ct-term">
					<fieldset>
						<legend>{t('ping.subject')}</legend>
						<div className="ct-topics">
							{TOPICS.map((i) => (
								<label key={i} className="ct-topic" data-on={topic === i}>
									<input
										type="radio"
										name="ping-topic"
										checked={topic === i}
										onChange={() => {
											setTopic(i);
											setCopied(false);
										}}
									/>
									<span className="ct-topic-title">{cta(i, 'title')}</span>
									<span className="ct-topic-desc">{cta(i, 'desc')}</span>
								</label>
							))}
						</div>
					</fieldset>
					<label className="ct-label" htmlFor="ping-message">
						{t('ping.message')}
					</label>
					<textarea
						id="ping-message"
						rows={5}
						value={message}
						onChange={(e) => {
							setDrafts((d) => ({ ...d, [topic]: e.target.value }));
							setCopied(false);
						}}
					/>
					<div className="ct-send">
						<a href={LINKEDIN} target="_blank" rel="noreferrer noopener" onClick={send}>
							{t('ping.send')} <span aria-hidden>↗</span>
						</a>
						<span role="status">{copied ? t('ping.copied') : t('ping.hint')}</span>
					</div>
				</div>
			</div>

			<style jsx>{`
				.ct {
					padding: 112px 0 0;
					scroll-margin-top: 40px;
				}
				.ct-wrap {
					max-width: 1200px;
					margin: 0 auto;
					padding: 0 28px;
					display: grid;
					grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
					gap: 56px;
					align-items: start;
				}
				.ct-eyebrow {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim2};
				}
				.ct-title {
					margin: 18px 0 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 600;
					font-size: ${OP.h2};
					line-height: 1.05;
					letter-spacing: -0.02em;
					color: ${OP.fg};
				}
				.ct-lede {
					margin: 18px 0 0;
					font-family: ${OP.sans};
					font-size: 17px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				.ct-cameo {
					margin: 20px 0 0 -20px;
				}
				.ct-term {
					border: 1px solid ${OP.rule2};
					border-radius: 8px;
					background: ${OP.bg2};
					padding: 24px;
				}
				fieldset {
					margin: 0;
					padding: 0;
					border: 0;
				}
				legend,
				.ct-label {
					display: block;
					padding: 0;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim2};
				}
				.ct-topics {
					display: grid;
					grid-template-columns: repeat(3, minmax(0, 1fr));
					gap: 10px;
					margin: 10px 0 22px;
				}
				.ct-topic {
					position: relative;
					display: flex;
					flex-direction: column;
					gap: 6px;
					padding: 14px;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					cursor: pointer;
					transition: border-color 0.2s, background 0.2s;
				}
				.ct-topic:hover {
					border-color: ${OP.amberLine};
				}
				.ct-topic[data-on='true'] {
					border-color: ${OP.amber};
					background: ${OP.amberWash};
				}
				.ct-topic:focus-within {
					outline: 2px solid ${OP.amber};
					outline-offset: 2px;
				}
				.ct-topic input {
					position: absolute;
					inset: 0;
					opacity: 0;
					cursor: pointer;
				}
				.ct-topic-title {
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 14px;
					color: ${OP.fg};
				}
				.ct-topic-desc {
					font-family: ${OP.sans};
					font-size: 13px;
					line-height: 1.45;
					color: ${OP.dim};
				}
				textarea {
					display: block;
					width: 100%;
					margin-top: 10px;
					padding: 14px;
					resize: vertical;
					border: 1px solid ${OP.rule2};
					border-radius: 6px;
					background: ${OP.bg};
					color: ${OP.fg};
					font-family: ${OP.sans};
					font-size: 16px;
					line-height: 1.55;
				}
				textarea:focus-visible {
					outline: 2px solid ${OP.amber};
					outline-offset: 2px;
				}
				.ct-send {
					display: flex;
					flex-wrap: wrap;
					align-items: center;
					gap: 12px 18px;
					margin-top: 18px;
				}
				.ct-send a {
					display: inline-flex;
					align-items: center;
					gap: 8px;
					min-height: 48px;
					padding: 0 22px;
					border-radius: 999px;
					background: ${OP.amber};
					color: ${OP.bg};
					font-family: ${OP.font};
					font-size: 14px;
					font-weight: 600;
					text-decoration: none;
				}
				.ct-send a:hover,
				.ct-send a:focus-visible {
					background: ${OP.amberHi};
				}
				.ct-send [role='status'] {
					flex: 1 1 200px;
					font-family: ${OP.sans};
					font-size: 14px;
					color: ${copied ? OP.ok : OP.dim};
				}
				@media (max-width: 860px) {
					.ct {
						padding: 72px 0 0;
					}
					.ct-wrap {
						grid-template-columns: minmax(0, 1fr);
						gap: 28px;
					}
					.ct-cameo {
						display: none;
					}
					.ct-term {
						padding: 18px;
					}
					.ct-topics {
						grid-template-columns: minmax(0, 1fr);
					}
					.ct-send a {
						width: 100%;
						justify-content: center;
						padding: 0 12px;
						font-stretch: 75%;
						white-space: nowrap;
					}
				}
			`}</style>
		</section>
	);
}
