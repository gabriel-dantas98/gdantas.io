import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('lang', 'pt'));
	await page.route('**/*posthog.com/**', (route) => route.abort());
});

const api = 'https://shouldideploy.today/api?*';

test('Enter consulta a API, o Vigia barra o deploy e o notebook vai para a home', async ({ page }) => {
	const requests: URL[] = [];
	await page.route(api, (route) => {
		requests.push(new URL(route.request().url()));
		return route.fulfill({ json: { shouldideploy: false, message: 'Hoje não.' } });
	});
	await page.goto('/');
	const terminal = page.getByRole('dialog', { name: 'Terminal de Gabriel Dantas' });
	await expect(terminal.getByText('Should I deploy today?')).toBeVisible();
	await expect(terminal.getByRole('button', { name: /Pressione Enter/ })).toBeFocused();
	expect(requests).toHaveLength(0);
	await page.keyboard.press('Enter');
	await expect(terminal).toHaveAttribute('data-phase', 'no');
	expect(requests).toHaveLength(1);
	expect(requests[0].searchParams.get('lang')).toBe('pt');
	expect(requests[0].searchParams.get('tz')).toBe(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
	await expect(terminal.getByRole('status')).toContainText('Hoje não.');
	await expect(terminal.getByText('mas é só um hotfix…')).toBeVisible();
	await expect(terminal).toHaveAttribute('data-phase', 'flying');
	await expect(terminal).toBeHidden();
	await expect(page.locator('html')).not.toHaveAttribute('data-boot', 'on');
	await expect(page.locator('[data-hero-notebook]')).toBeVisible();
	await page.reload();
	await expect(page.getByTestId('boot-splash')).toBeHidden();
	await expect(page.locator('#hero h1')).toBeVisible();
});

test('toque ou clique consulta em inglês e os bots comemoram o sim', async ({ page, isMobile }) => {
	await page.route(api, (route) => route.fulfill({ json: { shouldideploy: true, message: 'All clear.' } }));
	await page.goto('/en');
	const start = page.getByRole('button', { name: /Press Enter/ });
	const request = page.waitForRequest(api);
	if (isMobile) await start.tap();
	else await start.click();
	expect(new URL((await request).url()).searchParams.get('lang')).toBe('en');
	const terminal = page.getByRole('dialog');
	await expect(terminal).toHaveAttribute('data-phase', 'yes');
	await expect(terminal.getByRole('status')).toContainText('YES');
	await expect(terminal.getByText('go ahead')).toBeVisible();
	await expect(terminal).toBeHidden();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('o caminho automático consulta o oráculo e lida com resposta inválida', async ({ page }) => {
	await page.route(api, (route) => route.fulfill({ json: { shouldideploy: 'false' } }));
	await page.goto('/');
	const terminal = page.getByRole('dialog');
	await expect(terminal).toHaveAttribute('data-phase', 'offline', { timeout: 7000 });
	await expect(terminal.getByText('Oráculo fora do ar')).toBeVisible();
	await expect(terminal).toBeHidden();
});

test('o tempo limite libera a home quando o oráculo demora', async ({ page }) => {
	await page.route(api, async (route) => {
		await new Promise((resolve) => setTimeout(resolve, 3500));
		await route.fulfill({ json: { shouldideploy: true } });
	});
	await page.goto('/');
	await page.getByRole('button', { name: /Pressione Enter/ }).click();
	await expect(page.getByRole('dialog')).toHaveAttribute('data-phase', 'offline');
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

test('Esc continua liberando o terminal', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('dialog')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toBeHidden({ timeout: 2200 });
});

test('sem WebGL, Gabriel e Índice aparecem na abertura e na chamada do Lab', async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(window, 'WebGLRenderingContext', { value: undefined }));
	await page.route(api, (route) => route.fulfill({ json: { shouldideploy: false } }));
	await page.goto('/');
	const terminal = page.getByRole('dialog');
	for (const name of ['gabriel', 'indice']) {
		const avatar = terminal.locator(`[data-agent="${name}"]`);
		await expect(avatar).toBeVisible();
		await expect(avatar).toHaveCSS('background-image', new RegExp(`/models/agents/${name}\\.webp`));
	}
	await page.keyboard.press('Enter');
	await expect(terminal).toHaveAttribute('data-phase', 'no');
	await page.keyboard.press('Escape');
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
