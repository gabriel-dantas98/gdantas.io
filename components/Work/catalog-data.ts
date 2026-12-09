import emojiRegex from 'emoji-regex';

import presentations from '~/data/presentations.json';

// Catálogo de componentes do /projects. Roda só no getStaticProps: lê a API do
// GitHub uma vez no build e devolve dados planos e serializáveis.
//
// Entra no catálogo quem tem o topic `site` ou é repo de talk (githubUrl no
// presentations.json). Archived fica de fora; fork só entra se tiver o topic.

export type ComponentType = 'tool' | 'talk' | 'study' | 'list';
export type Lifecycle = 'active' | 'stable' | 'legacy';

export interface CatalogEntry {
	name: string;
	url: string;
	description: string;
	icon: string | null;
	language: string | null;
	stars: number;
	forks: number;
	pushedAt: string; // YYYY-MM-DD
	topics: string[];
	type: ComponentType;
	lifecycle: Lifecycle;
	homepage: string | null;
	talk: { slug: string; event: string; thumbnail: string | null } | null;
}

interface GitHubRepo {
	name: string;
	full_name: string;
	html_url: string;
	description: string | null;
	language: string | null;
	stargazers_count: number;
	forks_count: number;
	pushed_at: string;
	topics?: string[];
	archived: boolean;
	homepage: string | null;
}

const OWNER = 'gabriel-dantas98';
const DAY = 24 * 60 * 60 * 1000;

type Talk = { slug: string; event?: string; title: string; githubUrl?: string; thumbnail?: string };

// Repo de talk que existe no GitHub mas não está linkado no presentations.json.
const EXTRA_TALK_REPOS: Record<string, string> = {
	'https://github.com/gabriel-dantas98/backstage-devopsdays-sp': 'backstage-tf',
};

// repo de talk → capa e slug da talk (a ficha mostra a capa).
const TALK_BY_REPO = new Map<string, Talk>([
	...(presentations as Talk[])
		.filter((p) => p.githubUrl)
		.map((p) => [p.githubUrl!.toLowerCase(), p] as [string, Talk]),
	...Object.entries(EXTRA_TALK_REPOS)
		.map(([url, slug]) => [url, (presentations as Talk[]).find((p) => p.slug === slug)] as [string, Talk | undefined])
		.filter((e): e is [string, Talk] => !!e[1]),
]);
const TALK_REPOS = new Set(Array.from(TALK_BY_REPO.keys()));

const STUDY_TOPICS = ['school-project', 'fiap', 'pos-tech'];

function classify(repo: GitHubRepo): ComponentType {
	const topics = repo.topics ?? [];
	const desc = (repo.description ?? '').toLowerCase();
	if (TALK_REPOS.has(repo.html_url.toLowerCase()) || /\btalk\b|apresenta/.test(desc)) return 'talk';
	if (repo.name.toLowerCase().startsWith('awesome')) return 'list';
	if (topics.some((x) => STUDY_TOPICS.includes(x)) || /desafio|disciplina|estudo/.test(desc)) return 'study';
	return 'tool';
}

function lifecycleOf(pushedAt: string, now: number): Lifecycle {
	const age = now - new Date(pushedAt).getTime();
	if (age <= 90 * DAY) return 'active';
	if (age <= 365 * DAY) return 'stable';
	return 'legacy';
}

// Algumas descrições começam com emoji ("🐳 A live 3D…"): vira ícone e sai do texto.
function splitIcon(description: string | null): { icon: string | null; text: string } {
	const raw = (description ?? '').trim();
	const [first, ...rest] = raw.split(' ');
	if (first && emojiRegex().test(first) && first.replace(emojiRegex(), '') === '') {
		return { icon: first, text: rest.join(' ').trim() };
	}
	return { icon: null, text: raw };
}

export async function fetchCatalog(): Promise<CatalogEntry[] | null> {
	try {
		const res = await fetch(`https://api.github.com/users/${OWNER}/repos?per_page=100&sort=pushed`, {
			headers: {
				accept: 'application/vnd.github+json',
				...(process.env.GITHUB_PAT && { authorization: `token ${process.env.GITHUB_PAT}` }),
			},
		});
		if (!res.ok) {
			// eslint-disable-next-line no-console
			console.error('[projects] GitHub API respondeu', res.status);
			return null;
		}
		const repos = (await res.json()) as GitHubRepo[];
		const now = Date.now();
		return repos
			.filter((r) => !r.archived)
			.filter((r) => (r.topics ?? []).includes('site') || TALK_REPOS.has(r.html_url.toLowerCase()))
			.map((r) => {
				const { icon, text } = splitIcon(r.description);
				return {
					name: r.name,
					url: r.html_url,
					description: text,
					icon,
					language: r.language,
					stars: r.stargazers_count,
					forks: r.forks_count,
					pushedAt: r.pushed_at.slice(0, 10),
					topics: (r.topics ?? []).filter((x) => x !== 'site'),
					type: classify(r),
					lifecycle: lifecycleOf(r.pushed_at, now),
					homepage: r.homepage || null,
					talk: (() => {
						const t = TALK_BY_REPO.get(r.html_url.toLowerCase());
						return t ? { slug: t.slug, event: t.event ?? '', thumbnail: t.thumbnail ?? null } : null;
					})(),
				};
			});
	} catch (err) {
		// eslint-disable-next-line no-console
		console.error('[projects] falha ao buscar repos:', err);
		return null;
	}
}
