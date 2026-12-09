// Modelo do catálogo de talks. Tudo derivado de data/presentations.json:
// formato vem do tipo de preview, tema vem de palavras-chave no título,
// descrição e evento, cidade vem do `location`. Roda no build (getStaticProps)
// e no client (filtros), então fica puro e sem dependência de React.

import presentationsData from '~/data/presentations.json';
import type { PresentationItem } from '~/lib/presentations-static-props';
import { derivePreview, type NormalizedPreview, type RawPreview } from '~/lib/preview';

export type ThemeId = 'platform' | 'devex' | 'idp' | 'sre' | 'ia';
export type FormatId = 'video' | 'slides' | 'podcast' | 'deck';

export const THEMES: ThemeId[] = ['platform', 'devex', 'idp', 'sre', 'ia'];
export const FORMATS: FormatId[] = ['deck', 'slides', 'video', 'podcast'];

// Ordem importa só pra leitura; cada regra roda no texto inteiro da talk.
const THEME_RULES: Record<ThemeId, RegExp> = {
	platform: /platform|plataforma|devops|terraform|golden path|kubernetes|cluster/,
	devex: /navegav|devex|developer experience|\bide\b|autonomia|produtividade|flaky|releases?\b|desenvolvedores/,
	idp: /backstage|\bidps?\b|developer portal|portais internos|portal/,
	sre: /\bsre\b|incident|confiabilidade|observab|kubernetes|cluster|producao|flaky/,
	ia: /\bia\b|\bai\b|genai|\bmcps?\b|agent|agentic|agentico|\brag\b|kagent|cursor/,
};

export const FORMAT_COLORS: Record<FormatId, string> = {
	deck: '#dea627',
	slides: '#b07ad6',
	video: '#e05cbf',
	podcast: '#7fb886',
};

// Coordenadas pra posicionar as cidades no mapa isométrico.
export const CITY_GEO: Record<string, [lat: number, lon: number]> = {
	'São Paulo': [-23.55, -46.63],
	Campinas: [-22.91, -47.06],
	Curitiba: [-25.43, -49.27],
	Maringá: [-23.42, -51.94],
};

// Foto de palco que existe em public/photos/events pra talk. A capa é sempre o
// `thumbnail`; a foto entra como mídia extra (bento do destaque, página da talk).
const EVENT_PHOTOS: Record<string, string> = {
	'sre-day-2026': '/photos/events/sre-day-palco.jpg',
	'engenharia-navegavel': '/photos/events/codecon-summit-2026-palco.jpg',
	'backstage-tf': '/photos/events/devopsdays-sp-2024-palco-wide.jpg',
	'idp-portals': '/photos/events/devops-summit-palco-01.jpg',
};

export interface CatalogTalk {
	slug: string;
	event: string;
	title: string;
	description: string;
	date?: string;
	year?: number;
	/** Cidade sem UF ("Campinas"); `online` quando remoto ou sem local. */
	city: string;
	location?: string;
	format: FormatId;
	themes: ThemeId[];
	preview: NormalizedPreview | null;
	/** Capa: primeiro slide, thumb do vídeo ou capa do episódio. Sempre existe. */
	thumb: string;
	/** Foto do palco, quando tem. */
	photo?: string;
	contentUrl?: string;
	githubUrl?: string;
}

interface RawTalk {
	slug: string;
	event: string;
	title: string;
	description: string;
	date?: string;
	location?: string;
	url?: string;
	contentUrl?: string;
	githubUrl?: string;
	thumbnail?: string;
	preview?: RawPreview;
}

export function fold(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[̀-ͯ]/g, '')
		.toLowerCase();
}

function formatOf(preview: NormalizedPreview | null): FormatId {
	switch (preview?.kind) {
		case 'local-iframe':
			return 'deck';
		case 'youtube':
			return 'video';
		case 'spotify':
			return 'podcast';
		default:
			return 'slides';
	}
}

function themesOf(raw: RawTalk): ThemeId[] {
	const text = fold([raw.title, raw.description, raw.event, raw.slug].join(' '));
	return THEMES.filter((id) => THEME_RULES[id].test(text));
}

function cityOf(location?: string): string {
	if (!location || fold(location) === 'online') return 'online';
	return location.split(',')[0].trim();
}

// `yarn talks:check` exige o thumbnail; sem ele, o build quebra aqui também.
function thumbOf(raw: RawTalk): string {
	if (!raw.thumbnail) throw new Error(`Talk "${raw.slug}" sem thumbnail em presentations.json`);
	return raw.thumbnail;
}

// getStaticProps não aceita `undefined` nas props: só copia o que existe.
function toCatalogTalk(raw: RawTalk): CatalogTalk {
	const preview = derivePreview(raw);
	const talk: CatalogTalk = {
		slug: raw.slug,
		event: raw.event,
		title: raw.title,
		description: raw.description,
		city: cityOf(raw.location),
		format: formatOf(preview),
		themes: themesOf(raw),
		preview,
		thumb: thumbOf(raw),
	};
	if (raw.date) {
		talk.date = raw.date;
		talk.year = Number(raw.date.slice(0, 4));
	}
	if (raw.location) talk.location = raw.location;
	if (EVENT_PHOTOS[raw.slug]) talk.photo = EVENT_PHOTOS[raw.slug];
	const content = raw.contentUrl || raw.url;
	if (content) talk.contentUrl = content;
	if (raw.githubUrl) talk.githubUrl = raw.githubUrl;
	return talk;
}

/** Catálogo inteiro, do mais recente pro mais antigo; sem data vai pro fim. */
export function buildCatalog(): CatalogTalk[] {
	return (presentationsData as RawTalk[])
		.map(toCatalogTalk)
		.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function catalogYears(talks: CatalogTalk[]): number[] {
	return Array.from(new Set(talks.map((x) => x.year).filter((y): y is number => !!y))).sort(
		(a, b) => b - a,
	);
}

export function catalogCities(talks: CatalogTalk[]): { city: string; count: number }[] {
	const counts = new Map<string, number>();
	for (const x of talks) counts.set(x.city, (counts.get(x.city) || 0) + 1);
	return Array.from(counts, ([city, count]) => ({ city, count })).sort(
		(a, b) => b.count - a.count || a.city.localeCompare(b.city),
	);
}

/** Talks com mais temas em comum; empate vai pra mais próxima no tempo. */
export function relatedTalks(talk: CatalogTalk, all: CatalogTalk[], limit = 3): CatalogTalk[] {
	const time = (x: CatalogTalk) => (x.date ? Date.parse(x.date) : 0);
	return all
		.filter((x) => x.slug !== talk.slug)
		.map((x) => ({
			x,
			score: x.themes.filter((th) => talk.themes.includes(th)).length,
			gap: Math.abs(time(x) - time(talk)),
		}))
		.filter((r) => r.score > 0)
		.sort((a, b) => b.score - a.score || a.gap - b.gap)
		.slice(0, limit)
		.map((r) => r.x);
}

/** Converte pro formato que o PresentationPreview espera (player inline). */
export function toPresentationItem(talk: CatalogTalk): PresentationItem | null {
	const p = talk.preview;
	if (!p) return null;
	const base = {
		slug: talk.slug,
		title: talk.title,
		description: talk.description,
		icon: '',
		color: FORMAT_COLORS[talk.format],
		contentUrl: talk.contentUrl,
		githubUrl: talk.githubUrl,
		thumbnail: talk.thumb,
	};
	switch (p.kind) {
		case 'youtube': {
			const id = p.src.split('/').pop();
			return id ? { ...base, preview: { type: 'youtube', youtubeId: id } } : null;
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

export function formatTalkDate(
	date: string | undefined,
	locale: 'pt' | 'en',
	style: 'long' | 'short' = 'long',
): string {
	if (!date) return '';
	const d = new Date(`${date}T12:00:00Z`);
	if (Number.isNaN(d.getTime())) return date;
	return d.toLocaleDateString(locale === 'pt' ? 'pt-BR' : 'en-US', {
		day: style === 'long' ? 'numeric' : undefined,
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	});
}
