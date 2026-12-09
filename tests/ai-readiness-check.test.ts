import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { auditExport } from '../scripts/ai-readiness-check';

const VALID_FIXTURE = path.join(process.cwd(), 'tests', 'fixtures', 'ai-readiness', 'valid');
const TEMPORARY_FIXTURES: string[] = [];

function copyFixture(): string {
	const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-readiness-'));
	fs.cpSync(VALID_FIXTURE, outDir, { recursive: true });
	TEMPORARY_FIXTURES.push(outDir);
	return outDir;
}

process.once('exit', () => {
	for (const outDir of TEMPORARY_FIXTURES) fs.rmSync(outDir, { recursive: true, force: true });
});

function replace(outDir: string, relativePath: string, from: string | RegExp, to: string): void {
	const filePath = path.join(outDir, relativePath);
	const before = fs.readFileSync(filePath, 'utf8');
	const after = before.replace(from, to);
	assert.notEqual(after, before, `mutation did not change ${relativePath}`);
	fs.writeFileSync(filePath, after);
}

function assertOnlyFailure(outDir: string, expectedId: string, evidence: RegExp): void {
	const result = auditExport(outDir);
	const failures = result.checks.filter((check) => check.status === 'fail');

	assert.equal(result.ok, false);
	assert.deepEqual(
		failures.map((check) => check.id),
		[expectedId],
		failures.flatMap((check) => check.evidence).join('\n'),
	);
	assert.match(failures[0].evidence.join('\n'), evidence);
}

test('a complete static export fixture passes every readiness check', () => {
	const result = auditExport(VALID_FIXTURE);

	assert.equal(result.ok, true, result.checks.flatMap((check) => check.evidence).join('\n'));
	assert.ok(result.checks.length >= 10);
	assert.ok(result.checks.every((check) => check.status === 'pass'));
});

test('fails a sitemap route with zero h1 elements', () => {
	const outDir = copyFixture();
	replace(outDir, 'index.html', '<h1>Gabriel Dantas</h1>', '<p>Gabriel Dantas</p>');
	assertOnlyFailure(outDir, 'html:h1', /https:\/\/gdantas\.com\.br.*found 0/i);
});

test('fails a sitemap route with two h1 elements', () => {
	const outDir = copyFixture();
	replace(outDir, 'index.html', '</body>', '<h1>Duplicate</h1></body>');
	assertOnlyFailure(outDir, 'html:h1', /https:\/\/gdantas\.com\.br.*found 2/i);
});

test('fails a route whose html lang disagrees with its canonical locale', () => {
	const outDir = copyFixture();
	replace(outDir, 'en/about.html', '<html lang="en">', '<html lang="pt">');
	assertOnlyFailure(outDir, 'html:lang', /\/en\/about.*expected en.*found pt/i);
});

test('fails a route with a missing title', () => {
	const outDir = copyFixture();
	replace(outDir, 'about.html', '<title>gdantas ─ cat ~/.about</title>', '');
	assertOnlyFailure(outDir, 'html:metadata', /\/about.*title.*missing/i);
});

test('fails a route with a missing description', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'about.html',
		'<meta name="description" content="Quem é o operador por trás do terminal: Gabriel Dantas, SRE e platform engineer. Backstage, Kubernetes, AI ops e comunidade.">',
		'',
	);
	assertOnlyFailure(outDir, 'html:metadata', /\/about.*description.*missing/i);
});

test('fails Portuguese title metadata copied from the English mirror', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'presentation.html',
		'<title>$ ./introduce-gabriel — apresentação</title>',
		'<title>$ ./introduce-gabriel — presentation</title>',
	);
	assertOnlyFailure(outDir, 'html:metadata', /\/presentation.*title.*Portuguese/i);
});

test('fails Portuguese description metadata copied from the English mirror', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'talks.html',
		'Slides, vídeos e podcasts sobre Backstage, IDP, Platform Engineering, SRE e agentes de IA no Kubernetes. Dá pra assistir ou passar os slides aqui mesmo.',
		'Slides, videos and podcasts on Backstage, IDPs, Platform Engineering, SRE and AI agents on Kubernetes. Watch them or flip through the slides right here.',
	);
	assertOnlyFailure(outDir, 'html:metadata', /\/talks.*description.*Portuguese/i);
});

test('fails a canonical URL containing a query string and fragment', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'about.html',
		'https://gdantas.com.br/about">',
		'https://gdantas.com.br/about?ref=test#bio">',
	);
	assertOnlyFailure(outDir, 'html:canonical', /\/about.*query string or fragment/i);
});

test('fails asymmetric PT and EN language alternates', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'en/about.html',
		'<link rel="alternate" hreflang="pt-BR" href="https://gdantas.com.br/about">',
		'',
	);
	assertOnlyFailure(outDir, 'html:alternates', /\/en\/about.*pt-BR/i);
});

test('fails invalid JSON-LD on a required collection route', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'talks.html',
		'{"@context":"https://schema.org","@type":"CollectionPage","url":"https://gdantas.com.br/talks","mainEntity":{"@type":"ItemList","itemListElement":[]}}',
		'{not-json}',
	);
	assertOnlyFailure(outDir, 'html:json-ld', /\/talks.*invalid JSON/i);
});

test('fails missing JSON-LD on a required profile route', () => {
	const outDir = copyFixture();
	replace(outDir, 'about.html', /<script type="application\/ld\+json">.*?<\/script>/, '');
	assertOnlyFailure(outDir, 'html:json-ld', /\/about.*ProfilePage.*missing/i);
});

test('fails a talk detail route without PresentationDigitalDocument JSON-LD', () => {
	const outDir = copyFixture();
	for (const prefix of ['', 'en/']) {
		const source = path.join(outDir, prefix, 'talks.html');
		const target = path.join(outDir, prefix, 'talks', 'example.html');
		fs.mkdirSync(path.dirname(target), { recursive: true });
		const route = prefix ? '/en/talks/example' : '/talks/example';
		const sourceRoute = prefix ? '/en/talks' : '/talks';
		let html = fs
			.readFileSync(source, 'utf8')
			.replaceAll(sourceRoute, route)
			.replace(/<script type="application\/ld\+json">.*?<\/script>/, '');
		if (prefix) {
			html = html.replaceAll(
				'https://gdantas.com.br/talks"',
				'https://gdantas.com.br/talks/example"',
			);
		}
		fs.writeFileSync(target, html);
	}
	replace(
		outDir,
		'sitemap-0.xml',
		'</urlset>',
		'<url><loc>https://gdantas.com.br/talks/example</loc><priority>0.7</priority></url>\n' +
			'<url><loc>https://gdantas.com.br/en/talks/example</loc><priority>0.7</priority></url>\n' +
			'</urlset>',
	);
	assertOnlyFailure(
		outDir,
		'html:json-ld',
		/\/talks\/example.*PresentationDigitalDocument.*missing/i,
	);
});

test('fails required JSON-LD without the schema.org context', () => {
	const outDir = copyFixture();
	replace(outDir, 'en/talks.html', '"@context":"https://schema.org",', '');
	assertOnlyFailure(outDir, 'html:json-ld', /\/en\/talks.*CollectionPage.*@context/i);
});

test('fails a home principal entity whose url is not canonical', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'index.html',
		'"@id":"https://gdantas.com.br/#person","url":"https://gdantas.com.br"',
		'"@id":"https://gdantas.com.br/#person","url":"https://gdantas.com.br/about"',
	);
	assertOnlyFailure(outDir, 'html:json-ld', /gdantas\.com\.br\/.*Person.*canonical url/i);
});

test('fails a ProfilePage without the factual Person mainEntity', () => {
	const outDir = copyFixture();
	replace(outDir, 'about.html', ',"mainEntity":{"@id":"https://gdantas.com.br/#person"}', '');
	assertOnlyFailure(outDir, 'html:json-ld', /\/about.*ProfilePage.*mainEntity.*#person/i);
});

test('fails a bare CollectionPage without its factual ItemList', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'talks.html',
		'{"@context":"https://schema.org","@type":"CollectionPage","url":"https://gdantas.com.br/talks","mainEntity":{"@type":"ItemList","itemListElement":[]}}',
		'{"@type":"CollectionPage"}',
	);
	assertOnlyFailure(
		outDir,
		'html:json-ld',
		/\/talks.*CollectionPage.*(?:@context|canonical url|ItemList)/i,
	);
});

test('fails when a sitemap route is noindex', () => {
	const outDir = copyFixture();
	replace(outDir, 'talks.html', 'content="index,follow"', 'content="noindex,nofollow"');
	assertOnlyFailure(outDir, 'sitemap:indexability', /\/talks.*noindex/i);
});

test('fails synthetic sitemap changefreq and lastmod values', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'sitemap-0.xml',
		'<priority>0.7</priority>',
		'<changefreq>daily</changefreq><priority>0.7</priority><lastmod>2026-08-10T12:00:00.000Z</lastmod>',
	);
	assertOnlyFailure(outDir, 'sitemap:freshness', /changefreq.*lastmod/i);
});

test('fails a sitemap location with a trailing slash that its canonical omits', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'sitemap-0.xml',
		'<loc>https://gdantas.com.br/about</loc>',
		'<loc>https://gdantas.com.br/about/</loc>',
	);
	assertOnlyFailure(outDir, 'sitemap:routes', /\/about\/.*canonical location.*\/about/i);
});

test('fails when llms-full.txt is missing', () => {
	const outDir = copyFixture();
	fs.unlinkSync(path.join(outDir, 'llms-full.txt'));
	assertOnlyFailure(outDir, 'artifacts:llms', /llms-full\.txt.*missing/i);
});

test('fails an internal llms URL that has no exported target', () => {
	const outDir = copyFixture();
	replace(outDir, 'llms.txt', 'https://gdantas.com.br/about', 'https://gdantas.com.br/missing');
	assertOnlyFailure(outDir, 'artifacts:llms', /llms\.txt.*\/missing.*does not resolve/i);
});

test('fails robots.txt without the approved Content-Signal', () => {
	const outDir = copyFixture();
	replace(outDir, 'robots.txt', 'Content-Signal: ai-train=no, search=yes, ai-input=yes\n', '');
	assertOnlyFailure(outDir, 'artifacts:robots', /Content-Signal.*missing/i);
});

test('fails when the approved Content-Signal appears only in a comment', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'robots.txt',
		'Content-Signal: ai-train=no, search=yes, ai-input=yes',
		'# Content-Signal: ai-train=no, search=yes, ai-input=yes',
	);
	assertOnlyFailure(outDir, 'artifacts:robots', /active wildcard.*Content-Signal.*missing/i);
});

test('fails when the wildcard group disallows the site root', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'robots.txt',
		'User-agent: *\nContent-Signal: ai-train=no, search=yes, ai-input=yes\nAllow: /',
		'User-agent: *\nContent-Signal: ai-train=no, search=yes, ai-input=yes\nDisallow: /',
	);
	assertOnlyFailure(outDir, 'artifacts:robots', /wildcard.*root.*blocked/i);
});

test('fails when OAI-SearchBot is explicitly blocked', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'robots.txt',
		'User-agent: OAI-SearchBot\nAllow: /',
		'User-agent: OAI-SearchBot\nDisallow: /',
	);
	assertOnlyFailure(outDir, 'artifacts:robots', /OAI-SearchBot.*root.*blocked/i);
});

test('fails robots.txt without the canonical sitemap declaration', () => {
	const outDir = copyFixture();
	replace(outDir, 'robots.txt', 'Sitemap: https://gdantas.com.br/sitemap.xml\n', '');
	assertOnlyFailure(outDir, 'artifacts:robots', /Sitemap.*missing/i);
});

test('fails an Agent Skills index with an invalid discovery schema', () => {
	const outDir = copyFixture();
	replace(outDir, '.well-known/agent-skills/index.json', '/0.2.0/', '/0.1.0/');
	assertOnlyFailure(outDir, 'artifacts:agent-skills', /schema.*0\.2\.0/i);
});

test('fails an Agent Skills digest that does not match the published raw bytes', () => {
	const outDir = copyFixture();
	replace(
		outDir,
		'.well-known/agent-skills/exploring-gdantas/SKILL.md',
		'specific page',
		'canonical page',
	);
	assertOnlyFailure(outDir, 'artifacts:agent-skills', /digest.*does not match/i);
});
