import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { responsive, webp } from '../lib/images';

test('foto local ganha srcset WebP e URL externa fica intacta', () => {
	assert.deepEqual(responsive('/talks/thumbs/a.jpg', '360px'), {
		sizes: '360px',
		srcSet: '/talks/thumbs/a-480.webp 480w, /talks/thumbs/a-960.webp 960w',
		src: '/talks/thumbs/a-960.webp',
	});
	const external = 'https://i.ytimg.com/vi/x/hqdefault.jpg';
	assert.deepEqual(responsive(external, '360px'), { src: external });
});

test('todo JPG de foto e capa tem as variantes geradas', () => {
	for (const dir of ['/photos/events', '/talks/thumbs']) {
		for (const file of readdirSync(path.join('public', dir)).filter((f) => f.endsWith('.jpg'))) {
			for (const width of [480, 960] as const) {
				const variant = webp(`${dir}/${file}`, width);
				assert.ok(existsSync(path.join('public', variant)), `${variant}: rode yarn images:webp`);
			}
		}
	}
});
