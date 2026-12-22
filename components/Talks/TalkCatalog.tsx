import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, PreviewModal, TalkCover } from '~/components/Operator';
import { useI18n, useT, withLocale } from '~/lib/i18n';
import { resolveTalkCopy } from '~/lib/talk-copy';
import {
	catalogYears,
	formatTalkDate,
	FORMATS,
	FORMAT_COLORS,
	THEMES,
	type CatalogTalk,
} from './catalog';
import { useTalksT } from './i18n';
import { PreviewPanel } from './PreviewPanel';
import { FormatBadge, eyebrow } from './ui';
import type { useCatalogFilters } from './useCatalogFilters';

// A grade de programação: busca + filtros + lista agrupada por ano, com o
// painel de preview à direita. Teclado: `/` busca, ↑↓ navega, Enter abre o
// palco (é um link de verdade), espaço espia no modal, Esc fecha/limpa.

type Filters = ReturnType<typeof useCatalogFilters>;

export function Catalog({ talks, state }: { talks: CatalogTalk[]; state: Filters }) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const { filters, results, active, setQuery, setFilter, clear } = state;

	const searchRef = useRef<HTMLInputElement>(null);
	const listRef = useRef<HTMLDivElement>(null);
	const [focusSlug, setFocusSlug] = useState<string | null>(null);
	const [peek, setPeek] = useState<CatalogTalk | null>(null);
	const closePeek = useCallback(() => setPeek(null), []);

	const years = useMemo(() => catalogYears(talks), [talks]);
	const focused = results.find((x) => x.slug === focusSlug) || results[0] || null;

	const groups = useMemo(() => {
		const out: { key: string; label: string; items: CatalogTalk[] }[] = [];
		for (const x of results) {
			const key = x.year ? String(x.year) : 'nd';
			let g = out.find((o) => o.key === key);
			if (!g) {
				g = { key, label: x.year ? String(x.year) : tt('catalog.noDate'), items: [] };
				out.push(g);
			}
			g.items.push(x);
		}
		return out;
	}, [results, tt]);

	const openPeek = useCallback(
		(talk: CatalogTalk) => {
			const copy = resolveTalkCopy(t, talk.slug, { title: talk.title, description: talk.description });
			posthog.capture('talk_card_clicked', {
				talk_slug: talk.slug,
				talk_title: copy.title,
				talk_event: talk.event,
				source: 'catalog_peek',
			});
			setPeek(talk);
		},
		[t],
	);

	// `/` foca a busca em qualquer lugar da página (menos dentro de campos).
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== '/' || e.metaKey || e.ctrlKey) return;
			const el = e.target as HTMLElement;
			if (el.closest('input, textarea, [contenteditable="true"]')) return;
			e.preventDefault();
			searchRef.current?.focus();
			searchRef.current?.select();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	const rows = () => Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>('a.op-talk-card') || []);

	const focusRow = (i: number) => {
		const list = rows();
		if (!list.length) return;
		const el = list[Math.max(0, Math.min(list.length - 1, i))];
		el.focus();
		el.scrollIntoView({ block: 'nearest' });
	};

	const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			focusRow(0);
		} else if (e.key === 'Escape') {
			if (filters.q) setQuery('');
			else searchRef.current?.blur();
		} else if (e.key === 'Enter') {
			e.preventDefault();
			focusRow(0);
		}
	};

	const onRowKey = (e: React.KeyboardEvent<HTMLAnchorElement>, talk: CatalogTalk) => {
		const list = rows();
		const i = list.indexOf(e.currentTarget);
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			focusRow(i + 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (i === 0) searchRef.current?.focus();
			else focusRow(i - 1);
		} else if (e.key === 'Home') {
			e.preventDefault();
			focusRow(0);
		} else if (e.key === 'End') {
			e.preventDefault();
			focusRow(list.length - 1);
		} else if (e.key === ' ' || e.key === 'p') {
			e.preventDefault();
			if (talk.preview) openPeek(talk);
		} else if (e.key === 'Escape') {
			searchRef.current?.focus();
		}
	};

	const chip = (
		key: 'tema' | 'formato' | 'ano',
		value: string | number | null,
		label: string,
		on: boolean,
		color?: string,
	) => (
		<button
			key={`${key}-${value ?? 'all'}`}
			type="button"
			className="tk-chip"
			aria-pressed={on}
			onClick={() => setFilter(key, on && value !== null ? null : value)}
			style={on && color ? { borderColor: color, color: OP.bg, background: color } : undefined}>
			{label}
		</button>
	);

	const peekCopy = peek
		? resolveTalkCopy(t, peek.slug, { title: peek.title, description: peek.description })
		: null;

	return (
		<section id="catalogo" style={{ marginTop: 120, scrollMarginTop: 80 }}>
			<div style={eyebrow}>{tt('catalog.eyebrow')}</div>
			<h2 className="tk-h2">{tt('catalog.title')}</h2>

			{/* BUSCA + FILTROS */}
			<div className="tk-toolbar">
				<label className="tk-search">
					<span aria-hidden style={{ color: OP.amber }}>
						$ grep -i
					</span>
					<input
						ref={searchRef}
						type="search"
						value={filters.q}
						onChange={(e) => setQuery(e.target.value)}
						onKeyDown={onSearchKey}
						placeholder={tt('catalog.searchPlaceholder')}
						aria-label={tt('catalog.searchLabel')}
						aria-controls="tk-results"
						autoComplete="off"
						spellCheck={false}
					/>
					<kbd aria-hidden>/</kbd>
				</label>

				<div className="tk-filter-row">
					<span className="tk-filter-label">{tt('catalog.filters.theme')}</span>
					{chip('tema', null, tt('catalog.filters.all'), !filters.theme)}
					{THEMES.map((th) => chip('tema', th, tt(`themes.${th}`), filters.theme === th, OP.amber))}
				</div>
				<div className="tk-filter-row">
					<span className="tk-filter-label">{tt('catalog.filters.format')}</span>
					{chip('formato', null, tt('catalog.filters.all'), !filters.format)}
					{FORMATS.map((f) =>
						chip('formato', f, tt(`formats.${f}`), filters.format === f, FORMAT_COLORS[f]),
					)}
				</div>
				<div className="tk-filter-row">
					<span className="tk-filter-label">{tt('catalog.filters.year')}</span>
					{chip('ano', null, tt('catalog.filters.all'), !filters.year)}
					{years.map((y) => chip('ano', y, String(y), filters.year === y, OP.amber))}
				</div>

				<div className="tk-status">
					<span aria-live="polite">
						<span style={{ color: OP.amber }}>
							{results.length === 1
								? tt('catalog.resultsOne')
								: tt('catalog.results', { n: results.length })}
						</span>
						{filters.city && (
							<button
								type="button"
								className="tk-chip tk-chip-x"
								onClick={() => setFilter('cidade', null)}>
								{filters.city === 'online' ? tt('catalog.online') : filters.city} ×
							</button>
						)}
					</span>
					{active && (
						<button type="button" className="tk-link" onClick={clear}>
							{tt('catalog.filters.clear')}
						</button>
					)}
					<span className="tk-keys">{tt('catalog.keys')}</span>
				</div>
			</div>

			{/* LISTA + PAINEL */}
			<div className="tk-catalog">
				<div id="tk-results" ref={listRef} className="tk-list">
					{results.length === 0 && (
						<div className="tk-empty">
							<p style={{ margin: 0 }}>{tt('catalog.empty')}</p>
							<button type="button" className="tk-btn" onClick={clear} style={{ marginTop: 16 }}>
								{tt('catalog.filters.clear')}
							</button>
						</div>
					)}
					{groups.map((g) => (
						<div key={g.key} className="tk-group">
							<div className="tk-group-head">
								<span>{g.label}</span>
								<span className="tk-group-rule" />
								<span style={{ color: OP.codeDim }}>{g.items.length}</span>
							</div>
							{g.items.map((talk) => {
								const copy = resolveTalkCopy(t, talk.slug, {
									title: talk.title,
									description: talk.description,
								});
								const isFocus = focused?.slug === talk.slug;
								return (
									<div key={talk.slug} className="tk-row-wrap" data-focus={isFocus || undefined}>
										<Link
											href={withLocale(`/talks/${talk.slug}`, locale)}
											className="op-talk-card tk-row"
											onMouseEnter={() => setFocusSlug(talk.slug)}
											onFocus={() => setFocusSlug(talk.slug)}
											onKeyDown={(e) => onRowKey(e, talk)}
											onClick={() =>
												posthog.capture('talk_clicked', {
													talk_title: copy.title,
													talk_type: talk.format,
													talk_slug: talk.slug,
													source: 'catalog',
												})
											}>
											<TalkCover src={talk.thumb} alt="" label={talk.event} sizes="160px" className="tk-row-cover" />
											<span className="tk-row-main">
												<span className="tk-row-event">
													{talk.event}
													<span className="tk-row-city">
														{' · '}
														{formatTalkDate(talk.date, locale, 'long') || tt('catalog.noDate')}
														{' · '}
														{talk.city === 'online' ? tt('catalog.online') : talk.city}
													</span>
												</span>
												<span className="tk-row-title">{copy.title}</span>
												<span className="tk-row-themes">
													{talk.themes.map((th) => (
														<span key={th}>#{tt(`themes.${th}`)}</span>
													))}
												</span>
											</span>
											<span className="tk-row-format">
												<FormatBadge talk={talk} />
											</span>
										</Link>
										{talk.preview && (
											<button
												type="button"
												className="tk-row-peek"
												tabIndex={-1}
												aria-label={`${tt('catalog.quickPreview')}: ${copy.title}`}
												onClick={() => openPeek(talk)}>
												▶ <span>{tt('catalog.quickPreview')}</span>
											</button>
										)}
									</div>
								);
							})}
						</div>
					))}
				</div>
				<div className="tk-panel-col">
					<PreviewPanel talk={focused} onPeek={openPeek} />
				</div>
			</div>

			<PreviewModal
				open={!!peek}
				onClose={closePeek}
				title={peekCopy?.title || ''}
				tag={peek ? { label: tt(`formats.${peek.format}`).toUpperCase(), color: FORMAT_COLORS[peek.format] } : undefined}
				meta={peek ? [peek.event, formatTalkDate(peek.date, locale)].filter(Boolean).join(' · ') : undefined}
				preview={peek?.preview ?? null}
				thumbnail={peek?.thumb}
				href={peek ? peek.contentUrl || withLocale(`/talks/${peek.slug}`, locale) : '#'}
				onCtaClick={() =>
					peek &&
					posthog.capture('presentation_played', {
						title: peekCopy?.title,
						talk_slug: peek.slug,
						preview_type: peek.preview?.kind,
						source: 'catalog_modal',
					})
				}
				secondary={
					peek
						? {
								href: withLocale(`/talks/${peek.slug}`, locale),
								label: tt('modal.stage'),
								onClick: () =>
									posthog.capture('talk_clicked', {
										talk_title: peekCopy?.title,
										talk_type: peek.format,
										talk_slug: peek.slug,
										source: 'catalog_modal',
									}),
						  }
						: undefined
				}
			/>
		</section>
	);
}
