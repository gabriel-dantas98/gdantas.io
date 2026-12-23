// Chama as ferramentas WebMCP do site num Chrome de verdade, pela API que os
// agents usam. Uso: node scripts/webmcp-smoke.mjs [url do site no ar]
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const site = process.argv[2] ?? 'http://127.0.0.1:3000';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-features=WebMCP'] });
try {
	for (const [path, prefix] of [['/talks', ''], ['/en/talks', '/en']]) {
		// O contexto no idioma da página evita o redirect de primeira visita.
		const page = await browser.newPage({ locale: prefix ? 'en-US' : 'pt-BR' });
		await page.goto(new URL(path, site).href);
		assert.equal(await page.evaluate(() => typeof document.modelContext?.executeTool), 'function', 'Este Chrome não tem WebMCP.');
		await page.waitForFunction(async () => (await document.modelContext.getTools()).length === 3, null, { timeout: 10000 });
		const { readOnly, own, other, invalid } = await page.evaluate(async (otherLocale) => {
			const tools = await document.modelContext.getTools();
			const talks = tools.find((tool) => tool.name === 'list_talks');
			const call = async (input) => JSON.parse(await document.modelContext.executeTool(talks, input));
			return {
				readOnly: tools.every((tool) => tool.annotations.readOnlyHint),
				own: await call({}),
				other: await call({ locale: otherLocale }),
				invalid: await call({ locale: 'fr' }),
			};
		}, prefix ? 'pt' : 'en');
		assert.ok(readOnly, 'Falta readOnlyHint em alguma ferramenta.');
		for (const [result, expected] of [[own, prefix], [other, prefix ? '' : '/en']]) {
			const talks = JSON.parse(result.content[0].text);
			assert.ok(talks.length > 0);
			for (const talk of talks) assert.ok(talk.page.startsWith(`https://gdantas.com.br${expected}/talks/`), talk.page);
		}
		assert.equal(invalid.isError, true);
		await page.close();
	}
	console.log('WebMCP ok: três ferramentas, dois idiomas e entrada inválida.');
} finally {
	await browser.close();
}
