import posthog from 'posthog-js';

import { detectLocaleFromPath, withLocale } from './i18n';

// WebMCP: expõe ferramentas do site pra agents que rodam no navegador
// (document.modelContext, com fallback pro navigator.modelContext dos Chrome
// mais antigos). Só leitura: listar talks, achar páginas e contatos. Os dados
// entram por import dinâmico, então quem não tem WebMCP não baixa nada.
// O navegador não valida a entrada pelo inputSchema, e um throw chega ao agent
// como "Tool execution failed." sem o motivo: por isso o erro volta em `isError`.
// Cada chamada vira o evento `webmcp_tool_called` (`tool`), sem argumentos.

type ToolResult = { isError?: true; content: { type: 'text'; text: string }[] };
type Tool = {
	name: string;
	description: string;
	inputSchema: Record<string, unknown>;
	annotations: { readOnlyHint: true };
	execute: (input: Record<string, unknown>) => Promise<ToolResult>;
};
type ModelContext = { registerTool: (tool: Tool, opts?: { signal?: AbortSignal }) => unknown };

const ORIGIN = 'https://gdantas.com.br';
const text = (value: unknown): ToolResult => ({
	content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
});

const invalid = (message: string): ToolResult => ({ isError: true, ...text(message) });

const PAGES = [
	{ path: '/', about: 'home: overview, talks, things built, career pipeline' },
	{ path: '/talks', about: 'every talk, podcast and slide deck' },
	{ path: '/presentations', about: 'presentation previews and source links' },
	{ path: '/projects', about: 'public repositories and experiments' },
	{ path: '/writing', about: 'technical posts' },
	{ path: '/timeline', about: 'career timeline' },
	{ path: '/cv', about: 'résumé (PDF at /cv.pdf)' },
	{ path: '/lab', about: 'SLO, latency percentile and cardinality toys' },
	{ path: '/sidequests', about: 'side projects' },
	{ path: '/links', about: 'public profiles and channels' },
	{ path: '/agents', about: 'resources for agents and the house rules' },
];

function tools(): Tool[] {
	return [
		{
			name: 'list_talks',
			description:
				"List Gabriel Dantas's public talks (title, event, date, city, page URL, slides/recording URL). Optional text filter and language.",
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: 'Filter by words in the title, event or description.' },
					locale: {
						type: 'string',
						enum: ['pt', 'en'],
						description: 'Language of titles and page links. Defaults to the current page language.',
					},
				},
				additionalProperties: false,
			},
			annotations: { readOnlyHint: true },
			async execute({ query = '', locale = detectLocaleFromPath(window.location.pathname) }) {
				if (typeof query !== 'string') return invalid('query must be a string.');
				if (locale !== 'pt' && locale !== 'en') return invalid('locale must be "pt" or "en".');
				const { default: talks } = await import('~/data/presentations.json');
				// O catálogo já é o texto em PT; o dicionário EN só baixa se pedirem.
				const copy: Record<string, { title: string; description: string }> =
					locale === 'en' ? (await import('~/locales/en.json')).default.talks.items : {};
				const q = query.toLowerCase().trim();
				const rows = (talks as any[])
					.map((t) => ({ ...t, ...copy[t.slug] }))
					.filter((t) => !q || `${t.title} ${t.event} ${t.description ?? ''}`.toLowerCase().includes(q))
					.map((t) => ({
						title: t.title,
						event: t.event,
						date: t.date,
						location: t.location,
						page: `${ORIGIN}${withLocale(`/talks/${t.slug}`, locale)}`,
						material: t.contentUrl?.startsWith('/') ? `${ORIGIN}${t.contentUrl}` : t.contentUrl ?? t.url ?? null,
					}));
				return text(rows);
			},
		},
		{
			name: 'list_site_pages',
			description: 'List the canonical pages of gdantas.com.br with what each one covers. English mirrors live under /en.',
			inputSchema: { type: 'object', properties: {} },
			annotations: { readOnlyHint: true },
			async execute() {
				return text(PAGES.map((p) => ({ url: `${ORIGIN}${p.path}`, en: `${ORIGIN}/en${p.path === '/' ? '' : p.path}`, about: p.about })));
			},
		},
		{
			name: 'get_contact_links',
			description: "Gabriel Dantas's public profiles (LinkedIn, GitHub, Medium).",
			inputSchema: { type: 'object', properties: {} },
			annotations: { readOnlyHint: true },
			async execute() {
				return text({
					linkedin: 'https://www.linkedin.com/in/gabrieldantasg/',
					github: 'https://github.com/gabriel-dantas98',
					medium: 'https://medium.com/@_gdantas',
				});
			},
		},
	];
}

/** Registra as ferramentas; devolve a função que desregistra. */
export function registerWebMcpTools(): () => void {
	const mc: ModelContext | undefined = (document as any).modelContext ?? (navigator as any).modelContext;
	if (!mc || typeof mc.registerTool !== 'function') return () => {};
	const ctrl = new AbortController();
	for (const tool of tools()) {
		const run = tool.execute;
		const wrapped: Tool = {
			...tool,
			execute: (input) => {
				posthog.capture('webmcp_tool_called', { tool: tool.name });
				return run(input ?? {});
			},
		};
		try {
			Promise.resolve(mc.registerTool(wrapped, { signal: ctrl.signal })).catch(() => {});
		} catch {
			// implementação experimental mudou de forma: segue sem a ferramenta
		}
	}
	return () => ctrl.abort();
}
