import React from 'react';

import { OP } from '~/components/Operator';
import { FORMAT_COLORS, type CatalogTalk } from './catalog';
import { useTalksT } from './i18n';

// Peças visuais compartilhadas entre /talks e /talks/[slug].

export const eyebrow: React.CSSProperties = {
	fontFamily: OP.font,
	fontSize: 13,
	letterSpacing: '.14em',
	color: OP.dim2,
};

export function FormatBadge({ talk, solid = false }: { talk: CatalogTalk; solid?: boolean }) {
	const tt = useTalksT();
	const color = FORMAT_COLORS[talk.format];
	return (
		<span
			style={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: 6,
				fontFamily: OP.font,
				fontSize: 10,
				letterSpacing: '.12em',
				textTransform: 'uppercase',
				color: solid ? OP.bg : color,
				background: solid ? color : 'rgba(9,8,13,0.72)',
				border: `1px solid ${color}`,
				padding: '2px 8px',
				whiteSpace: 'nowrap',
			}}>
			{talk.format === 'deck' && (
				<span
					aria-hidden
					className="tk-live-dot"
					style={{ background: solid ? OP.bg : color }}
				/>
			)}
			{tt(`formats.${talk.format}`)}
		</span>
	);
}

/** "12 mai 2026 · Campinas" */
export function talkMeta(
	talk: CatalogTalk,
	date: string,
	tt: ReturnType<typeof useTalksT>,
): string {
	return [date || tt('catalog.noDate'), talk.city === 'online' ? tt('catalog.online') : talk.city].join(
		' · ',
	);
}
