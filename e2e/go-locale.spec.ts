import { test, expect, type Page } from '@playwright/test';

// A detecção de idioma é client-side (navigator.language + localStorage.lang),
// não Accept-Language. Sem `lang` salvo, um browser en jogava /go em /en/go,
// que não existe. Estes testes esperam a hidratação antes de cravar a URL:
// o redirect mora num useEffect e o HTML inicial ainda é o da rota pedida.

const GH = 'https://github.com/gabriel-dantas98';

async function silenceAnalytics(page: Page) {
	await page.route('**/*posthog.com/**', (route) => route.abort());
	await page.route('**/*i.posthog.com/**', (route) => route.abort());
}

async function freshVisit(page: Page) {
	// Limpa lang em todo load. Não usar nos testes que precisam que o valor
	// gravado pelo switcher sobreviva ao próximo goto.
	await page.addInitScript(() => window.localStorage.removeItem('lang'));
	await silenceAnalytics(page);
}

async function clickEnglish(page: Page) {
	const desktop = page.locator('.op-lang-desktop button[aria-label="Switch to English"]');
	if (await desktop.isVisible()) {
		await desktop.click();
		return;
	}
	await page.getByRole('button', { name: 'Abrir menu' }).click();
	await page.getByRole('dialog').getByRole('button', { name: 'Switch to English' }).click();
}

async function stubGithub(page: Page) {
	await page.route('https://github.com/**', (route) =>
		route.fulfill({
			status: 200,
			contentType: 'text/html',
			body: '<!doctype html><title>gh-dest</title><p>github dest</p>',
		}),
	);
}

function pathOf(url: string) {
	return new URL(url).pathname.replace(/\/$/, '') || '/';
}

test.describe('locale en · rotas sem mirror ficam no lugar', () => {
	test.use({ locale: 'en-US' });

	test.beforeEach(async ({ page }) => {
		await freshVisit(page);
	});

	test('/go não cai no 404 de /en/go', async ({ page }) => {
		const res = await page.goto('/go', { waitUntil: 'domcontentloaded' });
		expect(res?.ok()).toBeTruthy();
		await expect(page.getByRole('heading', { name: /encurtador as code/i })).toBeVisible();
		// O efeito de locale roda depois do HTML. Dá tempo dele errar.
		await page.waitForTimeout(1000);
		expect(pathOf(page.url())).toBe('/go');
		await expect(page.locator('body')).toContainText('/go/gh');
		await expect(page.locator('body')).not.toContainText('SEV-4');
	});

	test('/go/talks chega na listagem EN, não em /en/go/talks', async ({ page }) => {
		await page.goto('/go/talks', { waitUntil: 'domcontentloaded' });
		await expect.poll(() => pathOf(page.url())).toBe('/en/talks');
		await expect(page.locator('body')).toContainText('ls ~/talks');
		await expect(page.locator('body')).not.toContainText('SEV-4');
	});

	test('/go/gh chega no GitHub', async ({ page }) => {
		await stubGithub(page);
		await page.goto('/go/gh', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(GH);
		await expect(page).toHaveTitle('gh-dest');
	});

	test('/cv e /talks continuam indo pro mirror EN', async ({ page }) => {
		await page.goto('/cv', { waitUntil: 'domcontentloaded' });
		await expect.poll(() => pathOf(page.url())).toBe('/en/cv');
		await expect(page.locator('body')).not.toContainText('SEV-4');

		await page.goto('/talks', { waitUntil: 'domcontentloaded' });
		await expect.poll(() => pathOf(page.url())).toBe('/en/talks');
		await expect(page.locator('body')).toContainText('ls ~/talks');
	});

	test('/error fica em /error', async ({ page }) => {
		const staticRes = await page.request.get('/en/error');
		expect(staticRes.status()).toBe(200);

		const res = await page.goto('/error', { waitUntil: 'domcontentloaded' });
		expect(res?.ok()).toBeTruthy();
		await expect(page.locator('body')).toContainText('SEV-2');
		await page.waitForTimeout(1000);
		expect(pathOf(page.url())).toBe('/error');
		await expect(page.locator('body')).not.toContainText('SEV-4');
	});

	test('/en/error?status=502 preserva query no redirect', async ({ page }) => {
		const staticRes = await page.request.get('/en/error?status=502');
		expect(staticRes.status()).toBe(200);

		await page.goto('/en/error?status=502', { waitUntil: 'domcontentloaded' });
		await expect.poll(() => new URL(page.url()).search).toBe('?status=502');
		expect(pathOf(page.url())).toBe('/error');
		await expect(page.locator('body')).toContainText('SEV-2 · 502');
	});

	test('/en/go direto volta pro encurtador', async ({ page }) => {
		const res = await page.request.get('/en/go');
		expect(res.status()).toBe(200);
		const slugRes = await page.request.get('/en/go/gh');
		expect(slugRes.status()).toBe(200);

		await page.goto('/en/go', { waitUntil: 'domcontentloaded' });
		// /\/go\/?$/ também casa com /en/go. Só igualdade de pathname.
		await expect.poll(() => pathOf(page.url())).toBe('/go');
		await expect(page.getByRole('heading', { name: /encurtador as code/i })).toBeVisible();
		expect(pathOf(page.url())).toBe('/go');
	});

	test('home EN não linka o atalho pra /en/go', async ({ page }) => {
		await page.goto('/en', { waitUntil: 'domcontentloaded' });
		await expect(page.locator('a[href="/en/go"]')).toHaveCount(0);
		await expect(page.locator('a[href="/go"]')).not.toHaveCount(0);
	});

	test('/en/cv baixa o PDF em inglês', async ({ page }) => {
		await page.goto('/en/cv', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('link', { name: /download pdf/i })).toHaveAttribute(
			'href',
			'/cv-en.pdf',
		);
		const res = await page.request.get('/cv-en.pdf');
		expect(res.status()).toBe(200);
		expect(res.headers()['content-type']).toContain('application/pdf');
	});

	test('/cv.pdf continua sendo o PDF, sem passar por /en', async ({ page }) => {
		const res = await page.request.get('/cv.pdf');
		expect(res.status()).toBe(200);
		expect(res.headers()['content-type']).toContain('application/pdf');
		expect(res.url()).toContain('/cv.pdf');
	});
});

test.describe('locale pt · /go e atalhos', () => {
	test.use({ locale: 'pt-BR' });

	test.beforeEach(async ({ page }) => {
		await freshVisit(page);
	});

	test('/go mostra o encurtador', async ({ page }) => {
		const res = await page.goto('/go', { waitUntil: 'domcontentloaded' });
		expect(res?.ok()).toBeTruthy();
		await expect(page.getByRole('heading', { name: /encurtador as code/i })).toBeVisible();
		await page.waitForTimeout(1000);
		expect(pathOf(page.url())).toBe('/go');
		await expect(page.locator('body')).toContainText('/go/gh');
	});

	test('/go/talks chega em /talks', async ({ page }) => {
		await page.goto('/go/talks', { waitUntil: 'domcontentloaded' });
		// /\/talks\/?$/ também casa com /en/talks e /go/talks.
		await expect.poll(() => pathOf(page.url())).toBe('/talks');
		await expect(page.locator('body')).toContainText('ls ~/talks');
		await page.waitForTimeout(1000);
		expect(pathOf(page.url())).toBe('/talks');
	});

	test('/go/gh chega no GitHub', async ({ page }) => {
		await stubGithub(page);
		await page.goto('/go/gh', { waitUntil: 'domcontentloaded' });
		await expect(page).toHaveURL(GH);
		await expect(page).toHaveTitle('gh-dest');
	});
});

// Sem addInitScript: o lang gravado pelo clique tem que sobreviver ao goto
// seguinte. Se switchTo gravar lang=en sem navegar, / fica em / e este teste
// quebra. Tirar o early-return de switchTo (ou voltar o setItem pra antes
// dele) faz o mesmo.
test.describe('locale en · switcher em rota sem mirror', () => {
	test.use({ locale: 'en-US' });

	test.beforeEach(async ({ page }) => {
		await silenceAnalytics(page);
	});

	test('click EN on /go stays on /go, then / still opens /en', async ({ page }) => {
		await page.goto('/go', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: /encurtador as code/i })).toBeVisible();
		await page.waitForTimeout(500);
		expect(pathOf(page.url())).toBe('/go');

		await clickEnglish(page);
		await page.waitForTimeout(500);
		expect(pathOf(page.url())).toBe('/go');

		await page.goto('/', { waitUntil: 'domcontentloaded' });
		await expect.poll(() => pathOf(page.url())).toBe('/en');
	});

	test('click EN on /go stays on /go', async ({ page }) => {
		await page.goto('/go', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: /encurtador as code/i })).toBeVisible();
		await clickEnglish(page);
		await page.waitForTimeout(1000);
		expect(pathOf(page.url())).toBe('/go');
		await expect(
			page.locator('button[aria-label="Switch to English"]:visible'),
		).toHaveAttribute('aria-pressed', 'false');
	});
});
