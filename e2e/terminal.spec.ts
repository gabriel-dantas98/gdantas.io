import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('lang', 'pt'));
	await page.route('**/*posthog.com/**', (route) => route.abort());
});

const api = 'https://shouldideploy.today/api?*';

// A pergunta fica só 400 ms na tela. Congela o relógio nela pra interagir sem
// corrida; `page.clock.resume()` solta o resto da abertura.
async function openAtQuestion(page: Page, path: string) {
	await page.clock.install({ time: 0 });
	await page.clock.pauseAt(1000);
	await page.goto(path);
	const terminal = page.getByRole('dialog');
	await expect(terminal).toBeVisible();
	await page.clock.runFor(100);
	await expect(terminal).toHaveAttribute('data-phase', 'ask');
}

// Anda o relógio aos poucos até a fase chegar: o voo dura 500 ms e o polling
// normal do expect pode passar direto por ele.
async function advanceTo(page: Page, phase: string) {
	const terminal = page.getByRole('dialog');
	await expect(async () => {
		await page.clock.runFor(25);
		expect(await terminal.getAttribute('data-phase', { timeout: 500 })).toBe(phase);
	}).toPass({ intervals: [10], timeout: 10_000 });
}

test('Enter consulta a API, o Vigia barra o deploy e o notebook vai para a home', async ({ page }) => {
	const requests: URL[] = [];
	await page.route(api, (route) => {
		requests.push(new URL(route.request().url()));
		return route.fulfill({ json: { shouldideploy: false, message: 'Hoje não.' } });
	});
	await openAtQuestion(page, '/');
	const terminal = page.getByRole('dialog', { name: 'Terminal de Gabriel Dantas' });
	await expect(terminal.getByText('Should I deploy today?')).toBeVisible();
	await expect(terminal.getByRole('button', { name: /Pressione Enter/ })).toBeFocused();
	expect(requests).toHaveLength(0);
	await page.keyboard.press('Enter');
	await advanceTo(page, 'no');
	expect(requests).toHaveLength(1);
	expect(requests[0].searchParams.get('lang')).toBe('pt');
	expect(requests[0].searchParams.get('tz')).toBe(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
	await expect(terminal.getByRole('status')).toContainText('Hoje não.');
	await expect(terminal.getByText('mas é só um hotfix…')).toBeVisible();
	await advanceTo(page, 'flying');
	await page.clock.resume();
	await expect(terminal).toBeHidden();
	await expect(page.locator('html')).not.toHaveAttribute('data-boot', 'on');
	await expect(page.locator('[data-hero-notebook]')).toBeVisible();
	await page.reload();
	await expect(page.getByTestId('boot-splash')).toBeHidden();
	await expect(page.locator('#hero h1')).toBeVisible();
});

test('toque ou clique consulta em inglês e os bots comemoram o sim', async ({ page, isMobile }) => {
	await page.route(api, (route) => route.fulfill({ json: { shouldideploy: true, message: 'All clear.' } }));
	await openAtQuestion(page, '/en');
	const start = page.getByRole('button', { name: /Press Enter/ });
	const request = page.waitForRequest(api);
	if (isMobile) await start.tap();
	else await start.click();
	await advanceTo(page, 'yes');
	expect(new URL((await request).url()).searchParams.get('lang')).toBe('en');
	const terminal = page.getByRole('dialog');
	await expect(terminal).toHaveAttribute('data-phase', 'yes');
	await expect(terminal.getByRole('status')).toContainText('YES');
	await expect(terminal.getByText('go ahead')).toBeVisible();
	await page.clock.resume();
	await expect(terminal).toBeHidden();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('o caminho automático consulta o oráculo e lida com resposta inválida', async ({ page }) => {
	await page.route(api, (route) => route.fulfill({ json: { shouldideploy: 'false' } }));
	await openAtQuestion(page, '/');
	const terminal = page.getByRole('dialog');
	await advanceTo(page, 'offline');
	await expect(terminal.getByText('Oráculo fora do ar')).toBeVisible();
	await page.clock.resume();
	await expect(terminal).toBeHidden();
});

test('o tempo limite libera a home quando o oráculo demora', async ({ page }) => {
	await page.route(api, async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 3500));
		await route.fulfill({ json: { shouldideploy: true } });
	});
	await openAtQuestion(page, '/');
	await page.getByRole('button', { name: /Pressione Enter/ }).click();
	await advanceTo(page, 'offline');
	await page.clock.resume();
	await expect(page.getByRole('dialog')).toBeHidden();
	await expect(page.locator('[data-hero-notebook]')).toBeVisible();
});

test('links para seções e movimento reduzido pulam o terminal', async ({ page }) => {
	await page.goto('/#manifesto');
	await expect(page.getByTestId('boot-splash')).toBeHidden();
	await expect(page.getByRole('img', { name: /Gabriel joga a boia/ })).toBeAttached();
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/en');
	await expect(page.getByTestId('boot-splash')).toBeHidden();
	await expect(page.getByRole('img', { name: /Gabriel throws a lifebuoy/ })).toBeAttached();
});

test('sem interação a abertura cabe em 2,5 s e só aparece na primeira visita', async ({ page, context }) => {
	await page.route(api, (route) => route.fulfill({ json: { shouldideploy: true, message: 'Vai.' } }));
	await page.addInitScript(() => {
		const times = ((window as any).__boot = {} as { open?: number; closed?: number });
		new MutationObserver(() => {
			const open = document.querySelector('dialog.boot[open]');
			if (open && !times.open) times.open = performance.now();
			if (!open && times.open && !times.closed) times.closed = performance.now();
		}).observe(document, { subtree: true, childList: true, attributes: true });
	});
	await page.goto('/');
	await expect.poll(() => page.evaluate(() => (window as any).__boot.closed)).toBeTruthy();
	const total = await page.evaluate(() => (window as any).__boot.closed - (window as any).__boot.open);
	// 500 ms de folga pro CI: os timers somam no máximo 2460 ms.
	expect(total).toBeLessThan(3000);

	const again = await context.newPage();
	await again.goto('/');
	await expect(again.locator('#hero h1')).toBeVisible();
	await expect(again.getByTestId('boot-splash')).toBeHidden();
	await expect(again.locator('html')).not.toHaveAttribute('data-boot', 'on');
});

test('Esc continua liberando o terminal', async ({ page }) => {
	await openAtQuestion(page, '/');
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toBeHidden({ timeout: 2200 });
});

test('sem WebGL, Gabriel e Índice aparecem na abertura e na chamada do Lab', async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(window, 'WebGLRenderingContext', { value: undefined }));
	await page.route(api, (route) => route.fulfill({ json: { shouldideploy: false } }));
	await openAtQuestion(page, '/');
	const terminal = page.getByRole('dialog');
	for (const name of ['gabriel', 'indice']) {
		const avatar = terminal.locator(`[data-agent="${name}"]`);
		await expect(avatar).toBeVisible();
		await expect(avatar).toHaveCSS('background-image', new RegExp(`/models/agents/${name}\\.webp`));
	}
	await page.keyboard.press('Enter');
	await advanceTo(page, 'no');
	await page.keyboard.press('Escape');
	await page.clock.resume();
	const cast = page.locator('.lab-teaser-cast');
	await cast.scrollIntoViewIfNeeded();
	await expect(cast.locator('span')).toHaveCount(7);
	await expect.poll(() => cast.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('sem WebGL o manifesto mantém o quadro estático do resgate', async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(window, 'WebGLRenderingContext', { value: undefined }));
	const fallback = page.waitForResponse((res) => res.url().endsWith('/models/agents/rescue.webp'));
	await page.goto('/#manifesto');
	const rescue = page.getByRole('img', { name: /Gabriel joga a boia/ });
	await rescue.scrollIntoViewIfNeeded();
	expect((await fallback).ok()).toBeTruthy();
	await expect(rescue).toBeVisible();
	await expect(rescue.locator('canvas')).toHaveCount(0);
});
