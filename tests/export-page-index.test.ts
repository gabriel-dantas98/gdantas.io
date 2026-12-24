import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, test } from 'node:test';
import {
	ensureExportPageIndexFiles,
	findPageIndexCollisions,
} from '../scripts/ensure-export-page-index';

function writeFile(filePath: string, contents = '<html></html>') {
	fs.mkdirSync(path.dirname(filePath), { recursive: true });
	fs.writeFileSync(filePath, contents);
}

describe('ensureExportPageIndexFiles', () => {
	test('copies page HTML into directories that shadow the same route', () => {
		const root = fs.mkdtempSync(path.join(os.tmpdir(), 'out-'));
		writeFile(path.join(root, 'projects.html'), '<html>projects</html>');
		writeFile(path.join(root, 'projects', 'kubeaquarium', 'preview.mp4'), 'bin');
		writeFile(path.join(root, 'en', 'talks.html'), '<html>en-talks</html>');
		writeFile(path.join(root, 'en', 'talks', 'slug.html'), '<html>talk</html>');

		const collisions = findPageIndexCollisions(root);
		assert.deepEqual(collisions.sort(), ['en/talks', 'projects']);

		const fixed = ensureExportPageIndexFiles(root);
		assert.deepEqual(fixed.sort(), ['en/talks', 'projects']);
		assert.equal(
			fs.readFileSync(path.join(root, 'projects', 'index.html'), 'utf8'),
			'<html>projects</html>',
		);
		assert.equal(
			fs.readFileSync(path.join(root, 'en', 'talks', 'index.html'), 'utf8'),
			'<html>en-talks</html>',
		);
	});

});