// Jerônimo (sao-jeronimo) · o que lembra. A cabeça é um livro aberto em pé, páginas pra frente,
// sobre um rosto creme com fenda escura dos olhos. Corpo creme com frisos dourados e emblema azul
// no peito; carrega um livrinho na mão. Cores tiradas da sprite do Elenco.
//
// Cada página é um osso (page_l, page_r) com a dobradiça no meio: no quirk ele folheia.
import { cube, humanoid, eyelid, paintAgent, baseAnimations, poses, chamfer, SIDES, REST, ARM } from '../lib/rig.mjs';

const C = {
	cream: ['#fffaf0', '#f8f0d6', '#eadcbe', '#d5bd9b'],
	gold: ['#f5c742', '#e9af31', '#d29525', '#af7521'],
	brown: ['#b49e80', '#876942', '#6f4925', '#3b2c2b'],
	eye: ['#3a3446', '#1d1826', '#0f0c13', '#07060a'],
	ink: '#b49e80',
	navy: '#2b3a6f',
	glint: '#ffffff',
};

const visor = cube('visor', [-3, 16, -4.5], [3, 18, -3.5], [24, 27], 'visor');
const lid = eyelid(visor, [24, 30]);

// Página: 7×6×1, dobradiça em x=0. Em repouso abre em V pra frente (bordas 20° à frente da lombada).
const page = (side) => {
	const s = side === 'r' ? 1 : -1;
	const [x0, x1] = s > 0 ? [0, 7] : [-7, 0];
	return {
		name: `page_${side}`, parent: 'head', pivot: [0, 22, 0],
		cubes: [cube(`page_${side}`, [x0, 19, -0.5], [x1, 25, 0.5], [8, 27], 'page', { rot: [0, 20 * s, 0], origin: [0, 22, 0] })],
	};
};

const bones = [
	...humanoid({ props: { l: [cube('handbook', [-7, 4.5, -3.5], [-5, 7.5, -1.5], [38, 27], 'handbook')] } }),
	{
		name: 'head', parent: 'body', pivot: [0, 14, 0],
		cubes: [
			cube('face', [-4, 14, -3.5], [4, 20, 3.5], [0, 0], 'head'),
			cube('spine', [-0.5, 19, -0.5], [0.5, 25, 0.5], [46, 27], 'spine'),
			visor,
		],
	},
	page('l'),
	page('r'),
	lid.bone,
];

const ramps = {
	leg: C.cream, boot: C.cream, waist: C.gold, torso: C.cream, shoulder: C.cream, arm: C.gold, hand: C.cream,
	head: C.cream, visor: C.eye, eyelid: C.cream, page: C.cream, spine: C.gold, handbook: C.brown,
};

const decor = {
	head(tex, c) {
		// Faixa dourada no topo e a fenda escura dos olhos.
		tex.face(c, 'north', (x, y, w) => (y === 0 ? C.gold[1] : y >= 1 && y <= 4 && x >= 0 && x <= w - 1 && (y === 1 || y === 4) ? C.gold[2] : null));
		for (const f of ['east', 'west', 'south']) tex.face(c, f, (x, y) => (y === 0 ? C.gold[1] : null));
		chamfer(tex, c, SIDES, C.cream[3]);
	},
	visor: (tex, c) => tex.face(c, 'north', (x, y, w) => ((x === 1 || x === w - 2) && y === 0 ? C.cream[0] : x === 2 || x === 3 ? C.eye[3] : null)), // dois olhinhos
	page(tex, c) {
		// Frente: papel com linhas de texto. Costas: capa dourada.
		tex.face(c, 'north', (x, y, w, h) => (y === 0 || y === h - 1 ? C.cream[2] : y % 2 === 1 && x >= 1 && x <= w - 2 && (x + y) % 5 ? C.ink : C.cream[0]));
		tex.face(c, 'south', (x, y, w, h) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? C.gold[2] : C.gold[1]));
		tex.face(c, 'up', () => C.cream[1]);
	},
	torso(tex, c) {
		tex.face(c, 'north', (x, y, w) => {
			if (y === 0) return C.gold[1]; // gola
			if (y === 2 && x >= 2 && x <= 5) return x === 3 ? C.gold[0] : C.navy; // emblema
			if (x === 0 || x === w - 1) return C.gold[2];
			return null;
		});
	},
	shoulder: (tex, c) => { for (const f of SIDES) tex.face(c, f, (x, y, w, h) => (y === h - 1 ? C.gold[1] : null)); },
	boot: (tex, c) => { for (const f of SIDES) tex.face(c, f, (x, y) => (y === 0 ? C.gold[1] : null)); },
	handbook: (tex, c) => { for (const f of SIDES) tex.face(c, f, (x, y, w, h) => (y === 1 ? C.gold[1] : null)); },
};

const paint = (tex, cubes) => paintAgent(tex, cubes, ramps, decor, { glint: C.glint, sole: C.gold[3], lidLine: C.eye[2] });

const { raiseL } = ARM;
const flip = (t0) => [[t0, REST], [t0 + 0.35, [0, 140, 0]], [t0 + 0.7, REST]];
const animations = [
	// O mais velho do elenco: respiração mais lenta de todas.
	...baseAnimations({ T: 3.2, blink: { length: 4.6, at: 4.2, z: lid.z } }),
	{
		// Ler: ergue o livrinho, inclina a cabeça pra ele e a página da direita vira duas vezes.
		name: 'quirk_read',
		label: 'ler',
		length: 3.0,
		loop: false,
		tracks: [
			{ bone: 'arm_l', channel: 'position', ...poses([[0, REST], [0.5, raiseL.pos], [2.4, raiseL.pos], [3.0, REST]]) },
			{ bone: 'arm_l', channel: 'rotation', ...poses([[0, REST], [0.5, raiseL.rot], [2.4, raiseL.rot], [3.0, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.55, [-14, 16, -3]], [2.4, [-14, 16, -3]], [3.0, REST]]) },
			{ bone: 'page_r', channel: 'rotation', ...poses([[0, REST], ...flip(0.8), ...flip(1.6).slice(1), [3.0, REST]]) },
		],
	},
	{
		// Eureka: as páginas batem como asas, os braços sobem e ele dá dois pulinhos.
		name: 'quirk_eureka',
		label: 'eureka',
		length: 2.0,
		loop: false,
		tracks: [
			{ bone: 'page_l', channel: 'rotation', ...poses([[0, REST], [0.2, [0, 35, 0]], [0.4, [0, -10, 0]], [0.6, [0, 35, 0]], [0.8, [0, -10, 0]], [1.0, [0, 35, 0]], [1.3, REST], [2.0, REST]]) },
			{ bone: 'page_r', channel: 'rotation', ...poses([[0, REST], [0.2, [0, -35, 0]], [0.4, [0, 10, 0]], [0.6, [0, -35, 0]], [0.8, [0, 10, 0]], [1.0, [0, -35, 0]], [1.3, REST], [2.0, REST]]) },
			{ bone: 'arm_r', channel: 'rotation', ...poses([[0, REST], [0.3, [0, 0, 60]], [1.3, [0, 0, 60]], [1.8, REST], [2.0, REST]]) },
			{ bone: 'arm_l', channel: 'rotation', ...poses([[0, REST], [0.3, [0, 0, -60]], [1.3, [0, 0, -60]], [1.8, REST], [2.0, REST]]) },
			{ bone: 'root', channel: 'position', ...poses([[0, REST], [0.25, [0, 1.2, 0]], [0.5, REST], [0.75, [0, 1.2, 0]], [1.0, REST], [2.0, REST]]) },
		],
	},
];

export default {
	name: 'jeronimo',
	order: 5,
	label: 'Jerônimo',
	role: 'sao-jeronimo',
	blurb: 'o que lembra. Cabeça de livro aberto e um livrinho sempre à mão.',
	texture: { w: 64, h: 64 },
	bones,
	paint,
	animations,
};
