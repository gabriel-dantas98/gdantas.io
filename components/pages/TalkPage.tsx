import React, { useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, OperatorPage, PresentationPreview, TalkCover, useReveal } from '~/components/Operator';
import { buildCatalog, formatTalkDate, relatedTalks, type CatalogTalk } from '~/components/Talks/catalog';
import { useTalksT } from '~/components/Talks/i18n';
import { TalksStyles } from '~/components/Talks/styles';
import { FormatBadge, eyebrow, talkMeta } from '~/components/Talks/ui';
import { I18nProvider, useI18n, useT, withLocale } from '~/lib/i18n';
import type { TalkPageProps } from '~/lib/talk-static-props';
import { resolveTalkCopy } from '~/lib/talk-copy';
import { getTalkSocialImagePath } from '~/lib/talks';

const SITE_URL = 'https://gdantas.com.br';

// Ordem do catálogo (mais recente primeiro) pra anterior/próxima e
// relacionadas. Mesmo JSON do build, então é estável entre server e client.
const CATALOG = buildCatalog();

export function TalkPage({ presentation, locale = 'pt' }: TalkPageProps & { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<TalkPageInner presentation={presentation} />
		</I18nProvider>
	);
}

function TalkPageInner({ presentation }: TalkPageProps) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const headRef = useReveal({ stagger: 0.08, y: 18 });
	const slug = presentation.slug!;
	const copy = resolveTalkCopy(t, slug, { title: presentation.title, description: presentation.description });
	const path = withLocale(`/talks/${slug}`, locale);
	const socialImage = `${SITE_URL}${getTalkSocialImagePath(slug, locale)}`;
	const contentLink = presentation.contentUrl || presentation.url;
	const youtubeId = presentation.preview?.type === 'youtube' && presentation.preview.youtubeId;
	const event = presentation.event || '';
	const [copied, setCopied] = useState(false);

	const index = CATALOG.findIndex((x) => x.slug === slug);
	const talk = CATALOG[index];
	const newer = index > 0 ? CATALOG[index - 1] : null;
	const older = index >= 0 && index < CATALOG.length - 1 ? CATALOG[index + 1] : null;
	const related = talk ? relatedTalks(talk, CATALOG, 3) : [];

	const jsonLd = {
		'@context': 'https://schema.org',
		'@type': 'PresentationDigitalDocument',
		name: copy.title,
		description: copy.description,
		datePublished: presentation.date,
		url: `${SITE_URL}${path}`,
		image: presentation.thumbnail ? `${SITE_URL}${presentation.thumbnail}` : socialImage,
		contentUrl: contentLink,
		inLanguage: locale === 'en' ? 'en' : 'pt-BR',
		author: { '@type': 'Person', name: 'Gabriel Dantas', url: SITE_URL },
	};

	const copyLink = async () => {
		try {
			await navigator.clipboard.writeText(`${SITE_URL}${path}`);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {}
		posthog.capture('talk_link_copied', { talk_slug: slug });
	};

	return (
		<OperatorPage
			title={`${copy.title} ─ gdantas`}
			description={
				// Descrição curta demais pra busca ganha o título da talk na frente.
				copy.description.length < 90 ? `${copy.title}: ${copy.description}` : copy.description
			}
			active="/talks"
			openGraphType="article"
			socialImage={socialImage}
			jsonLd={jsonLd}>
			<TalksStyles />
			<article>
				<Link href={withLocale('/talks', locale)} className="tk-link" style={{ textDecoration: 'none' }}>
					{tt('stage.back')}
				</Link>

				<header ref={headRef} style={{ marginTop: 28 }}>
					<div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
						<span style={eyebrow}>$ cat ~/talks/{slug}</span>
						{talk && <FormatBadge talk={talk} />}
					</div>
					<div className="tk-h1" style={{ maxWidth: 'none', fontSize: OP.h1 }}>
						{event}
					</div>
					<h1
						style={{
							margin: '16px 0 0',
							fontFamily: OP.font,
							fontSize: 'clamp(18px, 2.2vw, 24px)',
							fontWeight: 500,
							lineHeight: 1.35,
							color: OP.codeFg,
							maxWidth: 900,
						}}>
						{copy.title}
					</h1>
				</header>

				<div className="tk-stage">
					<div style={{ minWidth: 0 }}>
						{presentation.preview ? (
							<PresentationPreview
								presentation={presentation}
								title={copy.title}
								onPlay={() =>
									posthog.capture('presentation_played', {
										title: copy.title,
										talk_slug: slug,
										preview_type: presentation.preview?.type,
										source: 'talk_page_inline',
									})
								}
							/>
						) : (
							<TalkCover
								src={presentation.thumbnail}
								alt={copy.title}
								label={event}
								sizes="(max-width: 1200px) 100vw, 1200px"
								tilt
								eager>
								<span
									style={{
										position: 'absolute',
										left: 12,
										right: 12,
										bottom: 12,
										display: 'flex',
										flexWrap: 'wrap',
										gap: 10,
										alignItems: 'center',
										justifyContent: 'space-between',
										padding: '8px 12px',
										background: 'rgba(9,8,13,0.82)',
										fontFamily: OP.sans,
										fontSize: 13,
										color: OP.fg,
									}}>
									<span>{tt('stage.previewUnavailable')}</span>
									{contentLink && (
										<a href={contentLink} target="_blank" rel="noreferrer noopener" className="tk-btn tk-btn-primary">
											{tt('stage.play')}
										</a>
									)}
								</span>
							</TalkCover>
						)}
						<div style={{ ...eyebrow, marginTop: 36 }}>{tt('stage.summary')}</div>
						<p className="tk-lede" style={{ marginTop: 12 }}>
							{copy.description}
						</p>
						{youtubeId && presentation.momentSeconds && (
							<section className="tk-moments">
								<h2 style={eyebrow}>{tt('stage.moments')}</h2>
								{presentation.momentSeconds.map((seconds, i) => {
									const time = new Date(seconds * 1000).toISOString().slice(seconds < 3600 ? 14 : 11, 19);
									return (
										<a
											key={seconds}
											className="tk-link"
											href={`https://www.youtube.com/watch?v=${youtubeId}&t=${seconds}s`}
											target="_blank"
											rel="noopener noreferrer"
											onClick={() => posthog.capture('presentation_played', {
												title: copy.title,
												talk_slug: slug,
												preview_type: 'youtube',
												source: 'talk_moment',
												start_seconds: seconds,
											})}>
											<span>{time}</span>
											{t(`talks.items.${slug}.moments[${i}]`)}
											<span aria-hidden>↗</span>
										</a>
									);
								})}
							</section>
						)}
					</div>

					<aside style={{ minWidth: 0 }}>
						<div style={eyebrow}>{tt('stage.specs')}</div>
						<dl className="tk-specs" style={{ marginTop: 12 }}>
							<div>
								<dt>{tt('stage.meta.event')}</dt>
								<dd>{event}</dd>
							</div>
							{presentation.location && (
								<div>
									<dt>{tt('stage.meta.city')}</dt>
									<dd>{presentation.location}</dd>
								</div>
							)}
							{presentation.date && (
								<div>
									<dt>{tt('stage.meta.date')}</dt>
									<dd>{formatTalkDate(presentation.date, locale)}</dd>
								</div>
							)}
							{talk && (
								<div>
									<dt>{tt('stage.meta.format')}</dt>
									<dd>{tt(`formats.${talk.format}`)}</dd>
								</div>
							)}
							{talk && talk.themes.length > 0 && (
								<div>
									<dt>{tt('stage.meta.themes')}</dt>
									<dd>{talk.themes.map((th) => `#${tt(`themes.${th}`)}`).join('  ')}</dd>
								</div>
							)}
						</dl>

						<div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 20 }}>
							{contentLink && (
								<a
									href={contentLink}
									target="_blank"
									rel="noreferrer noopener"
									className="tk-btn tk-btn-primary"
									onClick={() =>
										posthog.capture('presentation_played', {
											title: copy.title,
											talk_slug: slug,
											preview_type: presentation.preview?.type,
										})
									}>
									{tt('stage.play')}
								</a>
							)}
							{presentation.githubUrl && presentation.githubUrl !== contentLink && (
								<a
									href={presentation.githubUrl}
									target="_blank"
									rel="noreferrer noopener"
									className="tk-btn"
									onClick={() =>
										posthog.capture('presentation_src_opened', { title: copy.title, talk_slug: slug })
									}>
									{tt('stage.source')}
								</a>
							)}
							<button type="button" className="tk-btn" onClick={copyLink} aria-live="polite">
								{copied ? tt('stage.copied') : tt('stage.copy')}
							</button>
						</div>

						{talk?.photo && (
							<figure style={{ margin: '28px 0 0' }}>
								<TalkCover src={talk.photo} alt={tt('stage.photo', { event: talk.event })} ratio="4 / 3" tilt />
								<figcaption className="tk-caption">{tt('stage.photo', { event: talk.event })}</figcaption>
							</figure>
						)}

						<p style={{ fontFamily: OP.sans, fontSize: 14, lineHeight: 1.6, color: OP.dim, margin: '28px 0 0' }}>
							{tt('stage.bring')}{' '}
							<Link
								href={withLocale('/links', locale)}
								className="tk-link"
								onClick={() => posthog.capture('cta_clicked', { cta: 'talk_ping', talk_slug: slug })}>
								{tt('stage.ping')}
							</Link>
						</p>
					</aside>
				</div>

				{(newer || older) && (
					<nav className="tk-neighbors" aria-label="talks">
						{newer ? <Neighbor talk={newer} dir="prev" /> : <span />}
						{older && <Neighbor talk={older} dir="next" />}
					</nav>
				)}

				{related.length > 0 && (
					<section style={{ marginTop: 80 }}>
						<div style={eyebrow}>$ grep -l {talk?.themes[0] ? `#${talk.themes[0]}` : ''} ~/talks</div>
						<h2 className="tk-h2">{tt('stage.related')}</h2>
						<div className="tk-related">
							{related.map((x) => (
								<RelatedTile key={x.slug} talk={x} />
							))}
						</div>
						<div style={{ marginTop: 24 }}>
							<Link href={withLocale('/talks', locale)} className="tk-link">
								{tt('stage.allTalks')}
							</Link>
						</div>
					</section>
				)}
				<div style={{ height: 96 }} />
			</article>
		</OperatorPage>
	);
}

function Neighbor({ talk, dir }: { talk: CatalogTalk; dir: 'prev' | 'next' }) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const copy = resolveTalkCopy(t, talk.slug, { title: talk.title, description: talk.description });
	const cover = <TalkCover src={talk.thumb} alt="" label={talk.event} tilt />;
	const text = (
		<div>
			<small>{dir === 'prev' ? `← ${tt('stage.prev')}` : `${tt('stage.next')} →`}</small>
			<b>{talk.event}</b>
			<span>{copy.title}</span>
		</div>
	);
	return (
		<Link
			href={withLocale(`/talks/${talk.slug}`, locale)}
			className={`tk-neighbor${dir === 'next' ? ' tk-neighbor-next' : ''}`}
			onClick={() =>
				posthog.capture('talk_clicked', {
					talk_title: copy.title,
					talk_type: talk.format,
					talk_slug: talk.slug,
					source: `talk_page_${dir}`,
				})
			}>
			{dir === 'prev' ? (
				<>
					{cover}
					{text}
				</>
			) : (
				<>
					{text}
					{cover}
				</>
			)}
		</Link>
	);
}

function RelatedTile({ talk }: { talk: CatalogTalk }) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const copy = resolveTalkCopy(t, talk.slug, { title: talk.title, description: talk.description });
	return (
		<Link
			href={withLocale(`/talks/${talk.slug}`, locale)}
			className="tk-tile"
			onClick={() =>
				posthog.capture('talk_clicked', {
					talk_title: copy.title,
					talk_type: talk.format,
					talk_slug: talk.slug,
					source: 'talk_page_related',
				})
			}>
			<TalkCover src={talk.thumb} alt="" label={talk.event} tilt>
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
