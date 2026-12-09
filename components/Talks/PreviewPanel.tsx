import React from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, TalkCover } from '~/components/Operator';
import { useI18n, useT, withLocale } from '~/lib/i18n';
import { resolveTalkCopy } from '~/lib/talk-copy';
import { formatTalkDate, type CatalogTalk } from './catalog';
import { useTalksT } from './i18n';
import { FormatBadge, talkMeta } from './ui';

// Painel lateral do catálogo (desktop): a talk em foco no teclado ou no
// hover, com a capa grande inclinando no mouse. O embed só abre no "espiar".

export function PreviewPanel({
	talk,
	onPeek,
}: {
	talk: CatalogTalk | null;
	onPeek: (talk: CatalogTalk) => void;
}) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	if (!talk) return null;
	const copy = resolveTalkCopy(t, talk.slug, { title: talk.title, description: talk.description });

	return (
		<aside className="tk-panel" aria-live="polite">
			<TalkCover
				key={talk.slug}
				src={talk.thumb}
				alt={copy.title}
				label={talk.event}
				tilt
				eager
				className="tk-panel-cover"
				autoplay={{ slug: talk.slug, preview: talk.preview }}>
				{talk.preview && (
					<button type="button" className="tk-panel-play" aria-label={tt('panel.preview')} onClick={() => onPeek(talk)}>
						▶
					</button>
				)}
			</TalkCover>

			<div style={{ padding: '18px 4px 4px' }}>
				<div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
					<FormatBadge talk={talk} />
					<span style={{ fontFamily: OP.font, fontSize: 11, color: OP.dim2, letterSpacing: '.06em' }}>
						{talkMeta(talk, formatTalkDate(talk.date, locale), tt)}
					</span>
				</div>
				<div className="tk-panel-event">{talk.event}</div>
				<div style={{ fontFamily: OP.font, fontSize: 14, lineHeight: 1.45, color: OP.fg, marginTop: 8 }}>
					{copy.title}
				</div>
				<p className="tk-panel-desc">{copy.description}</p>
				<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
					{talk.themes.map((th) => (
						<span key={th} className="tk-theme">
							#{tt(`themes.${th}`)}
						</span>
					))}
				</div>
				<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
					<Link
						href={withLocale(`/talks/${talk.slug}`, locale)}
						className="tk-btn tk-btn-primary"
						onClick={() =>
							posthog.capture('talk_clicked', {
								talk_title: copy.title,
								talk_type: talk.format,
								talk_slug: talk.slug,
								source: 'catalog_panel',
							})
						}>
						{tt('panel.open')}
					</Link>
					{talk.preview && (
						<button type="button" className="tk-btn" onClick={() => onPeek(talk)}>
							{tt('panel.preview')}
						</button>
					)}
				</div>
			</div>
		</aside>
	);
}
