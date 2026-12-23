import React, { useState } from 'react';
import posthog from 'posthog-js';

import { OP, OperatorPage } from '~/components/Operator';
import { PageHero } from '~/components/Work';
import { I18nProvider, useT } from '~/lib/i18n';

// /agents: "agents são bem-vindos". Lista o que o site publica pra quem lê
// por máquina (llms.txt, skill, sitemap, robots) e as regras da casa. Tudo
// estático: os arquivos moram em public/ e o GitHub Pages serve como estão.

const RESOURCES = [
	{ key: 'llms', path: '/llms.txt', perm: '-rw-r--r--' },
	{ key: 'llmsFull', path: '/llms-full.txt', perm: '-rw-r--r--' },
	{ key: 'skills', path: '/.well-known/agent-skills/index.json', perm: '-rw-r--r--' },
	{ key: 'skill', path: '/.well-known/agent-skills/exploring-gdantas/SKILL.md', perm: '-rw-r--r--' },
	{ key: 'sitemap', path: '/sitemap.xml', perm: '-rw-r--r--' },
	{ key: 'robots', path: '/robots.txt', perm: '-rw-r--r--' },
	{ key: 'cv', path: '/cv.pdf', perm: '-rw-r--r--' },
	{ key: 'cvEn', path: '/cv-en.pdf', perm: '-rw-r--r--' },
] as const;

const RULES = 4;

export function AgentsPage({ locale = 'pt' }: { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<AgentsPageInner />
		</I18nProvider>
	);
}

function AgentsPageInner() {
	const t = useT();
	const k = (key: string) => t(`agents.${key}`);
	const [copied, setCopied] = useState(false);
	const prompt = k('prompt.text');

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(prompt);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {
			// sem clipboard (http, permissão): o texto está na tela pra copiar na mão
		}
		posthog.capture('agents_prompt_copied', {});
	};

	return (
		<OperatorPage title={t('seo.agents.title')} description={t('seo.agents.description')} active="/agents">
			<PageHero eyebrow={k('eyebrow')} titlePre={k('titlePre')} titleEm={k('titleEm')} lead={k('lead')} />

			<section className="ag-block" aria-labelledby="ag-files">
				<h2 id="ag-files" className="ag-h">
					{k('filesTitle')}
				</h2>
				<div className="ag-ls">
					<div style={{ color: OP.ok }}>
						gd@platform<span style={{ color: OP.dim }}>:</span>
						<span style={{ color: OP.amber }}>~</span>
						<span style={{ color: OP.dim }}>$</span> <span style={{ color: OP.fg }}>ls -la /public</span>
					</div>
					{RESOURCES.map((r) => (
						<a
							key={r.key}
							href={r.path}
							className="ag-row"
							onClick={() => posthog.capture('agent_resource_clicked', { resource: r.key })}>
							<span style={{ color: OP.dim2 }}>{r.perm}</span>
							<span className="ag-path">{r.path}</span>
							<span className="ag-desc">{k(`files.${r.key}`)}</span>
						</a>
					))}
				</div>
			</section>

			<section className="ag-block" aria-labelledby="ag-rules">
				<h2 id="ag-rules" className="ag-h">
					{k('rulesTitle')}
				</h2>
				<ol className="ag-rules">
					{Array.from({ length: RULES }, (_, i) => (
						<li key={i}>{t(`agents.rules[${i}]`)}</li>
					))}
				</ol>
			</section>

			<section className="ag-block" aria-labelledby="ag-prompt">
				<h2 id="ag-prompt" className="ag-h">
					{k('prompt.title')}
				</h2>
				<p className="ag-p">{k('prompt.lead')}</p>
				<div className="ag-prompt">
					<pre>{prompt}</pre>
					<button type="button" onClick={copy} className="ag-copy">
						{copied ? k('prompt.copied') : k('prompt.copy')}
					</button>
				</div>
			</section>

			<style jsx>{`
				.ag-block {
					margin-top: 56px;
					max-width: 860px;
				}
				.ag-h {
					font-family: ${OP.font};
					font-size: 13px;
					font-weight: 400;
					letter-spacing: 0.14em;
					color: ${OP.dim2};
					margin: 0 0 14px;
				}
				.ag-ls {
					font-family: ${OP.font};
					font-size: 13.5px;
					line-height: 1.9;
					padding: 18px 22px;
					border-left: 2px solid ${OP.amber};
					background: ${OP.bg2};
				}
				.ag-row {
					display: grid;
					grid-template-columns: auto minmax(0, auto) minmax(0, 1fr);
					gap: 16px;
					text-decoration: none;
					color: ${OP.dim};
				}
				.ag-path {
					color: ${OP.amber};
					overflow-wrap: anywhere;
				}
				.ag-row:hover .ag-path,
				.ag-row:focus-visible .ag-path {
					text-decoration: underline;
					text-underline-offset: 4px;
				}
				.ag-desc {
					color: ${OP.dim};
				}
				.ag-rules {
					margin: 0;
					padding-left: 22px;
					display: grid;
					gap: 10px;
					font-family: ${OP.sans};
					font-size: 16px;
					line-height: 1.6;
					color: ${OP.fg};
				}
				.ag-rules li::marker {
					font-family: ${OP.font};
					color: ${OP.amber};
				}
				.ag-p {
					font-family: ${OP.sans};
					font-size: 16px;
					line-height: 1.6;
					color: ${OP.dim};
					margin: 0 0 14px;
				}
				.ag-prompt {
					position: relative;
					border: 1px solid ${OP.rule2};
					background: ${OP.bg};
				}
				.ag-prompt pre {
					margin: 0;
					padding: 18px 20px 56px;
					font-family: ${OP.font};
					font-size: 13.5px;
					line-height: 1.6;
					color: ${OP.fg};
					white-space: pre-wrap;
				}
				.ag-copy {
					position: absolute;
					right: 12px;
					bottom: 12px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.bg};
					background: ${OP.amber};
					border: 0;
					border-radius: 999px;
					padding: 8px 16px;
					cursor: pointer;
				}
				.ag-copy:focus-visible {
					outline: 2px solid ${OP.fg};
					outline-offset: 3px;
				}
				@media (max-width: 760px) {
					.ag-row {
						grid-template-columns: minmax(0, 1fr);
						gap: 0;
						padding: 6px 0;
					}
					.ag-row > span:first-child {
						display: none;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
