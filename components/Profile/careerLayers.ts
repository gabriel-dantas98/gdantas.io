import timelineJson from '~/data/timeline.json';
import type { TimelineEvent } from '~/types';

// A carreira como camadas de plataforma. Cada entrada do data/timeline.json vira
// uma laje; a mais antiga fica embaixo e a fase atual (que ainda não está no
// JSON) fecha o topo. Fonte única pra pilha resumida da home e pra /timeline.
// A copy de cargo e do que cada camada destravou mora em
// homeV2.trajectory.layers.<id>; o detalhe completo em profileV2.timeline.layers.<id>.

export type CareerLayer = {
	id: string;
	/** Título estável (PT, do JSON) usado nos eventos PostHog. */
	title: string;
	/** MM-DD-YYYY, como no JSON. */
	date: string;
	year: number;
	/** YYYY-MM, pro "git log". */
	ym: string;
	company: string;
	url: string;
	color: string;
	/** sha curto e estável, derivado do título. */
	sha: string;
};

// Data do JSON (MM-DD-YYYY) → id da copy + nome curto da empresa + cor da laje.
const LAYER_META: Record<string, { id: string; company?: string; color: string }> = {
	'07-01-2016': { id: 'fiap', company: 'FIAP', color: '#c9c4bb' },
	'08-01-2016': { id: 'glambox', color: '#f6c9a6' },
	'09-01-2017': { id: 'b4a', company: 'B4A', color: '#f3b6d9' },
	'09-01-2018': { id: 'mandic', color: '#bfe3c4' },
	'09-01-2019': { id: 'helix', company: 'Helix', color: '#9fd8cf' },
	'10-16-2019': { id: 'qaIntern', color: '#a9c4ea' },
	'12-01-2020': { id: 'qaSre', color: '#cdbcf0' },
};

export const CURRENT_LAYER_ID = 'qaPlatform';

// Fase atual: Platform Engineering / DevEx / agentes de IA.
const CURRENT = {
	id: CURRENT_LAYER_ID,
	title: 'Senior Platform Engineer - QuintoAndar',
	date: '01-01-2026',
	company: 'QuintoAndar',
	url: 'https://quintoandar.com.br/',
	color: '#f5c96b',
};

// Hash curto determinístico: cada camada ganha um sha de "git log" estável.
export function shaFromTitle(title: string) {
	let h = 0;
	for (let i = 0; i < title.length; i += 1) h = (h * 33 + title.charCodeAt(i)) >>> 0;
	return h.toString(16).padStart(7, '0').slice(0, 7);
}

function sortKey(date: string) {
	const [m, d, y] = date.split('-');
	return `${y}-${m}-${d}`;
}

function toLayer(e: { date: string; title: string; company: string; url: string; color: string; id: string }): CareerLayer {
	const [m, , y] = e.date.split('-');
	return { ...e, year: Number(y), ym: `${y}-${m}`, sha: shaFromTitle(e.title) };
}

/** Mais antiga primeiro (base da pilha) → atual por último (topo). */
export function buildCareerLayers(events: Pick<TimelineEvent, 'date' | 'title' | 'link'>[]): CareerLayer[] {
	return [
		...events
			.map((e) => ({ ...e, date: String(e.date) }))
			.filter((e) => LAYER_META[e.date])
			.sort((a, b) => sortKey(a.date).localeCompare(sortKey(b.date)))
			.map((e) => {
				const meta = LAYER_META[e.date];
				return toLayer({
					id: meta.id,
					title: e.title,
					date: e.date,
					company: meta.company || e.link?.text || '',
					url: e.link?.url || '',
					color: meta.color,
				});
			}),
		// Fase atual não tem mês no JSON: mostra só o ano, sem inventar data.
		{ ...toLayer(CURRENT), ym: '2026' },
	];
}

export const CAREER_LAYERS: CareerLayer[] = buildCareerLayers(timelineJson as TimelineEvent[]);

// Pipeline de CI/CD: em que stage cada fase cai. Usado pela home e pela /timeline.
export const STAGE_OF: Record<string, string> = {
	fiap: 'checkout',
	glambox: 'build',
	b4a: 'build',
	mandic: 'test',
	helix: 'package',
	qaIntern: 'staging',
	qaSre: 'production',
	qaPlatform: 'operate',
};
export const STAGES = ['checkout', 'build', 'test', 'package', 'staging', 'production', 'operate'];

function toDate(mmddyyyy: string) {
	const [m, d, y] = mmddyyyy.split('-').map(Number);
	return new Date(y, m - 1, d);
}

/** Duração até a próxima fase, no formato do runner: "1y 2m". null = ainda rodando. */
export function took(layer: CareerLayer, next?: CareerLayer) {
	if (!next) return null;
	const months = Math.max(
		1,
		Math.round((toDate(next.date).getTime() - toDate(layer.date).getTime()) / (1000 * 60 * 60 * 24 * 30.44)),
	);
	const y = Math.floor(months / 12);
	const m = months % 12;
	return [y ? `${y}y` : '', m ? `${m}m` : ''].filter(Boolean).join(' ');
}

/** Id do job no estilo do Actions: "build/glambox". */
export function jobId(layer: CareerLayer) {
	return `${STAGE_OF[layer.id]}/${layer.company.toLowerCase().replace(/\s+/g, '-')}`;
}
