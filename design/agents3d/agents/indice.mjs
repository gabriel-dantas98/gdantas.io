// Índice · o catálogo ambulante. Fichas com abas no capacete, crachá na mão.
import { ARM, REST, SIDES, baseAnimations, chamfer, cube, eyelid, humanoid, paintAgent, poses } from '../lib/rig.mjs';

const jade = ['#88ffe0', '#13cf99', '#008463', '#06493f'];
const teal = ['#5e958f', '#235855', '#123938', '#092323'];
const mint = ['#fcffed', '#bdffd8', '#80eacd', '#35b59b'];
const gold = ['#fff8bb', '#ffd167', '#dc8936', '#934627'];
const visor = cube('visor', [-3, 17, -5], [3, 19, -4], [8, 27], 'visor');
const lid = eyelid(visor, [8, 30]);

const bones = [
	...humanoid({ props: { l: [cube('badge', [-8, 4, -2.5], [-4, 9, -1.5], [24, 27], 'badge')] } }),
	{
		name: 'head', parent: 'body', pivot: [0, 14, 0],
		cubes: [
			cube('case', [-5, 14, -4], [5, 22, 4], [0, 0], 'head'),
			cube('front_tab', [0, 22, -4], [4, 24, -2], [34, 27], 'head_tab'),
			cube('card', [-4, 22, -2], [4, 23, 2], [0, 34], 'card'),
			cube('rear_tab', [-4, 22, 2], [0, 25, 4], [46, 27], 'tab'),
			cube('ear_r', [5, 16, -1], [6, 20, 2], [24, 34], 'ear'),
			cube('ear_l', [-6, 16, -1], [-5, 20, 2], [24, 34], 'ear'),
			visor,
		],
	},
	lid.bone,
];

const ramps = {
	leg: teal, boot: jade, waist: teal, torso: teal, shoulder: jade, hand: jade, arm: teal,
	head: jade, head_tab: jade, visor: mint, eyelid: teal, badge: mint, ear: teal, card: mint, tab: gold,
};

const decor = {
	head(tex, c) {
		chamfer(tex, c, SIDES, jade[3]);
		tex.face(c, 'north', (x, y) => {
			if (x > 0 && x < 9 && y >= 2 && y <= 5) return teal[3];
			if (y === 6 && (x === 2 || x === 7)) return gold[1];
			return null;
		});
	},
	visor(tex, c) {
		tex.face(c, 'north', (x) => x === 2 || x === 3 ? teal[3] : mint[0]);
	},
	torso(tex, c) {
		// Árvore do catálogo: um nó pai e duas folhas.
		tex.face(c, 'north', (x, y) => {
			if (y === 1 && (x === 3 || x === 4)) return gold[1];
			if ((y === 3 && x >= 1 && x <= 6) || (y === 2 && x === 3)) return jade[1];
			if (y === 4 && (x === 1 || x === 6)) return mint[0];
			return null;
		});
	},
	badge(tex, c) {
		tex.face(c, 'north', (x, y) => {
			if (y === 0) return gold[1];
			if ((y === 2 && (x === 1 || x === 2)) || y === 3) return teal[2];
			return null;
		});
	},
};

const { raiseL } = ARM;
const animations = [
	...baseAnimations({ T: 2.8, blink: { length: 4, at: 3.5, z: lid.z } }),
	{
		name: 'quirk_lookup', label: 'consultar o catálogo', length: 2, loop: false,
		tracks: [
			{ bone: 'arm_l', channel: 'position', ...poses([[0, REST], [0.4, raiseL.pos], [1.6, raiseL.pos], [2, REST]]) },
			{ bone: 'arm_l', channel: 'rotation', ...poses([[0, REST], [0.4, raiseL.rot], [1.6, raiseL.rot], [2, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.4, [-18, 12, 0]], [0.9, [-18, 4, 0]], [1.3, [0, -30, 4]], [2, REST]]) },
		],
	},
	{
		name: 'quirk_register', label: 'registrar o serviço', length: 1.5, loop: false,
		tracks: [
			{ bone: 'arm_r', channel: 'rotation', ...poses([[0, REST], [0.4, [68, 0, 12]], [0.6, [35, 0, 12]], [0.8, [65, 0, 12]], [1.5, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.4, [4, -10, 0]], [0.65, [-15, -10, 0]], [1.5, REST]]) },
		],
	},
];

export default {
	name: 'indice', order: 6, label: 'Índice', role: 'developer-portal',
	blurb: 'o catálogo de serviços. Registra o deploy e procura o time responsável quando o pager toca.',
	texture: { w: 64, h: 64 }, bones, animations,
	paint: (tex, cubes) => paintAgent(tex, cubes, ramps, decor),
};
