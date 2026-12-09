import React from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, PresentationPreview, TalkCover, useReveal } from '~/components/Operator';
import { useI18n, useT, withLocale } from '~/lib/i18n';
import { resolveTalkCopy } from '~/lib/talk-copy';
import { formatTalkDate, toPresentationItem, type CatalogTalk } from './catalog';
import { useTalksT } from './i18n';
import { FormatBadge, talkMeta } from './ui';

// Bento do topo de /talks. Assimétrico de propósito:
//  ┌───────────────────────┬────────────┐
//  │ deck rodando (16:9)   │ foto palco │
//  │                       │ + texto    │
//  ├───────────────┬───────┴────────────┤
//  │ talk #2 (16:9)│ talk #3 (4:3)      │
//  └───────────────┴────────────────────┘

export function Featured({ talk, next }: { talk: CatalogTalk; next: CatalogTalk[] }) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const ref = useReveal({ stagger: 0.1, y: 24, delay: 0.15 });
	const copy = resolveTalkCopy(t, talk.slug, { title: talk.title, description: talk.description });
	const item = toPresentationItem(talk);
	const href = withLocale(`/talks/${talk.slug}`, locale);

	return (
		<div ref={ref} className="tk-bento">
			<div className="tk-bento-main">
				{item ? (
					<PresentationPreview
						presentation={item}
						title={copy.title}
						autoLoad={talk.format === 'deck'}
						onPlay={() =>
							posthog.capture('presentation_played', {
								title: copy.title,
								talk_slug: talk.slug,
								preview_type: talk.preview?.kind,
								source: 'talks_featured',
							})
						}
					/>
				) : (
					<TalkCover src={talk.thumb} alt={copy.title} label={talk.event} tilt eager />
				)}
				<div className="tk-bento-hint">
					{talk.format === 'deck' ? tt('featured.hint') : `$ play ${talk.slug}`}
				</div>
			</div>

			<div className="tk-bento-side">
				{talk.photo && (
					<figure style={{ margin: 0 }}>
						<TalkCover src={talk.photo} alt={tt('featured.photo', { event: talk.event })} ratio="4 / 3" tilt />
						<figcaption className="tk-caption">{tt('featured.photo', { event: talk.event })}</figcaption>
					</figure>
				)}
				<div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 18 }}>
					<span className="tk-onair">
						<span className="tk-live-dot" aria-hidden />
						{tt('featured.label')}
					</span>
					<FormatBadge talk={talk} />
				</div>
				<div className="tk-bento-event">{talk.event}</div>
				<div style={{ fontFamily: OP.font, fontSize: 12, color: OP.dim2, marginTop: 6 }}>
					{[formatTalkDate(talk.date, locale), talk.location].filter(Boolean).join(' · ')}
				</div>
				<p className="tk-bento-desc">{copy.description}</p>
				<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
					<Link
						href={href}
						className="tk-btn tk-btn-primary"
						onClick={() =>
							posthog.capture('talk_card_clicked', {
								talk_slug: talk.slug,
								talk_title: copy.title,
								talk_event: talk.event,
								source: 'talks_featured',
							})
						}>
						{tt('featured.stage')}
					</Link>
					{talk.contentUrl && talk.format === 'deck' && (
						<a
							href={talk.contentUrl}
							target="_blank"
							rel="noreferrer noopener"
							className="tk-btn"
							onClick={() =>
								posthog.capture('presentation_played', {
									title: copy.title,
									talk_slug: talk.slug,
									preview_type: talk.preview?.kind,
									source: 'talks_featured_fullscreen',
								})
							}>
							{tt('featured.fullscreen')}
						</a>
					)}
					{talk.githubUrl && (
						<a
							href={talk.githubUrl}
							target="_blank"
							rel="noreferrer noopener"
							className="tk-btn"
							onClick={() =>
								posthog.capture('presentation_src_opened', {
									title: copy.title,
									talk_slug: talk.slug,
									source: 'talks_featured',
								})
							}>
							{tt('featured.repo')}
						</a>
					)}
				</div>
			</div>

			{next.length > 0 && (
				<div className="tk-bento-label" style={{ gridArea: 'label' }}>
					{tt('featured.before')}
				</div>
			)}
			{next.slice(0, 2).map((x, i) => (
				<BentoTile key={x.slug} talk={x} wide={i === 0} />
			))}
		</div>
	);
}

function BentoTile({ talk, wide }: { talk: CatalogTalk; wide: boolean }) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const copy = resolveTalkCopy(t, talk.slug, { title: talk.title, description: talk.description });
	return (
		<Link
			href={withLocale(`/talks/${talk.slug}`, locale)}
			className={`tk-tile ${wide ? 'tk-tile-a' : 'tk-tile-b'}`}
			onClick={() =>
				posthog.capture('talk_card_clicked', {
					talk_slug: talk.slug,
					talk_title: copy.title,
					talk_event: talk.event,
					source: 'talks_bento',
				})
			}>
			<TalkCover
				src={talk.thumb}
				alt=""
				label={talk.event}
				ratio={wide ? '16 / 9' : '4 / 3'}
				tilt
				autoplay={{ slug: talk.slug, preview: talk.preview }}>
				<span style={{ position: 'absolute', top: 10, left: 10 }}>
					<FormatBadge talk={talk} />
				</span>
			</TalkCover>
			<div className="tk-tile-event">{talk.event}</div>
			<div className="tk-tile-title">{copy.title}</div>
			<div className="tk-tile-meta">{talkMeta(talk, formatTalkDate(talk.date, locale), tt)}</div>
		</Link>
	);
}
