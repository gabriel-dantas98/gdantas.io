import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
	await page.route('**/*posthog.com/**', (route) => route.abort());
	await page.addInitScript(() => {
		localStorage.setItem('lang', 'pt');
		localStorage.setItem('gdantas:entered', '1');
	});
});

for (const locale of ['pt', 'en']) {
	const en = locale === 'en';
	const prefix = en ? '/en' : '';
	const menu = en ? 'Open menu' : 'Abrir menu';
	test(`home ${locale} mantém o idioma em todos os links de navegação`, async ({ page, isMobile }) => {
		if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
		await page.goto(prefix || '/');
		if (isMobile) await page.getByRole('button', { name: menu }).click();
		const nav = page.getByRole('navigation', { name: en ? 'Main navigation' : 'Navegação principal' });
		await expect(nav).toBeVisible();
		const primary = ['/about', '/talks', '/projects', '/writing', '/lab'];
		const all = [...primary, '/timeline', '/cv', '/sidequests'];
		for (const path of isMobile ? all : primary) {
			await expect(nav.locator(`a[href="${prefix}${path}"]`)).toBeVisible();
		}
		const map = page.locator('footer nav');
		for (const path of all) {
			await expect(map.locator(`a[href="${prefix}${path}"]`)).toHaveCount(1);
		}
		await nav.getByRole('link', { name: './talks' }).click();
		await expect(page).toHaveURL(prefix + '/talks');
		await expect(page.locator('html')).toHaveAttribute('lang', locale);
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});

	test(`menu ${locale} fecha por toque e Esc e devolve o foco`, async ({ page, isMobile }) => {
		test.skip(!isMobile, 'mobile only');
		await page.goto(prefix || '/');
		const trigger = page.getByRole('button', { name: menu });
		const dialog = page.getByRole('dialog');
		const close = dialog.getByRole('button', { name: en ? 'Close menu' : 'Fechar menu' });
		await trigger.tap();
		await expect(close).toBeFocused();
		await page.keyboard.press('Tab');
		await expect(dialog.locator(':focus')).toHaveCount(1);
		await page.keyboard.press('Escape');
		await expect(trigger).toBeFocused();
		await trigger.tap();
		await close.tap();
		await expect(dialog).toHaveCount(0);
		await expect(trigger).toBeFocused();
	});
}

test('o atalho de talks mostra a primeira palestra no celular', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'mobile only');
	await page.goto('/');
	await page.locator('a[href="#palco"]').click();
	await expect(page.locator('#palco .stage-btn-primary')).toBeInViewport();
});

test('troca de idioma no menu mantém a rota e a busca', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'mobile only');
	await page.goto('/en/about?ref=nav');
	await page.getByRole('button', { name: 'Open menu' }).tap();
	await page.getByRole('dialog').getByRole('button', { name: 'Mudar para Português' }).tap();
	await expect(page).toHaveURL('/about?ref=nav');
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible();
});
