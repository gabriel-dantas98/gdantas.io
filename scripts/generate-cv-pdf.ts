import { chromium } from '@playwright/test';
import path from 'path';

import { CV_PROFILES } from '../lib/cv';
import { renderCvDocument } from '../lib/cv-document';

// Usa o Chrome instalado na máquina, sem baixar o Chromium do Playwright.
async function main() {
	const browser = await chromium.launch({ channel: 'chrome' });
	try {
		const page = await browser.newPage();
		for (const locale of ['pt', 'en'] as const) {
			const output = path.join('public', CV_PROFILES[locale].links.pdf.href);
			await page.setContent(renderCvDocument(locale));
			await page.pdf({ path: output, preferCSSPageSize: true, tagged: true, outline: true });
			console.log(`[cv-pdf] ${output}`);
		}
	} finally {
		await browser.close();
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
