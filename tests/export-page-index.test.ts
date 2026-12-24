import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	ensureExportPageIndexFiles,
	listExportPageRoutes,
} from '../scripts/ensure-export-page-index';

function writeFile(filePath: string, contents = '<html></html>') {
	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, contents);
}

function rmrf(dir: string) {
	fs.rmSync(dir, { recursive: true, force: true });
}

describe('ensureExportPageIndexFiles', () => {
	test('creates index.html for a page without a pre-existing route directory', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
		try {
			writeFile(path.join(root, 'about.html'), '<html>about</html>');

			const fixed = ensureExportPageIndexFiles(root);
			assert.deepEqual(fixed, ['about']);
			assert.equal(fs.readFileSync(path.join(root, 'about', 'index.html'), 'utf8'), '<html>about</html>');
		} finally {
			rmrf(root);
		}
	});

	test('creates index.html when a static asset directory already exists', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
		try {
			writeFile(path.join(root, 'projects.html'), '<html>projects</html>');
			writeFile(path.join(root, 'projects', 'kubeaquarium', 'preview.mp4'), 'bin');

			const fixed = ensureExportPageIndexFiles(root);
			assert.deepEqual(fixed, ['projects']);
			assert.equal(
				fs.readFileSync(path.join(root, 'projects', 'index.html'), 'utf8'),
				'<html>projects</html>',
			);
		} finally {
			rmrf(root);
		}
	});

	test('does not overwrite a pre-existing index.html', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
		try {
			writeFile(path.join(root, 'talks.html'), '<html>new</html>');
			writeFile(path.join(root, 'talks', 'index.html'), '<html>old</html>');

			const fixed = ensureExportPageIndexFiles(root);
			assert.deepEqual(fixed, []);
			assert.equal(fs.readFileSync(path.join(root, 'talks', 'index.html'), 'utf8'), '<html>old</html>');
		} finally {
			rmrf(root);
		}
	});

	test('is idempotent on a second run', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
		try {
			writeFile(path.join(root, 'go.html'), '<html>go</html>');
			writeFile(path.join(root, 'go', 'gh.html'), '<html>gh</html>');

			const first = ensureExportPageIndexFiles(root).sort();
			const second = ensureExportPageIndexFiles(root);

			assert.deepEqual(first, ['go', 'go/gh']);
			assert.deepEqual(second, []);
		} finally {
			rmrf(root);
		}
	});

	test('ignores root index.html and 404.html', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
		try {
			writeFile(path.join(root, 'index.html'), '<html>home</html>');
			writeFile(path.join(root, '404.html'), '<html>404</html>');
			writeFile(path.join(root, 'cv.html'), '<html>cv</html>');

			assert.deepEqual(listExportPageRoutes(root), ['cv']);

			const fixed = ensureExportPageIndexFiles(root);
			assert.deepEqual(fixed, ['cv']);
			assert.equal(fs.existsSync(path.join(root, 'index', 'index.html')), false);
			assert.equal(fs.existsSync(path.join(root, '404', 'index.html')), false);
		} finally {
			rmrf(root);
		}
	});

	test('skips _next and nested export pages', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
		try {
			writeFile(path.join(root, '_next', 'static', 'x.html'), '<html>x</html>');
			writeFile(path.join(root, 'en', 'talks.html'), '<html>en-talks</html>');
			writeFile(path.join(root, 'en', 'talks', 'slug.html'), '<html>slug</html>');

			assert.deepEqual(listExportPageRoutes(root).sort(), ['en/talks', 'en/talks/slug']);

			const fixed = ensureExportPageIndexFiles(root).sort();
			assert.deepEqual(fixed, ['en/talks', 'en/talks/slug']);
		} finally {
			rmrf(root);
		}
	});
});