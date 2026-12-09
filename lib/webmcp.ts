import posthog from 'posthog-js';

// WebMCP: expõe ferramentas do site pra agents que rodam no navegador
// (document.modelContext, com fallback pro navigator.modelContext dos Chrome
// mais antigos). Só leitura: listar talks, achar páginas e contatos. Os dados
// entram por import dinâmico, então quem não tem WebMCP não baixa nada.
// Cada chamada vira o evento `webmcp_tool_called` (`tool`), sem argumentos.

type ToolResult = { content: { type: 'text'; text: string }[] };
type Tool = {
	name: string;
	description: string;
	inputSchema: Record<string, unknown>;
	execute: (input: Record<string, unknown>) => Promise<ToolResult>;
};
type ModelContext = { registerTool: (tool: Tool, opts?: { signal?: AbortSignal }) => unknown };

const ORIGIN = 'https://gdantas.com.br';
const text = (value: unknown): ToolResult => ({
	content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
});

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
				"List Gabriel Dantas's public talks (title, event, date, city, page URL, slides/recording URL). Optional text filter.",
			inputSchema: {
				type: 'object',
				properties: {
					query: { type: 'string', description: 'Filter by words in the title, event or description.' },
				},
			},
			async execute(input) {
				const { default: talks } = await import('~/data/presentations.json');
				const q = String(input?.query ?? '').toLowerCase().trim();
				const rows = (talks as any[])
					.filter((t) => !q || `${t.title} ${t.event} ${t.description ?? ''}`.toLowerCase().includes(q))
					.map((t) => ({
						title: t.title,
						event: t.event,
						date: t.date,
						location: t.location,
						page: `${ORIGIN}/talks/${t.slug}`,
						material: t.contentUrl?.startsWith('/') ? `${ORIGIN}${t.contentUrl}` : t.contentUrl ?? t.url ?? null,
					}));
				return text(rows);
			},
		},
		{
			name: 'list_site_pages',
			description: 'List the canonical pages of gdantas.com.br with what each one covers. English mirrors live under /en.',
			inputSchema: { type: 'object', properties: {} },
			async execute() {
				return text(PAGES.map((p) => ({ url: `${ORIGIN}${p.path}`, en: `${ORIGIN}/en${p.path === '/' ? '' : p.path}`, about: p.about })));
			},
		},
		{
			name: 'get_contact_links',
			description: "Gabriel Dantas's public profiles (LinkedIn, GitHub, Medium).",
			inputSchema: { type: 'object', properties: {} },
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
