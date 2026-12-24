import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import presentations from '../data/presentations.json';

const OUT_DIR = path.resolve(__dirname, '..', 'out');

/** Routes that must have `out/<route>/index.html` after `yarn export:page-index`. */
const GITHUB_PAGES_INDEX_ROUTES = [
	'about',
	'timeline',
	'projects',
	'talks',
	'go',
	'cv',
	'en',
	'en/projects',
	'en/go',
	'en/talks',
	'talks/sre-day-2026',
];

const TALK_COUNT = presentations.length;

// Bloqueia PostHog em todos os testes — site dispara captura e em CI isso
// gera ruído + latência. Não afeta funcionalidade visível.
test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => window.localStorage.setItem('lang', 'pt'));
	await page.route('https://shouldideploy.today/api?*', (route) => route.abort());
	await page.route('**/posthog.com/**', (route) => route.abort());
	await page.route('**/i.posthog.com/**', (route) => route.abort());
	await page.route('**/us.i.posthog.com/**', (route) => route.abort());
});

interface RouteCase {
	path: string;
	expect: RegExp;
}

const PT_ROUTES: RouteCase[] = [
	{ path: '/', expect: /platform engineer/i },
	{ path: '/about', expect: /(cat ~\/\.about|quem é o operador)/i },
	{ path: '/timeline', expect: /timeline|career|trajetória/i },
	{ path: '/talks', expect: /ls ~\/talks/i },
	{ path: '/presentations', expect: /presentations|talks/i },
	{ path: '/presentation', expect: /introduce-gabriel/i },
	{ path: '/projects', expect: /projects/i },
	{ path: '/sidequests', expect: /sidequests/i },
	{ path: '/writing', expect: /writing/i },
	{ path: '/links', expect: /ingress/i },
	{ path: '/status', expect: /status/i },
];

const EN_ROUTES: RouteCase[] = PT_ROUTES.map((r) => ({
	path: r.path === '/' ? '/en' : `/en${r.path}`,
	expect: r.expect,
}));

test.describe('smoke · PT routes', () => {
	for (const r of PT_ROUTES) {
		test(`GET ${r.path} renderiza`, async ({ page }) => {
			const res = await page.goto(r.path, { waitUntil: 'domcontentloaded' });
			expect(res?.ok(), `${r.path} retornou status ${res?.status()}`).toBeTruthy();
			await expect(page.locator('body')).toContainText(r.expect);
		});
	}
});

test.describe('smoke · GitHub Pages export artifact', () => {
	for (const route of GITHUB_PAGES_INDEX_ROUTES) {
		test(`out/${route}/index.html exists`, () => {
			const indexPath = path.join(OUT_DIR, route, 'index.html');
			expect(fs.existsSync(indexPath), `missing ${indexPath} — run yarn export:page-index`).toBe(
				true,
			);
		});
	}
});

test.describe('smoke · GitHub Pages trailing slash (strict static host)', () => {
	let server: http.Server;
	let strictBase = '';

	const cases: RouteCase[] = [
		{ path: '/projects/', expect: /projects/i },
		{ path: '/about/', expect: /(cat ~\/\.about|quem é o operador)/i },
		{ path: '/timeline/', expect: /timeline|career|trajetória/i },
		{ path: '/talks/', expect: /ls ~\/talks/i },
		{ path: '/go/', expect: /go/i },
		{ path: '/cv/', expect: /cv/i },
		{ path: '/en/', expect: /platform engineer/i },
		{ path: '/en/projects/', expect: /projects/i },
		{ path: '/en/talks/', expect: /ls ~\/talks/i },
		{
			path: '/talks/sre-day-2026/',
			expect: /SRE Day|platform reliability/i,
		},
	];

	test.beforeAll(async () => {
		server = http.createServer((req, res) => {
			const url = new URL(req.url ?? '/', strictBase);
			const pathname = url.pathname;
			if (!pathname.endsWith('/')) {
				res.writeHead(404, { 'Content-Type': 'text/plain' });
				res.end('strict host: trailing slash required');
				return;
			}
			const indexPath = path.join(OUT_DIR, pathname.slice(1), 'index.html');
			if (!fs.existsSync(indexPath)) {
				res.writeHead(404, { 'Content-Type': 'text/plain' });
				res.end('strict host: missing index.html');
				return;
			}
			res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
			res.end(fs.readFileSync(indexPath));
		});
		await new Promise<void>((resolve) => {
			server.listen(0, '127.0.0.1', () => {
				const addr = server.address();
				const port = typeof addr === 'object' && addr ? addr.port : 0;
				strictBase = `http://127.0.0.1:${port}`;
				resolve();
			});
		});
	});

	test.afterAll(async () => {
		await new Promise<void>((resolve, reject) => {
			server.close((err) => (err ? reject(err) : resolve()));
		});
	});

	for (const r of cases) {
		test(`GET ${r.path} via index.html only`, async ({ page }) => {
			const res = await page.goto(`${strictBase}${r.path}`, { waitUntil: 'domcontentloaded' });
			expect(res?.status(), `${r.path} strict host status`).toBe(200);
			await expect(page.locator('h1')).toHaveCount(1);
			await expect(page.locator('body')).toContainText(r.expect);
		});
	}
});

test.describe('smoke · EN routes', () => {
	for (const r of EN_ROUTES) {
		test(`GET ${r.path} renderiza`, async ({ page }) => {
			const res = await page.goto(r.path, { waitUntil: 'domcontentloaded' });
			expect(res?.ok(), `${r.path} retornou status ${res?.status()}`).toBeTruthy();
		});
	}
});

test('palestras por cidade filtram por ano e levam ao catálogo', async ({ page }) => {
	await page.goto('/en/talks#circuito');
	const section = page.locator('#circuito');
	const button = (name: RegExp) => section.getByRole('button', { name });
	await button(/play timeline/).click();
	await expect(button(/pause/)).toBeVisible();
	await button(/all talks/).click();
	await button(/São Paulo/).click();
	await expect(section.getByRole('heading', { name: /São Paulo/ })).toBeVisible();
	await button(/up to 2024/).click();
	await expect(section.locator('a[href="/en/talks/backstage-tf"]')).toBeVisible();
	await expect(section.locator('a[href="/en/talks/idp-portals"]')).toHaveCount(0);
	await button(/view in catalog/).click();
	await expect.poll(() => new URL(page.url()).searchParams.get('cidade')).toBe('São Paulo');
});

test('KubeAquarium anima, pausa, retoma e só abre a demo sob demanda', async ({ page }) => {
	const demo = 'https://gabriel-dantas98.github.io/kubeaquarium/demo/';
	await page.route(demo, (route) => route.fulfill({ contentType: 'text/html', body: '<main>Demo</main>' }));
	await page.goto('/#aquario');
	const section = page.locator('#aquario');
	const video = section.locator('video');
	await video.scrollIntoViewIfNeeded();
	await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
	await section.getByRole('button', { name: 'Pausar prévia' }).click();
	await expect(video).toHaveJSProperty('paused', true);
	await section.getByRole('button', { name: 'Reproduzir prévia' }).click();
	await expect(video).toHaveJSProperty('paused', false);
	await expect(section.locator('iframe')).toHaveCount(0);
	await expect(section.getByRole('link', { name: /Abrir em outra aba/ })).toHaveAttribute('href', demo);
	await section.getByRole('button', { name: /Explorar a demo/ }).click();
	await expect(section.locator('iframe')).toHaveAttribute('src', demo);
	await expect(section.locator('iframe')).toBeInViewport();
	await section.getByRole('button', { name: 'Fechar demo' }).click();
	await expect(video).toBeVisible();
});

test('KubeAquarium respeita movimento reduzido e aceita reprodução manual', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/#aquario');
	const video = page.locator('#aquario video');
	await video.scrollIntoViewIfNeeded();
	await expect(video).toHaveJSProperty('paused', true);
	await page.getByRole('button', { name: 'Reproduzir prévia' }).click();
	await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.2);
});

test.describe('golden flows · home', () => {
	test('manifesto mantém as aspas tipográficas após trocar o idioma', async ({ page }) => {
		await page.goto('/#manifesto');
		const lines = page.locator('#manifesto blockquote p');
		const checkQuotes = async () => {
			await expect(lines.first()).toHaveCSS('content', '"“"', { pseudo: 'before' });
			await expect(lines.last()).toHaveCSS('content', '"”"', { pseudo: 'after' });
		};
		await checkQuotes();
		const menu = page.getByRole('button', { name: 'Abrir menu' });
		if (await menu.isVisible()) await menu.click();
		await page.getByRole('button', { name: 'Switch to English' }).click();
		await expect(page).toHaveURL(/\/en#manifesto$/);
		await expect(page.locator('#manifesto blockquote')).toHaveAttribute('lang', 'en');
		await checkQuotes();
	});

	test('LangSwitcher na home troca de PT pra EN', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: /Pular abertura/ }).click();
		await expect(page.getByTestId('boot-splash')).toBeHidden();
		// Após o click, o botão vira disabled (estado ativo da nova lingua) e
		// o auto-retry do Playwright falha. Promise.all garante que a espera
		// pela navegação corre em paralelo com o click.
		// force:true ignora stability/disabled após click — o lib troca o
		// button pra disabled imediatamente quando muda de locale.
		await Promise.all([
			page.waitForURL(/\/en\/?$/),
			page
				.locator('button[aria-label="Switch to English"]:visible')
				.click({ force: true, noWaitAfter: true }),
		]);
	});

	test('contato troca a mensagem por assunto, copia e abre o LinkedIn', async ({ page, context }) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		await context.route('https://www.linkedin.com/**', (route) =>
			route.fulfill({ contentType: 'text/html', body: 'LinkedIn' }),
		);
		await page.goto('/#contato');
		const section = page.locator('#contato');
		const message = section.getByRole('textbox');
		await section.getByRole('radio', { name: /levar uma talk/ }).check();
		await expect(message).toHaveValue(/talk sua/);
		await message.fill('Oi, Gabriel! Bora falar de Backstage.');
		const popup = page.waitForEvent('popup');
		await section.getByRole('link', { name: /Copiar e abrir o LinkedIn/ }).click();
		await (await popup).waitForURL('https://www.linkedin.com/in/gabrieldantasg/');
		await expect(section.getByRole('status')).toHaveText(/Mensagem copiada/);
		await page.bringToFront();
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
			'Oi, Gabriel! Bora falar de Backstage.',
		);
	});

	test('card mais recente leva para a página individual da talk', async ({ page }) => {
		await page.goto('/');
		await page.getByRole('button', { name: /Pular abertura/ }).click();
		// `.click()` aguarda o elemento ficar estável após hydration — evita
		// "Element is not attached to the DOM" quando o card re-monta.
		await page.locator('main a[href="/talks/sre-day-2026"]').first().click();
		await expect(page).toHaveURL(/\/talks\/sre-day-2026$/);
	});

	test('homepage serve uma imagem social fallback válida', async ({ page }) => {
		await page.goto('/');
		const socialImage = '/og/default.png';
		await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
			'content',
			`https://gdantas.com.br${socialImage}`,
		);
		const response = await page.request.get(socialImage);
		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain('image/png');
	});

	test('home EN mantém cards e listagem no mirror /en', async ({ page }) => {
		await page.goto('/en');
		await expect(page.locator('main a[href^="/en/talks/"]').first()).toBeAttached();
		// Páginas de talk na home EN ficam no mirror; assets estáticos (o deck) não têm idioma.
		const ptPages = await page
			.locator('main a[href^="/talks/"]')
			.evaluateAll((links) => links.map((link) => link.getAttribute('href') || ''));
		expect(ptPages.filter((href) => /^\/talks\/[^/]+$/.test(href))).toEqual([]);
	});
});

test.describe('golden flows · navegação', () => {
	test('/talks expõe a página individual de toda talk publicada', async ({ page }) => {
		await page.goto('/talks');
		const talksIndex = await page
			.locator('main a[href^="/talks/"]')
			.evaluateAll((links) => links.map((link) => link.getAttribute('href') || ''));
		const pages = Array.from(new Set(talksIndex.filter((href) => /^\/talks\/[^/]+$/.test(href)))).sort();

		expect(pages).toEqual(presentations.map((talk) => `/talks/${talk.slug}`).sort());
		expect(pages).toHaveLength(TALK_COUNT);
	});

	test('Header em /about tem link de volta pra home', async ({ page }) => {
		await page.addInitScript(() => window.localStorage.setItem('lang', 'pt'));
		await page.goto('/about');
		const homeLink = page.locator('header a[href="/"]').first();
		await expect(homeLink).toBeVisible();
	});

	test('drawer mobile inclui home', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'mobile only');
		await page.goto('/about');
		await page.getByLabel(/abrir menu|open menu/i).click();
		await expect(page.getByRole('dialog').getByRole('link', { name: /home/i })).toBeVisible();
	});
});

test.describe('golden flows · páginas individuais de talks', () => {
	for (const prefix of ['', '/en']) {
		test(`trechos do YouTube em ${prefix || '/'} apontam para o instante escolhido`, async ({ page }) => {
			for (const talk of presentations) {
				if (!talk.momentSeconds) continue;
				await page.goto(`${prefix}/talks/${talk.slug}`);
				const links = page.locator('.tk-moments a');
				await expect(links).toHaveCount(talk.momentSeconds.length);
				for (let i = 0; i < talk.momentSeconds.length; i++) {
					const seconds = talk.momentSeconds[i];
					await expect(links.nth(i)).toHaveAttribute('href', `${talk.contentUrl}&t=${seconds}s`);
					await expect(links.nth(i)).not.toContainText('talks.items.');
				}
			}
		});
	}

	const TALK_SLUG = 'idp-hub-mcps';

	test('página individual PT expõe conteúdo e SEO próprios', async ({ page }) => {
		await page.goto(`/talks/${TALK_SLUG}`);
		await expect(
			page.getByRole('heading', { name: /Transformando seu Developer Portal/i }),
		).toBeVisible();
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			`https://gdantas.com.br/talks/${TALK_SLUG}`,
		);
		await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
			'content',
			'article',
		);
		const socialImage = `/og/talks/${TALK_SLUG}.png`;
		await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
			'content',
			`https://gdantas.com.br${socialImage}`,
		);
		const imageResponse = await page.request.get(socialImage);
		expect(imageResponse.status()).toBe(200);
		expect(imageResponse.headers()['content-type']).toContain('image/png');
		expect(await page.locator('script[type="application/ld+json"]').textContent()).toContain(
			'PresentationDigitalDocument',
		);
	});

	test('página individual EN tem canonical e alternates próprios', async ({ page }) => {
		const response = await page.goto(`/en/talks/${TALK_SLUG}`);
		expect(response?.ok()).toBeTruthy();
		await expect(
			page.getByRole('heading', { name: /Turning your Developer Portal/i }),
		).toBeVisible();
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
			'href',
			`https://gdantas.com.br/en/talks/${TALK_SLUG}`,
		);
		await expect(page.locator('link[hreflang="pt-BR"]')).toHaveAttribute(
			'href',
			`https://gdantas.com.br/talks/${TALK_SLUG}`,
		);
		const socialImage = `/og/talks/${TALK_SLUG}-en.png`;
		await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
			'content',
			`https://gdantas.com.br${socialImage}`,
		);
		expect((await page.request.get(socialImage)).status()).toBe(200);
	});

	test('card da listagem navega para a página individual', async ({ page }) => {
		await page.goto('/talks');
		await waitForHydration(page);
		await page.locator(`a.op-talk-card[href="/talks/${TALK_SLUG}"]`).click({ force: true });
		await expect(page).toHaveURL(new RegExp(`/talks/${TALK_SLUG}$`));
	});
});

test.describe('golden flows · /go shortener', () => {
	test('/go indexa atalhos com listagem', async ({ page }) => {
		const res = await page.goto('/go');
		expect(res?.ok()).toBeTruthy();
	});
});

interface SemanticRouteCase {
	path: string;
	lang: 'pt' | 'en';
	title: string;
	description: string;
	canonical: string;
	alternates: Record<'pt-BR' | 'en' | 'x-default', string>;
}

const SITE_URL = 'https://gdantas.com.br';

const SEMANTIC_ROUTES: SemanticRouteCase[] = [
	{
		path: '/',
		lang: 'pt',
		title: 'gdantas — platform engineer · devex',
		description:
			'Gabriel Dantas — platform engineering e developer experience. Internal Developer Portals, Backstage, Kubernetes, AI ops, observabilidade e RAG sobre infra.',
		canonical: SITE_URL,
		alternates: { 'pt-BR': SITE_URL, en: `${SITE_URL}/en`, 'x-default': SITE_URL },
	},
	{
		path: '/en',
		lang: 'en',
		title: 'gdantas — platform engineer · devex',
		description:
			'Gabriel Dantas — platform engineering and developer experience. Internal Developer Portals, Backstage, Kubernetes, AI ops, observability and RAG over infrastructure.',
		canonical: `${SITE_URL}/en`,
		alternates: { 'pt-BR': SITE_URL, en: `${SITE_URL}/en`, 'x-default': SITE_URL },
	},
	...[
		{
			path: '/about',
			title: 'gdantas ─ cat ~/.about',
			ptDescription: 'Quem é o operador por trás do terminal: Gabriel Dantas, SRE e platform engineer. Backstage, Kubernetes, AI ops e comunidade.',
			enDescription: "Who's behind the terminal: Gabriel Dantas, SRE and platform engineer. Backstage, Kubernetes, AI ops and community.",
		},
		{
			path: '/timeline',
			title: 'gdantas ─ gh run view career',
			ptDescription: 'A carreira como pipeline de CI/CD: empresas, papéis e o que cada fase destravou.',
			enDescription: 'A career as a CI/CD pipeline: companies, roles and what each phase unblocked.',
		},
		{
			path: '/talks',
			title: 'Talks · Gabriel Dantas',
			ptDescription:
				'Slides, vídeos e podcasts sobre Backstage, IDP, Platform Engineering, SRE e agentes de IA no Kubernetes. Dá pra assistir ou passar os slides aqui mesmo.',
			enDescription:
				"Slides, videos and podcasts on Backstage, IDPs, Platform Engineering, SRE and AI agents on Kubernetes. Watch them or flip through the slides right here.",
		},
		{
			path: '/presentations',
			title: 'gdantas ─ presentations',
			ptDescription: 'Apresentações com preview embutido: slides, vídeos e podcasts sobre plataforma, Backstage, SRE e AI ops, direto no navegador.',
			enDescription: 'Presentations with embedded previews: slides, videos and podcasts on platform engineering, Backstage, SRE and AI ops, right in the browser.',
		},
		{
			path: '/presentation',
			ptTitle: '$ ./introduce-gabriel — apresentação',
			enTitle: '$ ./introduce-gabriel — presentation',
			ptDescription:
				'Uma apresentação animada de quem é Gabriel Dantas, em sequência de cenas estilo pipeline.',
			enDescription:
				'An animated presentation of who Gabriel Dantas is, as a sequence of pipeline-style scenes.',
		},
		{
			path: '/projects',
			title: 'gdantas ─ kubectl get projects',
			ptDescription: 'Repositórios e experimentos públicos — plataforma, AI ops, side-projects.',
			enDescription:
				'Public repositories and experiments — platform engineering, AI ops and side projects.',
		},
		{
			path: '/sidequests',
			title: 'gdantas ─ ls ~/.sidequests',
			ptDescription:
				'Projetos paralelos e hobbies do Gabriel — impressão 3D (3Dantas), trabalho voluntário (Novarum) e loja de camisetas tech (DeployOu).',
			enDescription:
				"Gabriel's side projects and hobbies — 3D printing (3Dantas), volunteer work (Novarum) and a tech t-shirt shop (DeployOu).",
		},
		{
			path: '/writing',
			title: 'gdantas ─ tail -f ~/.writing',
			ptDescription:
				'Notas e posts publicados no medium/@_gdantas. AI ops, plataforma, observabilidade.',
			enDescription:
				'Notes and posts published at medium/@_gdantas. AI ops, platform engineering and observability.',
		},
		{
			path: '/links',
			title: 'gdantas ─ ls ~/.links',
			ptDescription: 'Linktree: talks, GitHub, LinkedIn, Medium, projetos do Gabriel Dantas.',
			enDescription: 'Linktree: talks, GitHub, LinkedIn, Medium and Gabriel Dantas projects.',
		},
		{
			path: '/status',
			title: 'gdantas ─ systemctl status',
			ptDescription: 'Status do operador em tempo real, puxado da presença no Discord via Lanyard: o que está rodando agora.',
			enDescription: "Live operator status, pulled from Discord presence via Lanyard: what's running right now.",
		},
	].flatMap((route) => {
		const ptCanonical = `${SITE_URL}${route.path}`;
		const enCanonical = `${SITE_URL}/en${route.path}`;
		const alternates = {
			'pt-BR': ptCanonical,
			en: enCanonical,
			'x-default': ptCanonical,
		};
		return [
			{
				path: route.path,
				lang: 'pt' as const,
				title: route.ptTitle || route.title || '',
				description: route.ptDescription,
				canonical: ptCanonical,
				alternates,
			},
			{
				path: `/en${route.path}`,
				lang: 'en' as const,
				title: route.enTitle || route.title || '',
				description: route.enDescription,
				canonical: enCanonical,
				alternates,
			},
		];
	}),
];

test.describe('semantic contract · indexable routes', () => {
	for (const route of SEMANTIC_ROUTES) {
		test(`${route.path} exposes one localized semantic identity`, async ({ page }) => {
			await page.addInitScript((lang) => window.localStorage.setItem('lang', lang), route.lang);
			const requestPath = `${route.path}?utm_source=semantic-contract#metadata`;
			await page.goto(requestPath, { waitUntil: 'domcontentloaded' });

			await expect(page.locator('html')).toHaveAttribute('lang', route.lang);
			await expect(page.locator('h1')).toHaveCount(1);
			await expect(page.locator('h1')).toBeVisible();
			await expect(page).toHaveTitle(route.title);
			await expect(page.locator('meta[name="description"]')).toHaveAttribute(
				'content',
				route.description,
			);
			await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
				'href',
				route.canonical,
			);

			for (const [hrefLang, href] of Object.entries(route.alternates)) {
				await expect(page.locator(`link[rel="alternate"][hreflang="${hrefLang}"]`))
					.toHaveCount(1);
				await expect(page.locator(`link[rel="alternate"][hreflang="${hrefLang}"]`))
					.toHaveAttribute('href', href);
			}
		});
	}
});

type CollectionFidelity =
	| { kind: 'article-destinations' }
	| { kind: 'link-destinations'; selector: string; attribute?: string };

const STRUCTURED_DATA_ROUTES: Array<{
	path: string;
	types: string[];
	fidelity?: CollectionFidelity;
}> = [
	{ path: '/', types: ['Person', 'WebSite'] },
	{ path: '/en', types: ['Person', 'WebSite'] },
	{ path: '/about', types: ['ProfilePage'] },
	{ path: '/en/about', types: ['ProfilePage'] },
	{
		path: '/talks',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.op-talk-card' },
	},
	{
		path: '/en/talks',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.op-talk-card' },
	},
	{
		path: '/presentations',
		types: ['CollectionPage'],
		fidelity: { kind: 'article-destinations' },
	},
	{
		path: '/en/presentations',
		types: ['CollectionPage'],
		fidelity: { kind: 'article-destinations' },
	},
	{
		path: '/projects',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.pj-item', attribute: 'data-url' },
	},
	{
		path: '/en/projects',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.pj-item', attribute: 'data-url' },
	},
	{
		path: '/writing',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.wr-title' },
	},
	{
		path: '/en/writing',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.wr-title' },
	},
	{
		path: '/links',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.lk-route' },
	},
	{
		path: '/en/links',
		types: ['CollectionPage'],
		fidelity: { kind: 'link-destinations', selector: '.lk-route' },
	},
];

async function renderedCollectionUrls(
	page: Page,
	path: string,
	fidelity: CollectionFidelity,
): Promise<string[]> {
	if (fidelity.kind === 'link-destinations') {
		const attribute = fidelity.attribute || 'href';
		const hrefs = await page.locator(fidelity.selector).evaluateAll(
			(elements, attr) => elements.map((element) => element.getAttribute(attr)).filter(Boolean) as string[],
			attribute,
		);
		return hrefs.map((href) => new URL(href, SITE_URL).href);
	}

	if (fidelity.kind === 'article-destinations') {
		const destinations = await page.locator('article[id]').evaluateAll((articles) =>
			articles.map((article) => ({
				href: article.querySelector('header a[href]')?.getAttribute('href') || null,
				id: article.id,
			})),
		);
		return destinations.map(({ href, id }) =>
			href ? new URL(href, SITE_URL).href : `${SITE_URL}${path}#${id}`,
		);
	}

	return [];
}

test.describe('semantic contract · structured data', () => {
	for (const route of STRUCTURED_DATA_ROUTES) {
		test(`${route.path} emits valid factual JSON-LD`, async ({ page }) => {
			const lang = route.path === '/en' || route.path.startsWith('/en/') ? 'en' : 'pt';
			await page.addInitScript((locale) => window.localStorage.setItem('lang', locale), lang);
			await page.goto(route.path, { waitUntil: 'domcontentloaded' });
			const rawSchemas = await page
				.locator('script[type="application/ld+json"]')
				.allTextContents();
			const schemas = rawSchemas.map((raw) => JSON.parse(raw));
			expect(schemas.map((schema) => schema['@type'])).toEqual(route.types);

			for (const schema of schemas.filter((item) => item['@type'] === 'CollectionPage')) {
				expect(schema.mainEntity?.['@type']).toBe('ItemList');
				expect(Array.isArray(schema.mainEntity?.itemListElement)).toBeTruthy();
				const itemUrls = schema.mainEntity.itemListElement.map((item: any) => item.url);
				for (const item of schema.mainEntity.itemListElement) {
					expect(item.name).toEqual(expect.any(String));
					expect(item.url).toEqual(expect.any(String));
				}
				if (route.fidelity) {
					const renderedUrls = await renderedCollectionUrls(page, route.path, route.fidelity);
					expect(itemUrls).toEqual(renderedUrls);
					expect(new Set(itemUrls).size).toBe(itemUrls.length);
				}
			}
		});
	}
});

test.describe('semantic contract · non-indexable utilities', () => {
	test('/go is noindex and advertises no nonexistent locale mirror', async ({ page }) => {
		await page.addInitScript(() => window.localStorage.setItem('lang', 'pt'));
		await page.goto('/go', { waitUntil: 'domcontentloaded' });

		await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);
		await expect(page.locator('link[rel="alternate"]')).toHaveCount(0);
	});
});

async function waitForHydration(page: Page) {
	await page.waitForLoadState('domcontentloaded');
	await page.waitForFunction(() => document.readyState === 'complete');
}

test.describe('no-console-errors', () => {
	test('home não joga erros no console', async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (err) => errors.push(err.message));
		page.on('console', (msg) => {
			if (msg.type() === 'error') errors.push(msg.text());
		});
		await page.goto('/');
		await waitForHydration(page);
		// Filtra ruído de extensão / favicon
		const fatal = errors.filter(
			(e) => !/favicon|posthog|extension/i.test(e) && !/Failed to load resource/.test(e),
		);
		expect(fatal, fatal.join('\n')).toEqual([]);
	});
});
