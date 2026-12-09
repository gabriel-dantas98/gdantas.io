// Pintura pixel art no atlas 64×64. Cada material é uma rampa de 4 tons [luz, base, meio, sombra]
// e cada face ganha o sombreamento "de bloco": topo claro, fileira de baixo escura, base no meio.
import { faceRects, FACES } from './cube.mjs';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export class Atlas {
	constructor(w, h) {
		this.w = w;
		this.h = h;
		this.px = new Uint8Array(w * h * 4); // transparente onde não há cubo
	}
	set(x, y, color) {
		if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
		const [r, g, b] = hex(color);
		this.px.set([r, g, b, 255], (y * this.w + x) * 4);
	}
	// Pinta uma face do cubo: fn(x, y, fw, fh) → cor (ou null pra deixar como está).
	face(cube, name, fn) {
		const [fx, fy, fw, fh] = faceRects(cube)[name];
		for (let y = 0; y < fh; y++)
			for (let x = 0; x < fw; x++) {
				const c = fn(x, y, fw, fh);
				if (c) this.set(fx + x, fy + y, c);
			}
	}
	// Sombreamento base de um cubo inteiro com a rampa do material.
	shade(cube, [hi, base, mid, dark]) {
		for (const name of FACES) {
			if (name === 'up') this.face(cube, name, (x, y, w, h) => (x === 0 || y === h - 1 ? base : hi));
			else if (name === 'down') this.face(cube, name, () => dark);
			else
				this.face(cube, name, (x, y, w, h) => {
					if (h === 1) return base;
					if (y === 0) return hi;
					if (y === h - 1) return mid;
					if (h >= 6 && y === h - 2 && (x + y) % 2) return mid; // dither na transição
					return base;
				});
		}
	}
}
