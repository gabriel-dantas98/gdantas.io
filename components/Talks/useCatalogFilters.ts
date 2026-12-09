import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import posthog from 'posthog-js';

import { fold, FORMATS, THEMES, type CatalogTalk, type FormatId, type ThemeId } from './catalog';

// Estado dos filtros do catálogo, espelhado na query string (?q, ?tema,
// ?formato, ?ano, ?cidade). Static export não tem query no build, então a URL
// é lida no client depois do mount e reescrita com replaceState.

export interface CatalogFilters {
	q: string;
	theme: ThemeId | null;
	format: FormatId | null;
	year: number | null;
	city: string | null;
}

export type FilterKey = 'tema' | 'formato' | 'ano' | 'cidade';

const EMPTY: CatalogFilters = { q: '', theme: null, format: null, year: null, city: null };

function readUrl(): CatalogFilters {
	const p = new URLSearchParams(window.location.search);
	const theme = p.get('tema') as ThemeId | null;
	const format = p.get('formato') as FormatId | null;
	const year = Number(p.get('ano'));
	return {
		q: p.get('q') || '',
		theme: theme && THEMES.includes(theme) ? theme : null,
		format: format && FORMATS.includes(format) ? format : null,
		year: Number.isInteger(year) && year > 2000 ? year : null,
		city: p.get('cidade') || null,
	};
}

function writeUrl(f: CatalogFilters) {
	const p = new URLSearchParams();
	if (f.q) p.set('q', f.q);
	if (f.theme) p.set('tema', f.theme);
	if (f.format) p.set('formato', f.format);
	if (f.year) p.set('ano', String(f.year));
	if (f.city) p.set('cidade', f.city);
	const qs = p.toString();
	const url = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
	window.history.replaceState(window.history.state, '', url);
}

export function matchesTalk(talk: CatalogTalk, f: CatalogFilters, haystack: string): boolean {
	if (f.theme && !talk.themes.includes(f.theme)) return false;
	if (f.format && talk.format !== f.format) return false;
	if (f.year && talk.year !== f.year) return false;
	if (f.city && talk.city !== f.city) return false;
	const q = fold(f.q.trim());
	if (!q) return true;
	return q.split(/\s+/).every((word) => haystack.includes(word));
}

export function useCatalogFilters(talks: CatalogTalk[], haystackOf: (t: CatalogTalk) => string) {
	const [filters, setFilters] = useState<CatalogFilters>(EMPTY);
	const ready = useRef(false);

	useEffect(() => {
		setFilters(readUrl());
		ready.current = true;
	}, []);

	useEffect(() => {
		if (ready.current) writeUrl(filters);
	}, [filters]);

	// Busca vira evento só quando a pessoa para de digitar.
	useEffect(() => {
		const q = filters.q.trim();
		if (!q) return;
		const id = window.setTimeout(() => {
			posthog.capture('talk_search_used', { query_length: q.length });
		}, 900);
		return () => window.clearTimeout(id);
	}, [filters.q]);

	const setQuery = useCallback((q: string) => setFilters((f) => ({ ...f, q })), []);

	const setFilter = useCallback((key: FilterKey, value: string | number | null) => {
		posthog.capture('talk_filter_applied', { filter: key, value: value ?? 'all' });
		setFilters((f) => {
			if (key === 'tema') return { ...f, theme: value as ThemeId | null };
			if (key === 'formato') return { ...f, format: value as FormatId | null };
			if (key === 'ano') return { ...f, year: value as number | null };
			return { ...f, city: value as string | null };
		});
	}, []);

	const clear = useCallback(() => setFilters(EMPTY), []);

	const haystacks = useMemo(
		() => new Map(talks.map((x) => [x.slug, fold(haystackOf(x))])),
		[talks, haystackOf],
	);
	const results = useMemo(
		() => talks.filter((x) => matchesTalk(x, filters, haystacks.get(x.slug) || '')),
		[talks, filters, haystacks],
	);

	const active =
		!!filters.q.trim() || !!filters.theme || !!filters.format || !!filters.year || !!filters.city;

	return { filters, results, active, setQuery, setFilter, clear };
}
