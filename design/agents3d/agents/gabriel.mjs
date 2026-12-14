// Gabriel · 32 px por bloco, pra desenhar o aro dos óculos, a barba e o notebook.
import { cube, poses, REST } from '../lib/rig.mjs';
import { size } from '../lib/cube.mjs';

const skin = ['#f4b27e', '#cd804e', '#aa5938', '#793828'];
const hair = ['#302831', '#19171c', '#100f13', '#09090e'];
const shirt = ['#36353f', '#1c1b22', '#141419', '#0c0c11'];
const jeans = ['#394d77', '#213560', '#152446', '#101834'];
const white = ['#fffdf2', '#ede9dd', '#bdbbbc', '#85828c'];
const glass = ['#f6ffff', '#b7e3f6', '#80b6d3', '#4684a0'];
const metal = ['#e3e5e7', '#989ba3', '#626771', '#41434c'];
const gold = ['#fffbc1', '#ffda59', '#e4a62a', '#b4710e'];

// Empacota as peças por fileira no atlas do Blockbench.
let u = 0, v = 0, row = 0;
function part(name, from, to, ramp, extra) {
	const c = cube(name, from, to, [0, 0], name, extra);
	const [w, h, d] = size(c);
	const width = 2 * (w + d);
	if (u + width > 128) {
		v += row;
		u = row = 0;
	}
	c.uv = [u, v];
	u += width;
	row = Math.max(row, h + d);
	c.ramp = ramp;
	return c;
}

const head = [
	part('face', [-7, 32, -6], [7, 46, 6], skin),
	part('cabelo', [-7.2, 45, -6.2], [7.2, 48, 6.2], hair),
	part('topete', [-6, 48, -5], [5, 49, 5], hair),
	part('nuca', [-7.1, 37, 4], [7.1, 45, 6.1], hair),
	part('queixo', [-4.5, 31, -6.1], [4.5, 32, -1], hair),
	part('nariz', [-1, 36, -7.1], [1, 38, -6], skin),
	part('ponte', [-1, 39, -7.45], [1, 40, -6.6], hair),
];
for (const side of [1, -1]) {
	const x = side * 4;
	head.push(
		part('orelha' + side, [side * 7 - 1, 36, -1], [side * 7 + 1, 40, 2], skin),
		part('haste' + side, [side * 7 - 0.4, 39, -7], [side * 7 + 0.4, 40, 1], hair),
		part('aro' + side, [x - 3.5, 37, -7.35], [x + 3.5, 42, -6], hair),
		part('aroVertical' + side, [x - 2.5, 36, -7.35], [x + 2.5, 43, -6], hair),
		part('lente' + side, [x - 2.5, 37, -7.6], [x + 2.5, 42, -7.35], glass),
	);
}

function leg(side) {
	const x = side * 3.2;
	return {
		name: side > 0 ? 'leg_r' : 'leg_l', parent: 'root', pivot: [x, 16, 0],
		cubes: [
			part('jeans' + side, [x - 2.8, 3, -2.5], [x + 2.8, 17, 2.5], jeans),
			part('tenis' + side, [x - 3, 1, -5], [x + 3, 4, 3], white),
			part('sola' + side, [x - 3, 0, -5.2], [x + 3, 1, 3], white),
		],
	};
}

const bones = [
	{ name: 'root', pivot: REST, cubes: [] },
	leg(1), leg(-1),
	{ name: 'body', parent: 'root', pivot: [0, 16, 0], cubes: [
		part('camiseta', [-6, 16, -3.5], [6, 30, 3.5], shirt),
		part('gola', [-3.5, 29.8, -3], [3.5, 30.5, 3], hair),
		part('pescoco', [-3, 30, -2.5], [3, 33, 2.5], skin),
	]},
	{ name: 'head', parent: 'body', pivot: [0, 32, 0], cubes: head },
	{ name: 'brilho', parent: 'head', pivot: [6, 42, -8], cubes: [
		part('reflexoV', [5.5, 39.5, -8.1], [6.5, 44.5, -7.9], gold),
		part('reflexoH', [4.5, 41.5, -8.2], [7.5, 42.5, -8], gold),
		part('ponto', [5.5, 41.5, -8.3], [6.5, 42.5, -8.2], white),
	]},
	{ name: 'arm_r', parent: 'body', pivot: [7.5, 28, 0], cubes: [
		part('mangaR', [5.8, 24, -2.6], [10, 29, 2.6], shirt),
		part('bracoR', [6.3, 21, -2], [9.7, 24, 2], skin),
	]},
	{ name: 'elbow', parent: 'arm_r', pivot: [8, 21.5, 0], cubes: [
		part('antebraco', [6.4, 16, -1.9], [9.6, 22, 1.9], skin),
		part('mao', [6.3, 13, -2], [9.7, 16, 1.8], skin),
		part('polegar', [6, 14, -2.6], [7.3, 16, -1.8], skin),
	]},
	{ name: 'arm_l', parent: 'body', pivot: [-8, 28, 0], cubes: [
		part('mangaL', [-10.5, 24, -2.6], [-5.8, 29, 2.6], shirt),
		part('bracoL', [-10, 19, -2], [-6.6, 24, 2], skin),
		part('notebook', [-9, 15, -5.3], [1, 23, -4], metal),
		part('antebracoL', [-10, 16, -7], [-7, 20, 0], skin),
		part('relogio', [-10.1, 16, -7.2], [-7, 20, -5.4], hair),
		part('pulso', [-8, 16, -7.3], [-4, 19, -5.4], skin),
		part('dedos', [-5, 16, -7], [-3, 18, -5.3], skin),
	]},
];

function paint(tex, cubes) {
	for (const c of cubes) {
		tex.shade(c, c.ramp);
		if (c.name === 'face') {
			tex.face(c, 'north', (x, y) => {
				const edge = Math.min(x, 13 - x);
				if (y <= 2 - edge || y >= 12 || (edge === 0 && y > 6) || (edge === 1 && y >= 10)) return hair[1];
				if (y === 10 && edge >= 4) return hair[0];
				if (y === 11 && edge >= 5) return skin[3];
				return null;
			});
			for (const f of ['east', 'west']) tex.face(c, f, (x, y) => {
				const z = f === 'east' ? 11 - x : x;
				if (y < 3 || (z > 4 && y < 5) || (z > 8 && y < 8)) return hair[1];
				if (z < 5 && y >= 7 + z) return hair[1];
				return null;
			});
		}
		if (c.name.startsWith('lente')) tex.face(c, 'north', (x, y) => {
			if ((x === 0 || x === 4) && (y === 0 || y === 4)) return hair[2];
			return x + y === 3 || x + y === 4 ? glass[0] : glass[y < 4 ? 1 : 2];
		});
		if (c.name === 'notebook') tex.face(c, 'north', (x, y) => {
			if (y === 0 || x === 0) return metal[0];
			if ((x === 4 || x === 5) && (y === 3 || y === 4)) return white[0];
			return metal[2];
		});
		if (c.name.startsWith('tenis')) tex.face(c, 'up', (x, y) => y === 1 ? white[2] : null);
	}
}

const rotation = (bone, keys) => ({ bone, channel: 'rotation', ...poses(keys) });
const animations = [
	{ name: 'idle', length: 3, tracks: [
		{ bone: 'body', channel: 'position', fn: t => [0, 0.3 * Math.cos(t * 2 * Math.PI / 3), 0] },
	]},
	{ name: 'sway', length: 3, tracks: [
		rotation('head', [[0, REST], [1.5, [2, 5, -2]], [3, REST]]),
		rotation('arm_r', [[0, REST], [1.5, [4, 0, 2]], [3, REST]]),
	]},
	{ name: 'blink', length: 3, tracks: [
		{ bone: 'brilho', channel: 'scale', ...poses([[0, REST], [0.35, [1, 1, 1]], [0.65, REST], [3, REST]]) },
	]},
	{ name: 'quirk_wave', label: 'acenar', length: 2, loop: false, tracks: [
		rotation('arm_r', [[0, REST], [0.5, [25, 0, 92]], [1.5, [25, 0, 92]], [2, REST]]),
		rotation('elbow', [[0, REST], [0.5, [0, 0, 84]], [0.8, [0, 0, 56]], [1.1, [0, 0, 96]], [1.4, [0, 0, 58]], [2, REST]]),
		rotation('head', [[0, REST], [0.6, [0, 8, 7]], [1.5, [0, 8, 7]], [2, REST]]),
	]},
	{ name: 'quirk_ack', label: 'confirmar o chamado', length: 2, loop: false, tracks: [
		rotation('head', [[0, REST], [0.6, [0, -18, 0]], [1, [-15, -18, 0]], [1.4, [3, -18, 0]], [2, REST]]),
		rotation('arm_r', [[0, REST], [0.65, [28, 0, 20]], [1.5, [28, 0, 20]], [2, REST]]),
		rotation('elbow', [[0, REST], [0.65, [85, 0, -30]], [1.5, [85, 0, -30]], [2, REST]]),
	]},
];

export default {
	name: 'gabriel', order: 7, label: 'Gabriel', role: 'platform-engineer',
	blurb: 'o operador. Notebook debaixo do braço e de olho nos alertas do Índice.',
	texture: { w: 128, h: 128 }, scale: 0.54, bones, animations, paint,
};
