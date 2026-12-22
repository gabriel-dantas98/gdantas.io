import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, PresentationPreview, PreviewModal, useReveal } from '~/components/Operator';
import presentationsData from '~/data/presentations.json';
import { useI18n, useT, withLocale } from '~/lib/i18n';
import { responsive } from '~/lib/images';
import type { PresentationItem } from '~/lib/presentations-static-props';
import {
	derivePreview,
	extractYouTubeId,
	type NormalizedPreview,
	type RawPreview,
} from '~/lib/preview';
import { resolveTalkCopy } from '~/lib/talk-copy';

// Seção "Palco" da home v2: números calculados do JSON, a talk mais recente
// com preview ao vivo, grade das outras com preview em modal e faixa de fotos.

export interface StageTalk {
	slug: string;
	event?: string;
	title: string;
	description: string;
	url?: string;
	contentUrl?: string;
	githubUrl?: string;
	date?: string;
	location?: string;
	preview?: RawPreview;
	thumbnail?: string;
}

const PHOTOS: { file: string; event: string; w: number; h: number }[] = [
	{ file: 'sre-day-palco', event: 'SRE Day Campinas 2026', w: 1200, h: 1600 },
	{ file: 'sre-day-campinas-2026-speaker', event: 'SRE Day Campinas 2026', w: 1200, h: 1600 },
	{ file: 'codecon-summit-2026-palco', event: 'Codecon Summit 2026', w: 1600, h: 1066 },
	{ file: 'devopsdays-sp-2024-palco-wide', event: 'DevOpsDays SP 2024', w: 1600, h: 1065 },
	{ file: 'platformcon-sp-painel-wide', event: 'PlatformCon SP', w: 1600, h: 1066 },
	{ file: 'community-lounge-2024-selfie', event: 'Community Lounge 2024', w: 1600, h: 1200 },
	{ file: 'devops-summit-palco-01', event: 'DevOps Summit', w: 1600, h: 1067 },
	{ file: 'devopsdays-sp-2024-plateia', event: 'DevOpsDays SP 2024', w: 1600, h: 1065 },
	{ file: 'platformcon-sp-painel-trio', event: 'PlatformCon SP', w: 1600, h: 1066 },
	{ file: 'codecon-summit-2026-closeup', event: 'Codecon Summit 2026', w: 1513, h: 1600 },
	{ file: 'devopsdays-sp-2024-palco-gesto', event: 'DevOpsDays SP 2024', w: 1600, h: 1010 },
	{ file: 'devops-summit-slide', event: 'DevOps Summit', w: 1600, h: 1067 },
];

const PHOTO_H = 260;

function sortByDateDesc(talks: StageTalk[]): StageTalk[] {
	return [...talks].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

function computeStats(talks: StageTalk[]) {
	const events = new Set(talks.map((x) => x.event).filter(Boolean));
	const cities = new Set(
		talks
			.map((x) => x.location)
			.filter((l): l is string => !!l && l.toLowerCase() !== 'online'),
	);
	const years = talks
		.map((x) => (x.date ? Number(x.date.slice(0, 4)) : NaN))
		.filter((y) => !Number.isNaN(y));
	const first = years.length ? Math.min(...years) : undefined;
	const last = years.length ? Math.max(...years) : undefined;
	return {
		talks: talks.length,
		events: events.size,
		cities: cities.size,
		years: first && last ? last - first + 1 : 0,
		range: first && last ? `${first} → ${last}` : '',
	};
}

// Converte a talk crua no formato que o PresentationPreview espera.
// github-readme fica de fora: precisaria de MDX serializado no build.
function toPresentationItem(talk: StageTalk): PresentationItem | null {
	const p = derivePreview(talk);
	if (!p) return null;
	const base = {
		slug: talk.slug,
		title: talk.title,
		description: talk.description,
		icon: '',
		color: OP.amber,
		date: talk.date,
		location: talk.location,
		githubUrl: talk.githubUrl,
		contentUrl: talk.contentUrl,
		url: talk.url,
		thumbnail: coverOf(talk),
	};
	switch (p.kind) {
		case 'youtube': {
			const youtubeId =
				talk.preview?.youtubeId || extractYouTubeId(talk.contentUrl || talk.url);
			return youtubeId ? { ...base, preview: { type: 'youtube', youtubeId } } : null;
		}
		case 'google-slides':
			return { ...base, preview: { type: 'google-slides', slidesEmbedUrl: p.src } };
		case 'canva':
			return { ...base, preview: { type: 'canva', canvaEmbedUrl: p.src } };
		case 'spotify':
			return { ...base, preview: { type: 'spotify', spotifyEmbedUrl: p.src } };
		case 'pdf':
			return { ...base, preview: { type: 'pdf', pdfUrl: p.src } };
		case 'local-iframe':
			return { ...base, preview: { type: 'local-iframe', deckUrl: p.src } };
		default:
			return null;
	}
}

// Toda talk tem capa em data/presentations.json (primeiro slide, thumb do
// vídeo ou do episódio). O YouTube fica só de reserva pra talk nova sem capa.
function coverOf(talk: StageTalk): string | undefined {
	if (talk.thumbnail) return talk.thumbnail;
	if (talk.preview?.type !== 'youtube') return undefined;
	const id = talk.preview.youtubeId || extractYouTubeId(talk.contentUrl || talk.url);
	return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
}

// Tilt 3D que segue o ponteiro, escrito direto em CSS vars (sem re-render).
function tilt(e: React.PointerEvent<HTMLElement>) {
	if (e.pointerType !== 'mouse') return;
	const el = e.currentTarget;
	const r = el.getBoundingClientRect();
	const x = (e.clientX - r.left) / r.width - 0.5;
	const y = (e.clientY - r.top) / r.height - 0.5;
	el.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
	el.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
	el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`);
	el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
}

function untilt(e: React.PointerEvent<HTMLElement>) {
	const el = e.currentTarget;
	el.style.setProperty('--rx', '0deg');
	el.style.setProperty('--ry', '0deg');
}

function formatDate(date: string | undefined, locale: 'pt' | 'en'): string {
	if (!date) return '';
	const d = new Date(`${date}T12:00:00Z`);
	if (Number.isNaN(d.getTime())) return date;
	return d.toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-US', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	});
}

const eyebrow: React.CSSProperties = {
	fontFamily: OP.font,
	fontSize: 13,
	letterSpacing: '.14em',
	color: OP.dim2,
};

export function StageSection({ talks }: { talks?: StageTalk[] } = {}) {
	const t = useT();
	const { locale } = useI18n();
	const all = useMemo(() => sortByDateDesc(talks ?? (presentationsData as StageTalk[])), [talks]);
	const stats = useMemo(() => computeStats(all), [all]);
	const featured = all[0];
	const featuredItem = featured ? toPresentationItem(featured) : null;
	const rest = all.slice(1);

	const headRef = useReveal({ stagger: 0.08, y: 22, scroll: true });
	const featRef = useReveal({ stagger: 0.1, y: 24, scroll: true });
	const gridRef = useReveal({ stagger: 0.04, y: 16, scroll: true });

	const [active, setActive] = useState<{
		talk: StageTalk;
		preview: NormalizedPreview | null;
	} | null>(null);
	const close = useCallback(() => setActive(null), []);

	const k = (key: string) => t(`homeV2.stage.${key}`);

	const statItems = [
		{ n: stats.talks, label: k('stats.talks') },
		{ n: stats.events, label: k('stats.events') },
		{ n: stats.cities, label: k('stats.cities') },
		{ n: stats.years, label: k('stats.years'), sub: stats.range },
	];

	const featuredCopy = featured
		? resolveTalkCopy(t, featured.slug, {
				title: featured.title,
				description: featured.description,
		  })
		: null;

	return (
		<section
			className="stage"
			style={{
				background: OP.bg,
				borderTop: `1px solid ${OP.rule}`,
				overflow: 'hidden',
			}}
		>
			<div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 28px' }}>
				{/* CABEÇALHO */}
				<div ref={headRef}>
					<div style={eyebrow}>{k('eyebrow')}</div>
					<h2
						style={{
							fontFamily: OP.font,
							fontStretch: '87.5%',
							fontWeight: 600,
							fontSize: OP.h2,
							lineHeight: 1.05,
							letterSpacing: '-0.02em',
							color: OP.fg,
							margin: '18px 0 0',
						}}
					>
						{k('titleLead')} <span style={{ color: OP.amber }}>{k('titleEm')}</span> {k('titleTail')}.
					</h2>
					<p
						style={{
							fontFamily: OP.sans,
							fontSize: 18,
							lineHeight: 1.6,
							color: OP.dim,
							maxWidth: 680,
							margin: '22px 0 0',
						}}
					>
						{k('lede')}
					</p>
					<dl className="stage-stats">
						{statItems.map((s) => (
							<div key={s.label} className="stage-stat">
								<dt
									style={{
										fontFamily: OP.font,
										fontStretch: '75%',
										fontSize: 'clamp(26px, 2.6vw, 36px)',
										fontWeight: 500,
										lineHeight: 1,
										color: OP.fg,
										letterSpacing: '-0.02em',
									}}
								>
									{String(s.n).padStart(2, '0')}
								</dt>
								<dd style={{ margin: '10px 0 0', ...eyebrow, fontSize: 12 }}>
									{s.label}
									{s.sub && <span style={{ color: OP.dim2 }}> · {s.sub}</span>}
								</dd>
							</div>
						))}
					</dl>
				</div>

				{/* DESTAQUE */}
				{featured && featuredCopy && (
					<div id="palco" ref={featRef} className="stage-featured">
						<div style={{ minWidth: 0 }}>
							{featuredItem ? (
								<PresentationPreview
									presentation={featuredItem}
									title={featuredCopy.title}
								/>
							) : null}
							<div
								style={{
									...eyebrow,
									fontSize: 11,
									marginTop: 10,
									color: OP.dim2,
								}}
							>
								{k('featured.hint')}
							</div>
						</div>
						<div style={{ minWidth: 0, paddingTop: 16 }}>
							<span
								style={{
									fontFamily: OP.font,
									fontSize: 11,
									letterSpacing: '.14em',
									textTransform: 'uppercase',
									color: OP.bg,
									background: OP.amber,
									padding: '3px 9px',
								}}
							>
								{k('featured.label')}
							</span>
							<div
								style={{
									fontFamily: OP.font,
									fontStretch: '87.5%',
									fontSize: 28,
									fontWeight: 600,
									color: OP.fg,
									marginTop: 18,
									lineHeight: 1.15,
								}}
							>
								{featured.event}
							</div>
							<div
								style={{
									fontFamily: OP.font,
									fontSize: 13,
									color: OP.dim,
									marginTop: 10,
								}}
							>
								{[
									formatDate(featured.date, locale),
									featured.location || k('featured.online'),
								]
									.filter(Boolean)
									.join(' · ')}
							</div>
							<div
								style={{
									fontFamily: OP.font,
									fontSize: 15,
									color: OP.fg,
									marginTop: 22,
									lineHeight: 1.45,
								}}
							>
								{featuredCopy.title}
							</div>
							<p
								style={{
									fontFamily: OP.sans,
									fontSize: 15,
									color: OP.dim,
									lineHeight: 1.6,
									margin: '12px 0 0',
								}}
							>
								{featuredCopy.description}
							</p>
							<div
								style={{
									display: 'flex',
									gap: 12,
									flexWrap: 'wrap',
									marginTop: 26,
								}}
							>
								<Link
									href={withLocale(`/talks/${featured.slug}`, locale)}
									onClick={() =>
										posthog.capture('talk_card_clicked', {
											talk_slug: featured.slug,
											talk_title: featuredCopy.title,
											talk_event: featured.event,
										})
									}
									className="stage-btn stage-btn-primary"
								>
									{k('featured.talkPage')}
								</Link>
								{featured.githubUrl && (
									<a
										href={featured.githubUrl}
										target="_blank"
										rel="noreferrer noopener"
										onClick={() =>
											posthog.capture('link_clicked', {
												link_type: 'talk_repo',
												link_url: featured.githubUrl,
												talk_slug: featured.slug,
											})
										}
										className="stage-btn"
									>
										{k('featured.repo')}
									</a>
								)}
							</div>
						</div>
					</div>
				)}

				{/* GRADE */}
				<div
					style={{
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'baseline',
						gap: 16,
						flexWrap: 'wrap',
						marginTop: 112,
					}}
				>
					<h3
						style={{
							fontFamily: OP.font,
							fontStretch: '87.5%',
							fontSize: 28,
							fontWeight: 600,
							color: OP.fg,
							margin: 0,
						}}
					>
						{k('grid.title')}
					</h3>
					<Link
						href={withLocale('/talks', locale)}
						onClick={() =>
							posthog.capture('cta_clicked', {
								cta_type: 'stage_all_talks',
								cta_title: k('grid.all'),
							})
						}
						style={{
							fontFamily: OP.font,
							fontSize: 13,
							color: OP.amber,
							textDecoration: 'none',
							letterSpacing: '.06em',
						}}
					>
						{k('grid.all')}
					</Link>
				</div>
			</div>
			{/* Trilho de capas em loop, no mesmo ritmo dos bastidores (só que no
			    sentido contrário). Pausa no hover/foco; a 2ª volta é só visual. */}
			<div className="stage-rail">
				<div ref={gridRef} className="stage-grid">
					{[0, 1].map((loop) =>
						rest.map((talk) => {
							const copy = resolveTalkCopy(t, talk.slug, {
								title: talk.title,
								description: talk.description,
							});
							const preview = derivePreview(talk);
							const thumb = coverOf(talk);
							const kind = preview?.kind || talk.preview?.type || 'link';
							return (
								<button
									key={`${loop}-${talk.slug}`}
									type="button"
									aria-hidden={loop === 1 ? true : undefined}
									tabIndex={loop === 1 ? -1 : undefined}
									className="stage-card"
									onPointerMove={tilt}
									onPointerLeave={untilt}
									onClick={() => {
										posthog.capture('talk_card_clicked', {
											talk_slug: talk.slug,
											talk_title: copy.title,
											talk_event: talk.event,
										});
										setActive({ talk, preview });
									}}
								>
									<div className="stage-thumb">
										{thumb ? (
											<img
												{...responsive(thumb, 'clamp(280px, 26vw, 360px)')}
												alt=""
												loading="lazy"
												style={{
													width: '100%',
													height: '100%',
													objectFit: 'cover',
													display: 'block',
												}}
											/>
										) : (
											<div
												style={{
													position: 'absolute',
													inset: 0,
													padding: 16,
													display: 'flex',
													flexDirection: 'column',
													justifyContent: 'flex-end',
													backgroundColor: OP.bg3,
													backgroundImage: `radial-gradient(${OP.dotGrid} 1px, transparent 1px)`,
													backgroundSize: '14px 14px',
												}}
											>
												<div
													style={{
														fontFamily: OP.font,
														fontStretch: '87.5%',
														fontSize: 22,
														fontWeight: 600,
														lineHeight: 1.1,
														color: OP.fg,
													}}
												>
													{talk.event}
												</div>
											</div>
										)}
										<span
											style={{
												position: 'absolute',
												top: 0,
												left: 0,
												fontFamily: OP.font,
												fontSize: 10,
												letterSpacing: '.12em',
												textTransform: 'uppercase',
												color: OP.amber,
												background: OP.bg,
												padding: '3px 8px',
												borderRight: `1px solid ${OP.rule2}`,
												borderBottom: `1px solid ${OP.rule2}`,
											}}
										>
											{kind}
										</span>
									</div>
									<div style={{ padding: '14px 16px 18px' }}>
										<div
											style={{
												fontFamily: OP.font,
												fontSize: 11,
												color: OP.dim2,
												letterSpacing: '.06em',
											}}
										>
											{[
												talk.event,
												formatDate(talk.date, locale),
												talk.location,
											]
												.filter(Boolean)
												.join(' · ')}
										</div>
										<div
											style={{
												fontFamily: OP.font,
												fontSize: 14,
												lineHeight: 1.4,
												color: OP.fg,
												marginTop: 8,
											}}
										>
											{copy.title}
										</div>
										<div
											className="stage-card-open"
											style={{
												fontFamily: OP.font,
												fontSize: 11,
												color: OP.amber,
												marginTop: 12,
											}}
										>
											{k('grid.open')}
										</div>
									</div>
								</button>
							);
						}),
					)}
				</div>
			</div>

			{/* FOTOS */}
			<div style={{ maxWidth: 1200, margin: '112px auto 0', padding: '0 28px' }}>
				<div style={eyebrow}>{k('photos.title')}</div>
			</div>
			<div className="stage-photos" style={{ marginTop: 20 }}>
				<div className="stage-photos-track">
					{[0, 1].map((loop) =>
						PHOTOS.map((p, i) => (
							<figure
								key={`${loop}-${p.file}`}
								aria-hidden={loop === 1 ? true : undefined}
								style={{ margin: 0, flexShrink: 0, position: 'relative' }}
							>
								<img
									{...responsive(
										`/photos/events/${p.file}.jpg`,
										`${Math.round((PHOTO_H * p.w) / p.h)}px`,
									)}
									alt={loop === 1 ? '' : t(`homeV2.stage.photos.items[${i}].alt`)}
									loading="lazy"
									width={Math.round((PHOTO_H * p.w) / p.h)}
									height={PHOTO_H}
									style={{
										display: 'block',
										height: PHOTO_H,
										width: 'auto',
										objectFit: 'cover',
										border: `1px solid ${OP.rule2}`,
										filter: 'grayscale(0.25) contrast(1.02)',
									}}
								/>
								<figcaption
									style={{
										marginTop: 8,
										fontFamily: OP.font,
										fontSize: 11,
										letterSpacing: '.08em',
										color: OP.dim2,
									}}
								>
									<span style={{ color: OP.amber }}>{p.event}</span> ·{' '}
									{t(`homeV2.stage.photos.items[${i}].caption`)}
								</figcaption>
							</figure>
						)),
					)}
				</div>
			</div>

			<PreviewModal
				open={!!active}
				thumbnail={active ? coverOf(active.talk) : undefined}
				onClose={close}
				title={
					active
						? resolveTalkCopy(t, active.talk.slug, {
								title: active.talk.title,
								description: active.talk.description,
						  }).title
						: ''
				}
				tag={
					active?.preview
						? { label: active.preview.kind.toUpperCase(), color: OP.amber }
						: undefined
				}
				meta={
					active
						? [active.talk.event, formatDate(active.talk.date, locale)]
								.filter(Boolean)
								.join(' · ')
						: undefined
				}
				preview={active?.preview ?? null}
				href={
					active
						? active.talk.contentUrl ||
						  active.talk.url ||
						  withLocale(`/talks/${active.talk.slug}`, locale)
						: '#'
				}
			/>

			<style jsx>{`
				.stage {
					padding: 144px 0;
				}
				.stage-stats {
					display: grid;
					grid-template-columns: repeat(4, minmax(0, 1fr));
					gap: 0;
					margin: 56px 0 0;
					border-top: 1px solid ${OP.rule2};
				}
				.stage-stat {
					padding: 24px 20px 0 0;
				}
				.stage-stat + .stage-stat {
					padding-left: 20px;
					border-left: 1px solid ${OP.rule};
				}
				.stage-featured {
					scroll-margin-top: 80px;
					display: grid;
					grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
					gap: 40px;
					margin-top: 96px;
					align-items: start;
				}
				.stage-rail {
					overflow: hidden;
					margin-top: 28px;
					padding: 12px 0 36px;
					mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
					-webkit-mask-image: linear-gradient(
						90deg,
						transparent,
						#000 5%,
						#000 95%,
						transparent
					);
				}
				.stage-grid {
					display: flex;
					gap: 20px;
					width: max-content;
					perspective: 1400px;
					animation: stage-talk-scroll 160s linear infinite reverse;
				}
				.stage-rail:hover .stage-grid,
				.stage-rail:focus-within .stage-grid {
					animation-play-state: paused;
				}
				.stage-grid > .stage-card {
					flex: 0 0 auto;
					width: clamp(280px, 26vw, 360px);
					transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
					transform-style: preserve-3d;
					transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.2s;
				}
				.stage-grid > .stage-card:nth-child(2n) {
					margin-top: 24px;
				}
				.stage-grid .stage-card .stage-thumb::after {
					content: '';
					position: absolute;
					inset: 0;
					pointer-events: none;
					background: radial-gradient(
						320px circle at var(--mx, 50%) var(--my, 0%),
						rgba(240, 195, 90, 0.18),
						transparent 60%
					);
					opacity: 0;
					transition: opacity 0.2s;
				}
				.stage-grid .stage-card:hover .stage-thumb::after {
					opacity: 1;
				}
				@media (prefers-reduced-motion: reduce) {
					.stage-grid > .stage-card {
						transform: none;
					}
					.stage-rail {
						overflow-x: auto;
						mask-image: none;
						-webkit-mask-image: none;
					}
					.stage-grid {
						animation: none;
						padding: 0 28px;
					}
				}
				.stage-photos {
					overflow: hidden;
					mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
					-webkit-mask-image: linear-gradient(
						90deg,
						transparent,
						#000 5%,
						#000 95%,
						transparent
					);
				}
				.stage-photos-track {
					display: flex;
					gap: 16px;
					width: max-content;
					animation: stage-photo-scroll 120s linear infinite;
				}
				.stage-photos:hover .stage-photos-track {
					animation-play-state: paused;
				}
				@keyframes stage-talk-scroll {
					from {
						transform: translateX(0);
					}
					to {
						transform: translateX(calc(-50% - 10px));
					}
				}
				@keyframes stage-photo-scroll {
					from {
						transform: translateX(0);
					}
					to {
						transform: translateX(calc(-50% - 8px));
					}
				}
				@media (prefers-reduced-motion: reduce) {
					.stage-photos {
						overflow-x: auto;
						mask-image: none;
						-webkit-mask-image: none;
					}
					.stage-photos-track {
						animation: none;
						padding: 0 28px;
					}
				}
				@media (max-width: 760px) {
					.stage {
						padding: 80px 0;
					}
					.stage-stats {
						grid-template-columns: repeat(2, minmax(0, 1fr));
					}
					.stage-stat,
					.stage-stat + .stage-stat {
						padding: 20px 12px 20px 0;
						border-left: 0;
					}
					.stage-featured {
						grid-template-columns: 1fr;
						gap: 8px;
						margin-top: 72px;
					}
				}
				:global(.stage-btn) {
					font-family: ${OP.font};
					font-size: 13px;
					letter-spacing: 0.08em;
					text-decoration: none;
					padding: 10px 18px;
					border: 1px solid ${OP.rule2};
					color: ${OP.fg};
					transition: border-color 120ms ease, background 120ms ease;
				}
				:global(.stage-btn:hover) {
					border-color: ${OP.amber};
				}
				:global(.stage-btn-primary) {
					background: ${OP.amber};
					border-color: ${OP.amber};
					color: ${OP.bg};
					font-weight: 500;
				}
				:global(.stage-btn-primary:hover) {
					background: ${OP.amberHi};
				}
				.stage-card {
					text-align: left;
					display: flex;
					flex-direction: column;
					padding: 0;
					border: 1px solid ${OP.rule2};
					background: ${OP.bg2};
					color: ${OP.fg};
					font: inherit;
					cursor: pointer;
					width: 100%;
					transition: border-color 120ms ease, background 120ms ease, transform 160ms ease;
				}
				.stage-card:hover,
				.stage-card:focus-visible {
					border-color: ${OP.amber};
					background: ${OP.bg3};
					outline: none;
				}
				.stage-thumb {
					position: relative;
					aspect-ratio: 16 / 9;
					overflow: hidden;
					border-bottom: 1px solid ${OP.rule};
					background: ${OP.bg3};
				}
			`}</style>
		</section>
	);
}
