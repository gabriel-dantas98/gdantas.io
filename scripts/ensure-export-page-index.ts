#!/usr/bin/env tsx
/**
 * GitHub Pages serves `/foo/` from `foo/index.html` only — no cleanUrls fallback.
 * Next `next export` emits `foo.html`; this copies each page to `foo/index.html`.
 */
import fs from 'fs';
import path from 'path';

const OUT_DIR = process.env.OUT_DIR ?? path.join(process.cwd(), 'out');

/** Route segments relative to out/ (e.g. `about`, `en/talks`, `talks/slug`). */
export function listExportPageRoutes(outDir: string): string[] {
	const routes: string[] = [];

	function walk(absDir: string, relDir: string) {
		for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
			if (entry.name === '_next') continue;

			const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
			const abs = path.join(absDir, entry.name);

			if (entry.isDirectory()) {
				walk(abs, rel);
				continue;
			}

			if (!entry.name.endsWith('.html')) continue;
			if (entry.name === 'index.html') continue;
			if (entry.name === '404.html') continue;

			routes.push(rel.slice(0, -'.html'.length));
		}
	}

	if (!fs.existsSync(outDir)) return routes;
	walk(outDir, '');
	return routes.sort();
}

export function ensureExportPageIndexFiles(outDir: string): string[] {
	const fixed: string[] = [];

	for (const route of listExportPageRoutes(outDir)) {
		const pageHtml = path.join(outDir, `${route}.html`);
		const indexDir = path.join(outDir, route);
		const indexHtml = path.join(indexDir, 'index.html');

		if (!fs.existsSync(pageHtml)) continue;
		if (fs.existsSync(indexHtml)) continue;

		fs.mkdirSync(indexDir, { recursive: true });
		fs.copyFileSync(pageHtml, indexHtml);
		fixed.push(route);
	}

	return fixed;
}

function main() {
	if (!fs.existsSync(OUT_DIR)) {
		console.error(`[export:page-index] missing ${OUT_DIR} — run next export first`);
		process.exit(1);
	}

	const fixed = ensureExportPageIndexFiles(OUT_DIR);
	if (fixed.length === 0) {
		console.log('[export:page-index] OK — all export pages already have trailing-slash index.html');
		return;
	}
	console.log(`[export:page-index] wrote index.html for: ${fixed.join(', ')}`);
}

if (require.main === module) {
	main();
}