import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';

import { CV_PROFILES } from '~/lib/cv';
import { CV_DOCUMENT_SECTIONS, renderCvDocument } from '~/lib/cv-document';

// Lê os PDFs publicados como um ATS leria. Precisa do poppler: no macOS,
// `brew install poppler`; no CI, o workflow instala poppler-utils.
function poppler(command: string, ...args: string[]) {
	return execFileSync(command, args, { encoding: 'utf8' });
}

/** Tira o que varia na extração: quebra de linha, hífen e marcador de lista. */
function compact(value: string) {
	return value.replace(/[\s\-•\f]/g, '');
}

function documentText(html: string) {
	return html
		.replace(/^[\s\S]*<body>/, '')
		.replace(/<[^>]+>/g, '')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');
}

const SECTION_ORDER = [
	'summary',
	'experience',
	'education',
	'skills',
	'certifications',
	'languages',
	'talks',
] as const;

for (const locale of ['pt', 'en'] as const) {
	const profile = CV_PROFILES[locale];
	const file = path.join('public', profile.links.pdf.href);
	const text = poppler('pdftotext', file, '-');
	const lines = text
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);

	const assertFollowedBy = (title: string, parts: string[]) => {
		const candidates = lines.flatMap((line, index) =>
			line === title ? [lines[index + 1]] : [],
		);
		assert.ok(
			candidates.some((next) => parts.every((part) => next?.includes(part))),
			`"${title}" deveria vir logo antes de "${parts.join(' | ')}"; veio: ${candidates}`,
		);
	};

	test(`${file} está em dia com lib/cv.ts (senão, rode yarn cv:pdf)`, () => {
		assert.equal(compact(text), compact(documentText(renderCvDocument(locale))));
	});

	test(`${file} traz as seções na ordem, cada título sozinho na linha`, () => {
		const positions = SECTION_ORDER.map((key) =>
			lines.indexOf(CV_DOCUMENT_SECTIONS[locale][key]),
		);
		assert.ok(!positions.includes(-1), `seção ausente: ${positions}`);
		assert.deepEqual(
			positions,
			[...positions].sort((a, b) => a - b),
		);
	});

	test(`${file} mantém cargo, empresa e período juntos`, () => {
		for (const company of profile.experience)
			for (const role of company.roles)
				assertFollowedBy(role.title, [company.name, role.period]);
	});

	test(`${file} mantém curso, escola e período juntos`, () => {
		for (const edu of profile.education)
			assertFollowedBy(edu.degree, [edu.school, edu.period]);
	});

	test(`${file} não tem emoji nem duração que envelhece`, () => {
		assert.doesNotMatch(text, /\p{Extended_Pictographic}/u);
		assert.doesNotMatch(text, /\d+ (meses|months)/);
	});

	test(`${file} tem uma página, tags, links e texto sem fonte Type 3`, () => {
		const info = poppler('pdfinfo', file);
		assert.match(info, /^Tagged:\s+yes$/m);
		assert.match(info, /^Pages:\s+1$/m);
		assert.doesNotMatch(poppler('pdffonts', file), /Type 3/);
		const urls = poppler('pdfinfo', '-url', file);
		for (const { href } of profile.contacts) assert.ok(urls.includes(href), href);
	});
}
