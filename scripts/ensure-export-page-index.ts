#!/usr/bin/env tsx
/**
 * GitHub Pages serves `/foo/` from `foo/index.html`, not from sibling `foo.html`.
 * Next `next export` + `public/foo/` assets create exactly that gap.
 */
import fs from 'fs';
import path from 'path';

const OUT_DIR = process.env.OUT_DIR ?? path.join(process.cwd(), 'out');

export function findPageIndexCollisions(outDir: string, relDir = ''): string[] {
	const absDir = path.join(outDir, relDir);
	if (!fs.existsSync(absDir)) return [];

	const collisions: string[] = [];
	for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue;

		const route = relDir ? `${relDir}/${entry.name}` : entry.name;
		const pageHtml = path.join(outDir, `${route}.html`);
		const indexHtml = path.join(outDir, route, 'index.html');
		if (fs.existsSync(pageHtml) && !fs.existsSync(indexHtml)) {
			collisions.push(route);
		}
		collisions.push(...findPageIndexCollisions(outDir, route));
	}
	return collisions;
}

export function ensureExportPageIndexFiles(outDir: string): string[] {
	const fixed: string[] = [];
	for (const route of findPageIndexCollisions(outDir)) {
		const pageHtml = path.join(outDir, `${route}.html`);
		const indexHtml = path.join(outDir, route, 'index.html');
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
		console.log('[export:page-index] OK — no page/index collisions');
		return;
	}
	console.log(`[export:page-index] wrote index.html for: ${fixed.join(', ')}`);
}

if (require.main === module) {
	main();
}