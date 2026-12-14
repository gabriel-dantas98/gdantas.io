import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => localStorage.setItem('lang', 'pt'));
	await page.route('**/*posthog.com/**', (route) => route.abort());
});

test('Enter abre a plataforma e o terminal só aparece uma vez na aba', async ({ page }) => {
	await page.goto('/');
	const terminal = page.getByRole('dialog', { name: 'Terminal de Gabriel Dantas' });
	await expect(terminal.getByRole('button', { name: /Abrir plataforma/ })).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(terminal).toBeHidden({ timeout: 2200 });
	await expect(page.locator('html')).not.toHaveAttribute('data-boot', 'on');
	await page.reload();
	await expect(page.getByTestId('boot-splash')).toBeHidden();
	await expect(page.locator('#hero h1')).toBeVisible();
});

test('toque ou clique abre a home em inglês', async ({ page, isMobile }) => {
	await page.goto('/en');
	const start = page.getByRole('button', { name: /Open platform/ });
	if (isMobile) await start.tap();
	else await start.click();
	await expect(page.getByTestId('boot-splash')).toBeHidden({ timeout: 2200 });
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('sem interação o terminal libera a página sozinho', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('dialog')).toBeVisible();
	await expect(page.getByRole('dialog')).toBeHidden({ timeout: 6000 });
	await expect(page.locator('html')).not.toHaveAttribute('data-boot', 'on');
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
