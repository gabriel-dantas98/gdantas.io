import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, useReveal } from '~/components/Operator';
import { useI18n, useT, withLocale } from '~/lib/i18n';
import { resolveTalkCopy } from '~/lib/talk-copy';
import { catalogYears, CITY_GEO, formatTalkDate, type CatalogTalk } from './catalog';
import { useTalksT } from './i18n';
import { eyebrow } from './ui';

// "O circuito": mapa isométrico desenhado pelo motor do deck
// (public/deck-engine/scenes/talks-map.html). O iframe só sobe quando a seção
// chega perto da tela. A linha do tempo e a cidade escolhida moram aqui e vão
// pra cena por postMessage; hover/clique na cena voltam do mesmo jeito.

const SCENE = '/deck-engine/scenes/talks-map.html';

// Cores pastel do deck (OperatorDeck.palette), pra legenda bater com a cena.
const SLAB_COLORS = { deck: '#f5c96b', slides: '#cdbcf0', video: '#f3b6d9', podcast: '#bfe3c4' } as const;

interface Stack {
	city: string;
	label: string;
	x: number;
	y: number;
	cloud?: boolean;
	slabs: { slug: string; format: string; year?: number }[];
}

// Lat/lon → grade iso (leste = +x, sul = +y), com repulsão simples pra cidades
// vizinhas (São Paulo e Campinas) não se sobreporem.
function buildStacks(talks: CatalogTalk[], onlineLabel: string): Stack[] {
	const byCity = new Map<string, CatalogTalk[]>();
	for (const x of talks) byCity.set(x.city, [...(byCity.get(x.city) || []), x]);
	const K = 2.2;
	const land: Stack[] = [];
	let cloud: Stack | null = null;
	byCity.forEach((list, city) => {
		const slabs = [...list]
			.sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))
			.map((x) => ({ slug: x.slug, format: x.format, ...(x.year ? { year: x.year } : {}) }));
		const geo = CITY_GEO[city];
		if (city === 'online' || !geo) {
			if (city === 'online') cloud = { city, label: onlineLabel, x: 0, y: 0, cloud: true, slabs };
			return;
		}
		land.push({ city, label: city, x: (geo[1] + 49.3) * K, y: -(geo[0] + 24.2) * K, slabs });
	});
	for (let iter = 0; iter < 40; iter++) {
		for (const a of land)
			for (const b of land) {
				if (a === b) continue;
				const dx = b.x - a.x;
				const dy = b.y - a.y;
				const d = Math.hypot(dx, dy) || 0.01;
				if (d < 3.4) {
					const push = (3.4 - d) / 2;
					b.x += (dx / d) * push;
					b.y += (dy / d) * push;
					a.x -= (dx / d) * push;
					a.y -= (dy / d) * push;
				}
			}
	}
	const out: Stack[] = [...land];
	if (cloud) {
		const c = cloud as Stack;
		const maxX = Math.max(...land.map((s) => s.x), 0);
		const maxY = Math.max(...land.map((s) => s.y), 0);
		out.push({ ...c, x: maxX + 1.5, y: maxY + 4.5 });
	}
	return out;
}

function useNear<T extends HTMLElement>() {
	const ref = useRef<T>(null);
	const [near, setNear] = useState(false);
	useEffect(() => {
		const el = ref.current;
		if (!el || near) return;
		if (typeof IntersectionObserver === 'undefined') return setNear(true);
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					setNear(true);
					io.disconnect();
				}
			},
			{ rootMargin: '400px' },
		);
		io.observe(el);
		return () => io.disconnect();
	}, [near]);
	return { ref, near };
}

export function TalksMap({
	talks,
	onFilterCity,
}: {
	talks: CatalogTalk[];
	onFilterCity: (city: string) => void;
}) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const headRef = useReveal({ stagger: 0.08, y: 20, scroll: true });
	const { ref: hostRef, near } = useNear<HTMLDivElement>();
	const frameRef = useRef<HTMLIFrameElement>(null);

	const years = useMemo(() => catalogYears(talks).slice().reverse(), [talks]);
	const [year, setYear] = useState<number | null>(null);
	const [selected, setSelected] = useState<string | null>(null);
	const [hovered, setHovered] = useState<string | null>(null);
	const [playing, setPlaying] = useState(false);

	const cityLabel = useCallback(
		(city: string) => (city === 'online' ? tt('map.online') : city),
		[tt],
	);
	const stacks = useMemo(() => buildStacks(talks, tt('map.online')), [talks, tt]);
	const counts = useMemo(
		() =>
			stacks
				.map((s) => ({
					city: s.city,
					n: s.slabs.filter((x) => year == null || (x.year && x.year <= year)).length,
				}))
				.sort((a, b) => b.n - a.n),
		[stacks, year],
	);

	const send = useCallback(() => {
		frameRef.current?.contentWindow?.postMessage(
			{
				type: 'talks-map:state',
				stacks,
				year,
				focus: selected,
				upTo: tt('map.upTo', { year: '' }).trim(),
				all: tt('map.all'),
			},
			window.location.origin,
		);
	}, [stacks, year, selected, tt]);

	useEffect(() => {
		send();
	}, [send]);

	useEffect(() => {
		const onMsg = (e: MessageEvent) => {
			if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
			const data = e.data as { type?: string; city?: string | null };
			if (data.type === 'talks-map:ready') send();
			if (data.type === 'talks-map:hover') setHovered(data.city || null);
			if (data.type === 'talks-map:select' && data.city) pickCity(data.city, 'scene');
		};
		window.addEventListener('message', onMsg);
		return () => window.removeEventListener('message', onMsg);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [send]);

	const pickCity = (city: string, via: 'scene' | 'chip') => {
		setSelected((cur) => (cur === city ? null : city));
		posthog.capture('talk_map_city_selected', { city, via });
	};

	const pickYear = (y: number | null, via: 'chip' | 'play') => {
		setYear(y);
		if (via === 'chip') posthog.capture('talk_map_year_changed', { year: y ?? 'all' });
	};

	// "Tocar a linha do tempo": anda um ano por vez e termina em "tudo".
	useEffect(() => {
		if (!playing) return;
		const seq: (number | null)[] = [...years, null];
		let i = year == null ? 0 : seq.indexOf(year) + 1;
		const step = () => {
			if (i >= seq.length) return setPlaying(false);
			setYear(seq[i]);
			i += 1;
		};
		step();
		const id = window.setInterval(step, 1300);
		return () => window.clearInterval(id);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [playing]);

	const togglePlay = () => {
		if (!playing) posthog.capture('talk_map_timeline_played', {});
		setPlaying((p) => !p);
	};

	const shown = selected || hovered;
	const cityTalks = shown
		? talks.filter((x) => x.city === shown && (year == null || (x.year && x.year <= year)))
		: [];

	return (
		<section id="circuito" style={{ marginTop: 144, scrollMarginTop: 80 }}>
			<div ref={headRef}>
				<div style={eyebrow}>{tt('map.eyebrow')}</div>
				<h2 className="tk-h2" style={{ fontSize: OP.h2 }}>
					{tt('map.titleLead')} <span style={{ color: OP.amber }}>{tt('map.titleEm')}</span>{' '}
					{tt('map.titleTail')}.
				</h2>
				<p className="tk-lede">{tt('map.lede')}</p>
			</div>

			<div className="tk-map">
				<div ref={hostRef} className="tk-map-frame">
					{near ? (
						<iframe
							ref={frameRef}
							src={SCENE}
							title={tt('map.sceneTitle')}
							onLoad={send}
							style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
						/>
					) : (
						<span className="tk-map-loading">{tt('map.loading')}</span>
					)}
				</div>

				<div className="tk-map-side">
					<div className="tk-map-years" role="group" aria-label={tt('catalog.filters.year')}>
						<button type="button" className="tk-chip tk-play" onClick={togglePlay} aria-pressed={playing}>
							{playing ? tt('map.pause') : tt('map.play')}
						</button>
						<div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
							{years.map((y) => (
								<button
									key={y}
									type="button"
									className="tk-chip"
									aria-pressed={year === y}
									onClick={() => pickYear(y, 'chip')}
									style={year === y ? { background: OP.amber, borderColor: OP.amber, color: OP.bg } : undefined}>
									{tt('map.upTo', { year: y })}
								</button>
							))}
							<button
								type="button"
								className="tk-chip"
								aria-pressed={year == null}
								onClick={() => pickYear(null, 'chip')}
								style={year == null ? { background: OP.amber, borderColor: OP.amber, color: OP.bg } : undefined}>
								{tt('map.all')}
							</button>
						</div>
					</div>

					<div className="tk-map-legend">
						{(Object.keys(SLAB_COLORS) as (keyof typeof SLAB_COLORS)[]).map((f) => (
							<span key={f}>
								<i style={{ background: SLAB_COLORS[f] }} />
								{tt(`formats.${f}`)}
							</span>
						))}
					</div>

					<div className="tk-map-cities">
						{counts.map((c) => (
							<button
								key={c.city}
								type="button"
								className="tk-city"
								aria-pressed={selected === c.city}
								data-hover={hovered === c.city || undefined}
								onClick={() => pickCity(c.city, 'chip')}
								onMouseEnter={() => setHovered(c.city)}
								onMouseLeave={() => setHovered(null)}>
								<span>{cityLabel(c.city)}</span>
								<span className="tk-city-n">{String(c.n).padStart(2, '0')}</span>
							</button>
						))}
					</div>

					<div className="tk-map-detail" aria-live="polite">
						{!shown && <p style={{ margin: 0, color: OP.dim2 }}>{tt('map.pick')}</p>}
						{shown && (
							<>
								<div style={{ fontFamily: OP.font, fontSize: 12, color: OP.amber, letterSpacing: '.08em' }}>
									{cityTalks.length === 1
										? tt('map.cityTalksOne', { city: cityLabel(shown) })
										: tt('map.cityTalks', { n: cityTalks.length, city: cityLabel(shown) })}
								</div>
								<ul>
									{cityTalks.map((x) => {
										const copy = resolveTalkCopy(t, x.slug, { title: x.title, description: x.description });
										return (
											<li key={x.slug}>
												{selected ? (
													<Link
														href={withLocale(`/talks/${x.slug}`, locale)}
														onClick={() =>
															posthog.capture('talk_clicked', {
																talk_title: copy.title,
																talk_type: x.format,
																talk_slug: x.slug,
																source: 'talks_map',
															})
														}>
														{copy.title}
													</Link>
												) : (
													<span>{copy.title}</span>
												)}
												<small>{formatTalkDate(x.date, locale) || '—'}</small>
											</li>
										);
									})}
								</ul>
								{selected && (
									<button type="button" className="tk-link" onClick={() => onFilterCity(selected)}>
										{tt('map.seeInCatalog')}
									</button>
								)}
							</>
						)}
					</div>
				</div>
			</div>
		</section>
	);
}
