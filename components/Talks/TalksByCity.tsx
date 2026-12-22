import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP } from '~/components/Operator';
import { useI18n, withLocale } from '~/lib/i18n';
import { resolveTalkCopy } from '~/lib/talk-copy';
import { catalogCities, catalogYears, formatTalkDate, type CatalogTalk } from './catalog';
import { useTalksT } from './i18n';
import { eyebrow, FormatBadge } from './ui';

export function TalksByCity({
	talks,
	onFilterCity,
}: {
	talks: CatalogTalk[];
	onFilterCity: (city: string) => void;
}) {
	const { locale, t } = useI18n();
	const tt = useTalksT();
	const years = useMemo(() => catalogYears(talks).reverse(), [talks]);
	const [year, setYear] = useState<number | null>(null);
	const [selected, setSelected] = useState<string | null>(null);
	const [playing, setPlaying] = useState(false);

	// Sem data, a palestra entra só em "todas". O catálogo já vem em ordem decrescente.
	const visible = year === null ? talks : talks.filter((x) => x.year && x.year <= year);
	const cities = catalogCities(visible);
	const city = cities.find((c) => c.city === selected)?.city ?? visible[0]?.city;
	const label = (name: string) => name === 'online' ? tt('catalog.online') : name;

	useEffect(() => {
		if (!playing || year === null) return;
		const next = years[years.indexOf(year) + 1] ?? null;
		const timer = window.setTimeout(() => {
			setYear(next);
			if (next === null) setPlaying(false);
		}, 1800);
		return () => window.clearTimeout(timer);
	}, [playing, year, years]);

	function togglePlay() {
		if (!playing) {
			posthog.capture('talk_map_timeline_played', {});
			if (year === null) setYear(years[0]);
		}
		setPlaying(!playing);
	}

	if (!city) return null;
	const items = visible.filter((x) => x.city === city);

	return (
		<section id="circuito" className="tk-places">
			<div style={eyebrow}>{tt('places.eyebrow')}</div>
			<h2 className="tk-h2">
				{tt('places.titleLead')} <span style={{ color: OP.amber }}>{tt('places.titleEm')}</span>
			</h2>
			<div className="tk-years" role="group" aria-label={tt('catalog.filters.year')}>
				{[null, ...years].map((value) => (
					<button
						key={value ?? 'all'}
						type="button"
						aria-pressed={year === value}
						onClick={() => {
							setPlaying(false);
							setYear(value);
							posthog.capture('talk_map_year_changed', { year: value ?? 'all' });
						}}>
						{value === null ? tt('places.all') : tt('places.upTo', { year: value })}
					</button>
				))}
				{years.length > 1 && (
					<button type="button" className="tk-play" onClick={togglePlay} aria-pressed={playing}>
						{playing ? tt('places.pause') : tt('places.play')}
					</button>
				)}
			</div>
			<div className="tk-locations">
				<div className="tk-cities">
					{cities.map((c) => (
						<button
							key={c.city}
							className="tk-city"
							type="button"
							aria-pressed={city === c.city}
							onClick={() => {
								setPlaying(false);
								setSelected(c.city);
								posthog.capture('talk_map_city_selected', { city: c.city, via: 'chip' });
							}}>
							<span>{label(c.city)}</span>
							<span>{String(c.count).padStart(2, '0')}</span>
						</button>
					))}
				</div>
				<div className="tk-city-talks">
					<h3 aria-live="polite">{label(city)} <span>· {items.length}</span></h3>
					<ul>
						{items.map((x) => {
							const { title } = resolveTalkCopy(t, x.slug, x);
							return (
								<li key={x.slug}>
									<Link
										href={withLocale(`/talks/${x.slug}`, locale)}
										onClick={() => posthog.capture('talk_clicked', {
											talk_title: title, talk_type: x.format, talk_slug: x.slug, source: 'talks_map',
										})}>
										<small>{[formatTalkDate(x.date, locale), x.event].filter(Boolean).join(' · ')}</small>
										<span>{title} <span aria-hidden>→</span></span>
										<FormatBadge talk={x} />
									</Link>
								</li>
							);
						})}
					</ul>
					<button type="button" className="tk-link" onClick={() => onFilterCity(city)}>
						{tt('places.seeInCatalog')}
					</button>
				</div>
			</div>
		</section>
	);
}
