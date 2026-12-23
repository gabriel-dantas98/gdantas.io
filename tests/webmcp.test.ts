import assert from 'node:assert/strict';
import test from 'node:test';

import posthog from 'posthog-js';

import talks from '../data/presentations.json';
import { registerWebMcpTools } from '../lib/webmcp';
import en from '../locales/en.json';

const define = (name: string, value: unknown) =>
	Object.defineProperty(globalThis, name, { configurable: true, value });

// Registra as ferramentas num document falso e devolve o global ao fim.
async function withTools(
	run: (site: {
		tools: any[];
		signals: AbortSignal[];
		captures: unknown[][];
		unregister: () => void;
		go: (pathname: string) => void;
		call: (name: string, input?: unknown) => Promise<any>;
		rows: (input?: unknown) => Promise<any[]>;
	}) => Promise<void>,
) {
	const originals = ['document', 'window'].map(
		(name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
	);
	const originalCapture = posthog.capture;
	const tools: any[] = [];
	const signals: AbortSignal[] = [];
	const captures: unknown[][] = [];
	const go = (pathname: string) => define('window', { location: { pathname } });
	const call = (name: string, input?: unknown) =>
		tools.find((tool) => tool.name === name).execute(input);

	go('/');
	define('document', {
		modelContext: {
			async registerTool(tool: any, { signal }: { signal: AbortSignal }) {
				tools.push(tool);
				signals.push(signal);
			},
		},
	});
	posthog.capture = ((...args: unknown[]) => void captures.push(args)) as any;
	try {
		const unregister = registerWebMcpTools();
		const rows = async (input?: unknown) =>
			JSON.parse((await call('list_talks', input)).content[0].text);
		await run({ tools, signals, captures, unregister, go, call, rows });
	} finally {
		posthog.capture = originalCapture;
		for (const [name, descriptor] of originals) {
			if (descriptor) Object.defineProperty(globalThis, name, descriptor);
			else Reflect.deleteProperty(globalThis, name);
		}
	}
}

test('registra as três ferramentas como somente leitura e desregistra todas', () =>
	withTools(async ({ tools, signals, unregister }) => {
		assert.deepEqual(
			tools.map((tool) => tool.name),
			['list_talks', 'list_site_pages', 'get_contact_links'],
		);
		for (const tool of tools) assert.deepEqual(tool.annotations, { readOnlyHint: true });
		unregister();
		assert.ok(signals.every((signal) => signal.aborted));
	}));

test('list_talks segue o idioma da página no momento da chamada', () =>
	withTools(async ({ go, rows }) => {
		const pt = await rows();
		assert.equal(pt.length, talks.length);
		assert.equal(pt[1].title, talks[1].title);
		assert.equal(pt[1].page, `https://gdantas.com.br/talks/${talks[1].slug}`);

		go('/en/talks');
		const english = await rows({});
		assert.equal(english.length, talks.length);
		assert.equal(english[1].title, (en.talks.items as any)[talks[1].slug].title);
		assert.equal(english[1].page, `https://gdantas.com.br/en/talks/${talks[1].slug}`);
	}));

test('locale pedido vence o da página e o filtro busca no texto desse idioma', () =>
	withTools(async ({ go, rows }) => {
		const query = 'making your engineering navigable';
		assert.deepEqual(
			(await rows({ locale: 'en', query })).map((talk) => talk.page),
			['https://gdantas.com.br/en/talks/engenharia-navegavel'],
		);
		go('/en');
		assert.deepEqual(await rows({ locale: 'pt', query }), []);
	}));

test('entrada inválida volta com isError e o motivo', () =>
	withTools(async ({ call }) => {
		assert.deepEqual(await call('list_talks', { locale: 'fr' }), {
			isError: true,
			content: [{ type: 'text', text: 'locale must be "pt" or "en".' }],
		});
		assert.deepEqual(await call('list_talks', { query: 42 }), {
			isError: true,
			content: [{ type: 'text', text: 'query must be a string.' }],
		});
	}));

test('cada chamada captura webmcp_tool_called só com o nome da ferramenta', () =>
	withTools(async ({ call, captures }) => {
		await call('list_talks', { query: 'segredo' });
		await call('get_contact_links');
		assert.deepEqual(captures, [
			['webmcp_tool_called', { tool: 'list_talks' }],
			['webmcp_tool_called', { tool: 'get_contact_links' }],
		]);
	}));
