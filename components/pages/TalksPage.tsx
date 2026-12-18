import React, { useCallback, useMemo } from 'react';
import type { GetStaticProps } from 'next';

import { AgentCameo } from '~/components/Lab/AgentCameo';
import { OP, OperatorPage, useReveal } from '~/components/Operator';
import { Catalog } from '~/components/Talks/TalkCatalog';
import { buildCatalog, catalogCities, fold, type CatalogTalk } from '~/components/Talks/catalog';
import { CoverRail } from '~/components/Talks/CoverRail';
import { Featured } from '~/components/Talks/Featured';
import { useTalksT } from '~/components/Talks/i18n';
import { TalksByCity } from '~/components/Talks/TalksByCity';
import { TalksStyles } from '~/components/Talks/styles';
import { eyebrow } from '~/components/Talks/ui';
import { useCatalogFilters } from '~/components/Talks/useCatalogFilters';
import { I18nProvider, useI18n, useT, withLocale } from '~/lib/i18n';
import { resolveTalkCopy } from '~/lib/talk-copy';
import { buildCollectionPage } from '~/lib/structured-data';

interface TalksProps {
	talks: CatalogTalk[];
}

// /talks: bento com o último palco (deck rodando), coverflow das capas,
// catálogo com busca/filtros e o mapa do circuito. Tudo sai de
// data/presentations.json via buildCatalog().
export const getStaticProps: GetStaticProps<TalksProps> = async () => {
	return { props: { talks: buildCatalog() } };
};

export function TalksPage({ talks, locale = 'pt' }: TalksProps & { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<TalksPageInner talks={talks} />
		</I18nProvider>
	);
}

function TalksPageInner({ talks }: { talks: CatalogTalk[] }) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const heroRef = useReveal({ stagger: 0.08, y: 22 });
	const path = locale === 'en' ? '/en/talks' : '/talks';

	const copyOf = useCallback(
		(x: CatalogTalk) =>
			resolveTalkCopy(t, x.slug, { title: x.title, description: x.description }),
		[t],
	);
	// Busca olha título/descrição traduzidos + evento, cidade, temas e formato.
	const haystackOf = useCallback(
		(x: CatalogTalk) => {
			const c = copyOf(x);
			return [
				c.title,
				c.description,
				x.title,
				x.event,
				x.location,
				x.year,
				tt(`formats.${x.format}`),
				...x.themes.map((th) => tt(`themes.${th}`)),
			].join(' ');
		},
		[copyOf, tt],
	);
	const state = useCatalogFilters(talks, haystackOf);

	const stats = useMemo(() => {
		const years = talks.map((x) => x.year).filter((y): y is number => !!y);
		return {
			talks: talks.length,
			events: new Set(talks.map((x) => fold(x.event.replace(/\d{4}.*/, '').trim()))).size,
			cities: catalogCities(talks).filter((c) => c.city !== 'online').length,
			since: Math.min(...years),
		};
	}, [talks]);

	const filterCity = useCallback(
		(city: string) => {
			state.setFilter('cidade', city);
			document
				.getElementById('catalogo')
				?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		},
		[state],
	);

	const [featured, ...rest] = talks;

	return (
		<OperatorPage
			title={tt('seo.title')}
			description={tt('seo.description')}
			structuredData={buildCollectionPage({
				locale,
				path,
				name: tt('seo.title'),
				description: tt('seo.description'),
				items: talks.map((x) => ({
					name: copyOf(x).title,
					url: withLocale(`/talks/${x.slug}`, locale),
				})),
			})}
			active="/talks"
		>
			<TalksStyles />

			<header ref={heroRef} className="tk-hero">
				<div>
					<div style={eyebrow}>{tt('hero.eyebrow')}</div>
					<h1 className="tk-h1">
						{tt('hero.titleLead')}{' '}
						<span style={{ color: OP.amber }}>{tt('hero.titleEm')}</span>.
					</h1>
					<p className="tk-lede">{tt('hero.lede')}</p>
				</div>
				<div>
					<AgentCameo
						name="jeronimo"
						source="talks_hero"
						size={150}
						style={{ marginLeft: 'auto', marginBottom: 8 }}
					/>
					<div className="tk-stats">
						<div>
							<b>{stats.talks}</b>
							<span>{tt('hero.stats.talks')}</span>
						</div>
						<div>
							<b>{stats.events}</b>
							<span>{tt('hero.stats.events')}</span>
						</div>
						<div>
							<b>{stats.cities}</b>
							<span>{tt('hero.stats.cities')}</span>
						</div>
						<div>
							<b>{stats.since}</b>
							<span>{tt('hero.stats.since')}</span>
						</div>
					</div>
				</div>
			</header>

			{featured && <Featured talk={featured} next={rest.slice(0, 2)} />}
			<CoverRail talks={talks} />
			<Catalog talks={talks} state={state} />
			<TalksByCity talks={talks} onFilterCity={filterCity} />
			<div style={{ height: 96 }} />
		</OperatorPage>
	);
}
