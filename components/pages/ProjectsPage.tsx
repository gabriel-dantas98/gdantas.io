import React, { useMemo, useState } from 'react';
import type { GetStaticProps } from 'next';
import posthog from 'posthog-js';

import { OP, OperatorPage } from '~/components/Operator';
import { CatalogRow, ChipGroup, EntitySheet, PageHero, type CatalogLabels } from '~/components/Work';
import { fetchCatalog, type CatalogEntry } from '~/components/Work/catalog-data';
import { I18nProvider, useI18n, useT } from '~/lib/i18n';
import { buildCollectionPage } from '~/lib/structured-data';

// /projects como catálogo de serviços (estilo Backstage): cada repo é um
// componente com tipo, linguagem e ciclo de vida. Filtros viram flags de CLI.

interface ProjectsProps {
	catalog: CatalogEntry[] | null;
}

export const getStaticProps: GetStaticProps<ProjectsProps> = async () => {
	const catalog = await fetchCatalog();
	return { props: { catalog }, revalidate: 3600 };
};

type SortKey = 'recent' | 'stars' | 'name';
const ALL = 'all';
const TYPES = ['tool', 'talk', 'study', 'list'] as const;
const LIFECYCLES = ['active', 'stable', 'legacy'] as const;
const SORTS: SortKey[] = ['recent', 'stars', 'name'];

export function ProjectsPage({ catalog, locale = 'pt' }: ProjectsProps & { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<ProjectsPageInner catalog={catalog} />
		</I18nProvider>
	);
}

function ProjectsPageInner({ catalog }: ProjectsProps) {
	const t = useT();
	const { locale } = useI18n();
	const k = (key: string) => t(`workV2.projects.${key}`);
	const entries = useMemo(() => catalog ?? [], [catalog]);

	const [type, setType] = useState<string>(ALL);
	const [lang, setLang] = useState<string>(ALL);
	const [life, setLife] = useState<string>(ALL);
	const [sort, setSort] = useState<SortKey>('recent');
	const [selectedUrl, setSelectedUrl] = useState<string | null>(null);

	const languages = useMemo(() => {
		const counts = new Map<string, number>();
		entries.forEach((e) => {
			if (e.language) counts.set(e.language, (counts.get(e.language) ?? 0) + 1);
		});
		return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
	}, [entries]);

	const stats = useMemo(
		() => ({
			components: entries.length,
			languages: languages.length,
			stars: entries.reduce((n, e) => n + e.stars, 0),
			lastPush: entries.reduce((d, e) => (e.pushedAt > d ? e.pushedAt : d), ''),
		}),
		[entries, languages],
	);

	const visible = useMemo(() => {
		const list = entries.filter(
			(e) =>
				(type === ALL || e.type === type) &&
				(lang === ALL || e.language === lang) &&
				(life === ALL || e.lifecycle === life),
		);
		const by: Record<SortKey, (a: CatalogEntry, b: CatalogEntry) => number> = {
			recent: (a, b) => b.pushedAt.localeCompare(a.pushedAt),
			stars: (a, b) => b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt),
			name: (a, b) => a.name.localeCompare(b.name),
		};
		return list.sort(by[sort]);
	}, [entries, type, lang, life, sort]);

	const filter = (name: string, setter: (v: string) => void) => (value: string) => {
		setter(value);
		posthog.capture('catalog_filter_applied', { filter: name, value });
	};

	const reset = () => {
		setType(ALL);
		setLang(ALL);
		setLife(ALL);
		posthog.capture('catalog_filter_applied', { filter: 'reset', value: ALL });
	};

	const command = [
		'catalog get components',
		type !== ALL && `--type=${type}`,
		lang !== ALL && `--lang=${lang.toLowerCase().replace(/\s+/g, '-')}`,
		life !== ALL && `--lifecycle=${life}`,
		`--sort=${sort}`,
	]
		.filter(Boolean)
		.join(' ');

	// Ficha aberta: a escolhida, se ainda visível no filtro; senão a primeira.
	const selected = visible.find((e) => e.url === selectedUrl) ?? visible[0] ?? null;

	const labels: CatalogLabels = {
		type: (e) => k(`types.${e.type}`),
		lifecycle: (e) => k(`lifecycle.${e.lifecycle}`),
		owner: k('owner'),
		push: k('push'),
		inspect: k('inspect'),
		noLang: k('noLang'),
		about: k('sheet.about'),
		links: k('sheet.links'),
		talk: k('sheet.talk'),
		homepage: k('sheet.homepage'),
		system: k('sheet.signals'),
	};

	const select = (e: CatalogEntry) => {
		setSelectedUrl(e.url);
		posthog.capture('catalog_entity_viewed', { project_name: e.name, project_type: e.type });
	};

	// project_clicked continua sendo o clique que sai pro repo (ou homepage/talk).
	const open = (e: CatalogEntry, target: 'repo' | 'homepage' | 'talk') =>
		posthog.capture('project_clicked', {
			project_name: e.name,
			project_type: e.type,
			language: e.language,
			lifecycle: e.lifecycle,
			target,
		});

	const countOf = (pred: (e: CatalogEntry) => boolean) => entries.filter(pred).length;
	const path = locale === 'en' ? '/en/projects' : '/projects';

	return (
		<OperatorPage
			title={t('seo.projects.title')}
			description={t('seo.projects.description')}
			structuredData={buildCollectionPage({
				locale,
				path,
				name: t('seo.projects.title'),
				description: t('seo.projects.description'),
				items: entries.map((e) => ({ name: e.name, url: e.url })),
			})}
			active="/projects">
			<PageHero
				eyebrow={k('eyebrow')}
				titlePre={k('titlePre')}
				titleEm={k('titleEm')}
				lead={k('lead')}>
				{entries.length > 0 && (
					<dl className="pj-stats">
						{(
							[
								['components', stats.components],
								['languages', stats.languages],
								['stars', stats.stars],
								['lastPush', stats.lastPush],
							] as const
						).map(([key, value]) => (
							<div key={key}>
								<dt>{k(`stats.${key}`)}</dt>
								<dd>{value}</dd>
							</div>
						))}
					</dl>
				)}
			</PageHero>

			{catalog === null ? (
				<div className="pj-empty">
					<p>{k('offline')}</p>
					<a
						href="https://github.com/gabriel-dantas98"
						target="_blank"
						rel="noopener noreferrer"
						onClick={() => posthog.capture('project_clicked', { project_name: 'github-profile', source: 'offline' })}>
						{k('offlineCta')} ↗
					</a>
				</div>
			) : (
				<>
					<section className="pj-toolbar" aria-label="filters">
						<div className="pj-cmd" aria-live="polite">
							<span style={{ color: OP.ok }}>gd@platform</span>
							<span style={{ color: OP.dim2 }}>:~$ </span>
							<span>{command}</span>
						</div>
						<div className="pj-groups">
							<ChipGroup
								name={k('filters.type')}
								value={type}
								onChange={filter('type', setType)}
								options={[
									{ value: ALL, label: t('workV2.common.all'), count: entries.length },
									...TYPES.filter((x) => countOf((e) => e.type === x) > 0).map((x) => ({
										value: x,
										label: k(`types.${x}`),
										count: countOf((e) => e.type === x),
									})),
								]}
							/>
							<ChipGroup
								name={k('filters.lang')}
								value={lang}
								onChange={filter('lang', setLang)}
								options={[
									{ value: ALL, label: t('workV2.common.all') },
									...languages.map(([name, count]) => ({ value: name, label: name, count })),
								]}
							/>
							<ChipGroup
								name={k('filters.lifecycle')}
								value={life}
								onChange={filter('lifecycle', setLife)}
								options={[
									{ value: ALL, label: t('workV2.common.all') },
									...LIFECYCLES.map((x) => ({
										value: x,
										label: k(`lifecycle.${x}`),
										count: countOf((e) => e.lifecycle === x),
									})),
								]}
							/>
							<ChipGroup
								name={k('filters.sort')}
								value={sort}
								onChange={(v) => {
									setSort(v as SortKey);
									posthog.capture('catalog_sorted', { sort: v });
								}}
								options={SORTS.map((x) => ({ value: x, label: k(`sort.${x}`) }))}
							/>
						</div>
						<p className="pj-hint">{k('lifecycleHint')}</p>
					</section>

					{visible.length === 0 ? (
						<div className="pj-empty">
							<p>{k('empty')}</p>
							<button type="button" onClick={reset}>
								{k('reset')}
							</button>
						</div>
					) : (
						<div className="pj-split">
							<div className="pj-list">
								{visible.map((e) => (
									<div key={e.url} className="pj-item" data-url={e.url}>
										<CatalogRow
											entry={e}
											labels={labels}
											selected={e.url === selected?.url}
											onSelect={() => select(e)}
										/>
										{e.url === selected?.url && (
											<div className="pj-inline">
												<EntitySheet entry={e} labels={labels} onOpen={(target) => open(e, target)} />
											</div>
										)}
									</div>
								))}
							</div>
							{selected && (
								<div className="pj-sheet">
									<EntitySheet
										key={selected.url}
										entry={selected}
										labels={labels}
										onOpen={(target) => open(selected, target)}
									/>
								</div>
							)}
						</div>
					)}

					<p className="pj-count">
						<span style={{ color: OP.amber }}>{visible.length}</span> / {entries.length} {k('count')}
					</p>
				</>
			)}

			<style jsx>{`
				.pj-stats {
					margin: 36px 0 0;
					display: flex;
					flex-wrap: wrap;
					gap: 16px 36px;
				}
				.pj-stats dt {
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.14em;
					text-transform: uppercase;
					color: ${OP.dim2};
				}
				.pj-stats dd {
					margin: 6px 0 0;
					font-family: ${OP.font};
					font-stretch: 87.5%;
					font-size: 24px;
					color: ${OP.fg};
					white-space: nowrap;
				}
				.pj-toolbar {
					border: 1px solid ${OP.rule2};
					background: ${OP.bg2};
					border-radius: 6px;
					padding: 18px 20px 16px;
				}
				.pj-cmd {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.codeFg};
					padding: 10px 12px;
					background: ${OP.bg};
					border: 1px solid ${OP.rule};
					overflow-wrap: anywhere;
				}
				.pj-groups {
					margin-top: 16px;
					display: grid;
					gap: 12px;
				}
				.pj-hint {
					margin: 14px 0 0;
					font-family: ${OP.sans};
					font-size: 13px;
					color: ${OP.dim2};
				}
				.pj-split {
					margin-top: 28px;
					display: grid;
					grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
					gap: 40px;
					align-items: start;
				}
				.pj-list {
					border-top: 1px solid ${OP.rule2};
				}
				.pj-sheet {
					position: sticky;
					top: 88px;
				}
				.pj-inline {
					display: none;
				}
				.pj-count {
					margin: 28px 0 0;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.dim};
				}
				.pj-empty {
					margin-top: 24px;
					padding: 28px 24px;
					border: 1px dashed ${OP.rule2};
					font-family: ${OP.sans};
					font-size: 16px;
					color: ${OP.dim};
				}
				.pj-empty p {
					margin: 0 0 14px;
					max-width: 620px;
				}
				.pj-empty a,
				.pj-empty button {
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
					background: none;
					border: 1px solid ${OP.amberLine};
					padding: 8px 14px;
					text-decoration: none;
					cursor: pointer;
				}
				@media (max-width: 900px) {
					.pj-split {
						grid-template-columns: minmax(0, 1fr);
					}
					.pj-sheet {
						display: none;
					}
					.pj-inline {
						display: block;
						padding: 12px 0 20px;
					}
				}
				@media (max-width: 760px) {
					.pj-toolbar {
						padding: 14px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
