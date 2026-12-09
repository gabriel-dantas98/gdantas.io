import React from 'react';
import posthog from 'posthog-js';

import { OP } from '~/components/Operator';
import { useI18n } from '~/lib/i18n';

// Citações de fonte com autoridade (livro de SRE, Accelerate, artigos), pra
// apoiar o argumento sem inventar frase. Regra: `quote` só com texto conferido
// na fonte, no idioma original. Sem texto literal conferido, vira paráfrase
// (`paraphrase: true`, sem aspas, texto na copy). O gloss/tradução mora em
// homeV2.citations.<id>.

type Source = {
	quote?: string;
	paraphrase?: boolean;
	author: string;
	work: string;
	year: number;
	url: string;
};

export const CITATIONS = {
	sreTarget: {
		quote: '100% is the wrong reliability target for basically everything.',
		author: 'Ben Treynor Sloss',
		work: 'Site Reliability Engineering · Tenets of SRE',
		year: 2016,
		url: 'https://sre.google/sre-book/introduction/',
	},
	platform: {
		quote:
			'A digital platform is a foundation of self-service APIs, tools, services, knowledge and support which are arranged as a compelling internal product.',
		author: 'Evan Bottcher',
		work: 'What I Talk About When I Talk About Platforms',
		year: 2018,
		url: 'https://martinfowler.com/articles/talk-about-platforms.html',
	},
	accelerate: {
		paraphrase: true,
		author: 'Forsgren, Humble & Kim',
		work: 'Accelerate',
		year: 2018,
		url: 'https://itrevolution.com/product/accelerate/',
	},
} satisfies Record<string, Source>;

export type CitationId = keyof typeof CITATIONS;

export function Citation({
	id,
	align = 'left',
	style,
}: {
	id: CitationId;
	align?: 'left' | 'center';
	style?: React.CSSProperties;
}) {
	const { t } = useI18n();
	const c: Source = CITATIONS[id];
	const gloss = t(`homeV2.citations.${id}.gloss`);
	return (
		<figure className="ct" style={{ textAlign: align, ...style }}>
			{c.quote ? (
				<blockquote lang="en" className="ct-q">
					“{c.quote}”
				</blockquote>
			) : (
				<p className="ct-q ct-para">{gloss}</p>
			)}
			{c.quote && gloss && <p className="ct-gloss">{gloss}</p>}
			<figcaption className="ct-cite">
				— {c.author},{' '}
				<a
					href={c.url}
					target="_blank"
					rel="noopener noreferrer"
					onClick={() => posthog.capture('citation_source_clicked', { citation: id, author: c.author })}>
					<cite>{c.work}</cite> ({c.year}) ↗
				</a>
			</figcaption>
			<style jsx>{`
				.ct {
					margin: 0;
					max-width: 62ch;
				}
				.ct-q {
					margin: 0;
					font-family: ${OP.sans};
					font-style: italic;
					font-size: 16px;
					line-height: 1.55;
					color: ${OP.fg};
				}
				.ct-para {
					font-style: normal;
				}
				.ct-gloss {
					margin: 6px 0 0;
					font-family: ${OP.sans};
					font-size: 14px;
					line-height: 1.5;
					color: ${OP.dim};
				}
				.ct-cite {
					margin-top: 8px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim2};
				}
				.ct-cite a {
					color: ${OP.dim};
					text-decoration: none;
					border-bottom: 1px dashed ${OP.rule2};
				}
				.ct-cite a:hover {
					color: ${OP.amber};
				}
				.ct-cite cite {
					font-style: normal;
				}
			`}</style>
		</figure>
	);
}
