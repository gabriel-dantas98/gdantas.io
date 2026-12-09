// Helm (sre) · a cabeça é um leme: aro azul-marinho, raios e manoplas douradas, cubo central
// dourado com o visor ciano. Corpo azul-marinho com detalhes dourados. Cores da sprite do Elenco.
//
// O leme é um osso próprio (wheel): aro, raios e manoplas giram juntos; o cubo central com o visor
// fica no osso da cabeça e não gira, então o olhar continua parado enquanto o leme roda.
import { cube, humanoid, eyelid, paintAgent, baseAnimations, poses, chamfer, SIDES, REST } from '../lib/rig.mjs';

const C = {
	navy: ['#5e6aaf', '#1e238c', '#111461', '#12143a'],
	gold: ['#ffe27a', '#f7d434', '#dfab21', '#8a630e'],
	deep: ['#3b4a76', '#1a1f5e', '#12143a', '#0a0910'],
	cyan: ['#a8f6ff', '#2ad2f0', '#0aa8b8', '#087080'],
	glint: '#9090d5',
};

const HUB_Y = 20; // centro do leme
const visor = cube('visor', [-1.5, 19, -2.5], [1.5, 21, -1.5], [24, 0], 'visor');
const lid = eyelid(visor, [24, 3]);

// Peças do leme, todas desenhadas uma vez no atlas e repetidas girando em volta do centro.
const around = (n, r, fn) => Array.from({ length: n }, (_, i) => {
	const a = (i * 360) / n;
	const [cx, cy] = [r * Math.cos((a * Math.PI) / 180), HUB_Y + r * Math.sin((a * Math.PI) / 180)].map((v) => +v.toFixed(3));
	return fn(i, a, cx, cy);
});
const ring = around(8, 5, (i, a, cx, cy) =>
	// segmento do aro: barra 5×1×2 tangente ao círculo
	cube(`ring_${i}`, [cx - 2.5, cy - 0.5, -1], [cx + 2.5, cy + 0.5, 1], [0, 8], 'ring', { rot: [0, 0, a + 90], origin: [cx, cy, 0] }));
// 4 barras atravessando o centro, a cada 45°, fazem os 8 raios.
const spokes = [0, 1, 2, 3].map((i) => cube(`spoke_${i}`, [-6.5, HUB_Y - 0.5, -0.5], [6.5, HUB_Y + 0.5, 0.5], [0, 11], 'spoke', { rot: [0, 0, i * 45], origin: [0, HUB_Y, 0] }));
const knobs = around(8, 7.5, (i, a, cx, cy) => cube(`knob_${i}`, [cx - 1, cy - 1, -1], [cx + 1, cy + 1, 1], [16, 0], 'knob', { rot: [0, 0, a], origin: [cx, cy, 0] }));

const bones = [
	...humanoid(),
	{
		name: 'head', parent: 'body', pivot: [0, 14, 0],
		cubes: [cube('hub', [-2.5, 17.5, -1.5], [2.5, 22.5, 1.5], [0, 0], 'hub'), visor],
	},
	{ name: 'wheel', parent: 'head', pivot: [0, HUB_Y, 0], cubes: [...ring, ...spokes, ...knobs] },
	lid.bone,
];

const ramps = {
	leg: C.navy, boot: C.navy, waist: C.deep, torso: C.navy, shoulder: C.navy, arm: C.deep, hand: C.navy,
	hub: C.gold, visor: C.cyan, eyelid: C.gold, ring: C.navy, spoke: C.gold, knob: C.gold,
};

const decor = {
	hub: (tex, c) => chamfer(tex, c, SIDES, C.gold[3]),
	torso(tex, c) {
		// Gola dourada e o emblema trapézio do peito.
		tex.face(c, 'north', (x, y, w) => {
			if (y === 0) return x >= 1 && x <= w - 2 ? C.gold[1] : C.gold[2];
			if (y === 3 && x >= 2 && x <= 5) return C.gold[1];
			if (y === 4 && x >= 3 && x <= 4) return C.gold[2];
			return null;
		});
		tex.face(c, 'south', (x, y) => (y === 0 ? C.gold[2] : null));
	},
	waist: (tex, c) => tex.face(c, 'north', (x, y) => (y === 0 ? C.gold[2] : x >= 2 && x <= 3 ? C.gold[1] : null)),
	shoulder: (tex, c) => { for (const f of SIDES) tex.face(c, f, (x, y, w, h) => (y === h - 1 ? C.gold[2] : null)); }, // friso dourado
	boot: (tex, c) => { for (const f of SIDES) tex.face(c, f, (x, y) => (y === 0 ? C.gold[1] : null)); },
	knob: (tex, c) => tex.face(c, 'north', (x, y) => (x === 0 && y === 0 ? C.gold[0] : null)),
};

const paint = (tex, cubes) => paintAgent(tex, cubes, ramps, decor, { glint: C.glint, sole: C.deep[3] });

const animations = [
	// SRE calmo: respiração lenta e balanço curto.
	...baseAnimations({ T: 3.0, blink: { length: 4.2, at: 3.9, z: lid.z }, sway: 0.7 }),
	{
		// Leme: segura um leme imaginário com as duas mãos e a cabeça gira uma volta inteira,
		// devagar no começo e no fim.
		name: 'quirk_steer',
		label: 'girar o leme',
		length: 2.6,
		loop: false,
		tracks: [
			{ bone: 'wheel', channel: 'rotation', ...poses([[0, REST], [0.3, [0, 0, 20]], [2.1, [0, 0, -360]], [2.6, [0, 0, -360]]]) },
			{ bone: 'arm_r', channel: 'rotation', ...poses([[0, REST], [0.4, [55, 20, 0]], [1.0, [65, 20, -15]], [1.6, [50, 20, 15]], [2.1, [55, 20, 0]], [2.6, REST]]) },
			{ bone: 'arm_l', channel: 'rotation', ...poses([[0, REST], [0.4, [55, -20, 0]], [1.0, [50, -20, -15]], [1.6, [65, -20, 15]], [2.1, [55, -20, 0]], [2.6, REST]]) },
			{ bone: 'arm_r', channel: 'position', ...poses([[0, REST], [0.4, [-1, 0.5, -2]], [2.1, [-1, 0.5, -2]], [2.6, REST]]) },
			{ bone: 'arm_l', channel: 'position', ...poses([[0, REST], [0.4, [1, 0.5, -2]], [2.1, [1, 0.5, -2]], [2.6, REST]]) },
		],
	},
	{
		// Acenar: braço direito lá em cima, três balanços, e a cabeça inclina pro lado do aceno.
		name: 'quirk_wave',
		label: 'acenar',
		length: 2.4,
		loop: false,
		tracks: [
			{ bone: 'arm_r', channel: 'rotation', ...poses([[0, REST], [0.4, [0, 0, 125]], [0.65, [0, 0, 100]], [0.9, [0, 0, 128]], [1.15, [0, 0, 100]], [1.4, [0, 0, 128]], [1.65, [0, 0, 110]], [2.4, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.4, [0, -8, -8]], [1.65, [0, -8, -8]], [2.4, REST]]) },
		],
	},
];

export default {
	name: 'helm',
	order: 4,
	label: 'Helm',
	role: 'sre',
	blurb: 'o SRE. A cabeça é o leme; quando aperta, ele gira.',
	texture: { w: 64, h: 64 },
	bones,
	paint,
	animations,
};
