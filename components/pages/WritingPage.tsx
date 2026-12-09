import React, { useMemo, useState } from 'react';
import type { GetStaticProps } from 'next';
import Parser from 'rss-parser';
import posthog from 'posthog-js';

import { OP, OperatorPage, useReveal } from '~/components/Operator';
import { ChipGroup, PageHero } from '~/components/Work';
import { I18nProvider, useI18n, useT } from '~/lib/i18n';
import { buildCollectionPage } from '~/lib/structured-data';

type MediumPost = {
	date: string;
	dateIso: string;
	title: string;
	excerpt: string;
	topic: string;
	href: string;
};

type WritingPageProps = {
	posts: MediumPost[];
};

const MEDIUM_FEED_URL = 'https://medium.com/feed/@_gdantas';

// RSS Medium não inclui <style>/<script>; só preciso strip de tags genéricas.
// (evitar literals com </style> ou </script> pq SWC do Next 13 confunde com
// JSX closing tags mesmo dentro de string.)
function stripHtml(input: string): string {
	return input
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

function formatYearMonth(iso: string): string {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return '';
	const y = d.getUTCFullYear();
	const m = String(d.getUTCMonth() + 1).padStart(2, '0');
	return `${y}-${m}`;
}

export const getStaticProps: GetStaticProps<WritingPageProps> = async () => {
	try {
		const parser: Parser<{}, { categories?: string[]; 'content:encoded'?: string }> = new Parser({
			timeout: 10000,
			headers: {
				'User-Agent':
					'Mozilla/5.0 (compatible; gdantas.dev/2.x; +https://gdantas.dev)',
			},
			customFields: {
				item: ['categories', ['content:encoded', 'content:encoded']],
			},
		});

		const feed = await parser.parseURL(MEDIUM_FEED_URL);

		const posts: MediumPost[] = (feed.items || [])
			.map((item) => {
				const iso = item.isoDate || item.pubDate || '';
				const rawContent =
					(item as any)['content:encoded'] ||
					item.content ||
					item.contentSnippet ||
					'';
				const snippet = stripHtml(String(rawContent));
				const excerpt =
					snippet.length > 140 ? snippet.slice(0, 137).trimEnd() + '…' : snippet;
				const categories: string[] = Array.isArray(item.categories)
					? (item.categories as string[])
					: [];
				const topic = (categories[0] || 'medium').toString().toLowerCase().replace(/\s+/g, '-');
				return {
					date: formatYearMonth(iso),
					dateIso: iso,
					title: (item.title || 'Untitled').trim(),
					excerpt,
					topic,
					href: item.link || 'https://medium.com/@_gdantas',
				};
			})
			.sort((a, b) => (a.dateIso < b.dateIso ? 1 : -1));

		return {
			props: { posts },
			revalidate: 3600,
		};
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error('[writing] failed to fetch Medium feed:', err);
		return {
			props: { posts: [] },
			revalidate: 3600,
		};
	}
};

// /writing como CHANGELOG.md: cada post do Medium é uma release. A versão é
// só a ordem de publicação (v0.1.0 = o mais antigo); o feed é lido no build.

export function WritingPage({ posts, locale = 'pt' }: WritingPageProps & { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<WritingPageInner posts={posts} />
		</I18nProvider>
	);
}

const ALL = 'all';

function WritingPageInner({ posts }: { posts: MediumPost[] }) {
	const t = useT();
	const { locale } = useI18n();
	const k = (key: string) => t(`workV2.writing.${key}`);
	const [topic, setTopic] = useState(ALL);
	const path = locale === 'en' ? '/en/writing' : '/writing';

	// posts vem do mais novo pro mais antigo; versão = posição a partir do fim.
	const releases = useMemo(
		() => posts.map((p, i) => ({ ...p, version: `v0.${posts.length - i}.0`, latest: i === 0 })),
		[posts],
	);

	const topics = useMemo(() => {
		const counts = new Map<string, number>();
		posts.forEach((p) => counts.set(p.topic, (counts.get(p.topic) ?? 0) + 1));
		return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
	}, [posts]);

	const visible = releases.filter((r) => topic === ALL || r.topic === topic);
	const byYear = useMemo(() => {
		const groups: { year: string; items: typeof visible }[] = [];
		visible.forEach((r) => {
			const year = r.date.slice(0, 4) || '----';
			const g = groups[groups.length - 1];
			if (g && g.year === year) g.items.push(r);
			else groups.push({ year, items: [r] });
		});
		return groups;
	}, [visible]);

	const listRef = useReveal({ stagger: 0.05, y: 16, scroll: true });

	return (
		<OperatorPage
			title={t('seo.writing.title')}
			description={t('seo.writing.description')}
			structuredData={buildCollectionPage({
				locale,
				path,
				name: t('seo.writing.title'),
				description: t('seo.writing.description'),
				items: posts.map((post) => ({ name: post.title, url: post.href })),
			})}
			active="/writing">
			<PageHero eyebrow={k('eyebrow')} titlePre={k('titlePre')} titleEm={k('titleEm')} lead={k('lead')} />

			{posts.length === 0 ? (
				<div className="wr-empty">
					<p>{k('empty')}</p>
					<a
						href="https://medium.com/@_gdantas"
						target="_blank"
						rel="noopener noreferrer"
						onClick={() =>
							posthog.capture('writing_post_opened', {
								post_title: 'medium-profile',
								post_slug: 'https://medium.com/@_gdantas',
								topic: 'profile',
							})
						}>
						{k('emptyCta')} ↗
					</a>
				</div>
			) : (
				<>
					{topics.length > 1 && (
						<div className="wr-filter">
							<ChipGroup
								name={k('filter')}
								value={topic}
								onChange={(v) => {
									setTopic(v);
									posthog.capture('writing_topic_filtered', { topic: v });
								}}
								options={[
									{ value: ALL, label: t('workV2.common.all'), count: posts.length },
									...topics.map(([name, count]) => ({ value: name, label: `#${name}`, count })),
								]}
							/>
						</div>
					)}

					<div ref={listRef} className="wr-log">
						{byYear.map((g) => (
							<section key={g.year} className="wr-year">
								<h2 className="wr-year-h">
									<span style={{ color: OP.dim2 }}>## </span>
									{g.year}
								</h2>
								<ol className="wr-list">
									{g.items.map((r) => (
										<li key={r.href} className="wr-rel">
											<div className="wr-rail" aria-hidden="true">
												<span className={`wr-node ${r.latest ? 'is-latest' : ''}`} />
											</div>
											<div className="wr-card">
												<div className="wr-meta">
													<span className="wr-ver">[{r.version}]</span>
													<span style={{ color: OP.dim2 }}>— {r.dateIso.slice(0, 10)}</span>
													{r.latest && <span className="wr-latest">{k('latest')}</span>}
												</div>
												<div className="wr-added">{k('added')}</div>
												<a
													href={r.href}
													target="_blank"
													rel="noopener noreferrer"
													className="wr-title"
													onClick={() =>
														posthog.capture('writing_post_opened', {
															post_title: r.title,
															post_slug: r.href,
															topic: r.topic,
														})
													}>
													{r.title} <span aria-hidden="true">↗</span>
												</a>
												{r.excerpt && <p className="wr-excerpt">- {r.excerpt}</p>}
												<span className="wr-topic">#{r.topic}</span>
											</div>
										</li>
									))}
								</ol>
							</section>
						))}
					</div>

					<p className="wr-foot">
						<span style={{ color: OP.amber }}>{visible.length}</span> {k('count')} · {k('source')}
					</p>
				</>
			)}

			<style jsx>{`
				.wr-filter {
					padding: 16px 20px;
					border: 1px solid ${OP.rule2};
					background: ${OP.bg2};
					border-radius: 6px;
				}
				.wr-log {
					margin-top: 40px;
					max-width: 900px;
				}
				.wr-year + .wr-year {
					margin-top: 36px;
				}
				.wr-year-h {
					margin: 0 0 18px;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-weight: 500;
					font-size: 28px;
					color: ${OP.fg};
				}
				.wr-list {
					list-style: none;
					margin: 0;
					padding: 0;
				}
				.wr-rel {
					display: grid;
					grid-template-columns: 28px minmax(0, 1fr);
					gap: 16px;
				}
				.wr-rail {
					position: relative;
					display: flex;
					justify-content: center;
				}
				.wr-rail::before {
					content: '';
					position: absolute;
					top: 0;
					bottom: 0;
					width: 1px;
					background: ${OP.rule2};
				}
				.wr-node {
					position: relative;
					margin-top: 24px;
					width: 11px;
					height: 11px;
					border-radius: 50%;
					background: ${OP.bg};
					border: 2px solid ${OP.dim2};
				}
				.wr-node.is-latest {
					border-color: ${OP.amber};
					background: ${OP.amber};
					box-shadow: 0 0 0 4px ${OP.amberSoft};
				}
				.wr-card {
					min-width: 0;
					margin-bottom: 14px;
					padding: 18px 22px;
					border: 1px solid ${OP.rule};
					background: ${OP.bg2};
					border-radius: 6px;
					transition: border-color 140ms ease;
				}
				.wr-card:hover,
				.wr-card:focus-within {
					border-color: ${OP.amberLine};
				}
				.wr-meta {
					display: flex;
					flex-wrap: wrap;
					align-items: center;
					gap: 6px 12px;
					font-family: ${OP.font};
					font-size: 13px;
				}
				.wr-ver {
					color: ${OP.amber};
				}
				.wr-latest {
					font-size: 10.5px;
					letter-spacing: 0.12em;
					text-transform: uppercase;
					color: ${OP.ok};
					border: 1px solid ${OP.ok};
					padding: 1px 6px;
				}
				.wr-added {
					margin-top: 12px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.dim2};
				}
				.wr-title {
					display: inline-block;
					margin-top: 6px;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 20px;
					line-height: 1.3;
					color: ${OP.fg};
					text-decoration: none;
					overflow-wrap: anywhere;
				}
				.wr-title:hover,
				.wr-title:focus-visible {
					color: ${OP.amberHi};
				}
				.wr-excerpt {
					margin: 10px 0 0;
					font-family: ${OP.sans};
					font-size: 15px;
					line-height: 1.6;
					color: ${OP.dim};
				}
				.wr-topic {
					display: inline-block;
					margin-top: 12px;
					font-family: ${OP.font};
					font-size: 12px;
					color: ${OP.violetText};
				}
				.wr-foot {
					margin: 24px 0 0;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim};
				}
				.wr-empty {
					padding: 28px 24px;
					border: 1px dashed ${OP.rule2};
					font-family: ${OP.sans};
					font-size: 16px;
					color: ${OP.dim};
				}
				.wr-empty p {
					margin: 0 0 14px;
				}
				.wr-empty a {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
				}
				@media (max-width: 640px) {
					.wr-rel {
						grid-template-columns: 14px minmax(0, 1fr);
						gap: 10px;
					}
					.wr-card {
						padding: 16px;
					}
					.wr-title {
						font-size: 17px;
					}
					.wr-filter {
						padding: 14px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
