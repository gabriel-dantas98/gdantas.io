// Geometria de um cubo em "box UV", a mesma convenção do Blockbench (e dos modelos de entidade em blocos):
// a textura de um cubo w×h×d começa em uv=[u,v] e ocupa um retângulo de 2(w+d) × (d+h) texels.
//
//            u+d      u+d+w    u+d+2w
//   v     ┌────────┬────────┐
//         │   up   │  down  │
//   v+d ──┼────┬───┴────┬───┴────┬────────┐
//         │east│ north  │  west  │ south  │
//   v+d+h └────┴────────┴────────┴────────┘
//
// Unidade = 1 pixel do modelo (1/16 de bloco). Frente do personagem = north = -Z.
// Cada face é pintada "vista de fora": o pixel (0,0) do retângulo é o canto superior esquerdo de quem olha a face.

export const FACES = ['north', 'south', 'east', 'west', 'up', 'down'];

export function size(c) {
	// Detalhes como estampas podem usar mais texels que o volume em pixels do bloco.
	if (c.uvSize) return c.uvSize;
	return [0, 1, 2].map((i) => Math.max(1, Math.round(c.to[i] - c.from[i])));
}

// Retângulo [x, y, w, h] de cada face no atlas.
export function faceRects(c) {
	const [w, h, d] = size(c);
	const [u, v] = c.uv;
	return {
		up: [u + d, v, w, d],
		down: [u + d + w, v, w, d],
		east: [u, v + d, d, h],
		north: [u + d, v + d, w, h],
		west: [u + d + w, v + d, d, h],
		south: [u + 2 * d + w, v + d, w, h],
	};
}

// Cantos de cada face na ordem TL, TR, BR, BL (vista de fora), casando com o retângulo de faceRects.
export function faceCorners(c) {
	const [x0, y0, z0] = c.from;
	const [x1, y1, z1] = c.to;
	return {
		north: { n: [0, 0, -1], p: [[x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z0]] },
		south: { n: [0, 0, 1], p: [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]] },
		east: { n: [1, 0, 0], p: [[x1, y1, z1], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1]] },
		west: { n: [-1, 0, 0], p: [[x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [x0, y0, z0]] },
		// up/down: o Blockbench vira o retângulo; a borda de baixo do "up" encosta no topo do "north".
		up: { n: [0, 1, 0], p: [[x1, y1, z1], [x0, y1, z1], [x0, y1, z0], [x1, y1, z0]] },
		down: { n: [0, -1, 0], p: [[x1, y0, z0], [x0, y0, z0], [x0, y0, z1], [x1, y0, z1]] },
	};
}

// Rotação de elemento (graus, aplicada X → Y → Z em torno de c.origin), igual ao "rotation" do Blockbench.
export function rotator(c) {
	const r = (c.rot || [0, 0, 0]).map((a) => (a * Math.PI) / 180);
	const o = c.origin || c.from.map((f, i) => (f + c.to[i]) / 2);
	const rot = (v) => {
		let [x, y, z] = v;
		[y, z] = [y * Math.cos(r[0]) - z * Math.sin(r[0]), y * Math.sin(r[0]) + z * Math.cos(r[0])];
		[x, z] = [x * Math.cos(r[1]) + z * Math.sin(r[1]), -x * Math.sin(r[1]) + z * Math.cos(r[1])];
		[x, y] = [x * Math.cos(r[2]) - y * Math.sin(r[2]), x * Math.sin(r[2]) + y * Math.cos(r[2])];
		return [x, y, z];
	};
	return {
		point: (p) => rot(p.map((v, i) => v - o[i])).map((v, i) => v + o[i]),
		normal: rot,
	};
}
