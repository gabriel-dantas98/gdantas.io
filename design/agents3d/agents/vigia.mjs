// Vigia (plantonista) · o que investiga. Cabeça de sirene vermelha com a luz em cima, visor ciano,
// ombros azuis, peito prateado com grelha. Caneca de café numa mão, pager no outro pulso.
// Cores tiradas da sprite do Elenco.
import { cube, humanoid, eyelid, paintAgent, baseAnimations, poses, chamfer, SIDES, REST, ARM } from '../lib/rig.mjs';

const C = {
	blue: ['#7c9bff', '#315fee', '#1638ab', '#0e2370'],
	red: ['#ff6a5a', '#ed191d', '#a50712', '#6a040b'],
	silver: ['#f1f1e9', '#cbc9e3', '#969cb8', '#616b7c'],
	dark: ['#616b7c', '#414454', '#2b2235', '#0b080e'],
	cyan: ['#9ff7fb', '#2fd8f0', '#0aa8b8', '#087080'],
	siren: ['#ffe08a', '#f7a030', '#f75830', '#a5300f'],
	coffee: '#3b2216',
	glint: '#f1f1e9',
};

const visor = cube('visor', [-4, 17, -5], [4, 19, -4], [28, 33], 'visor');
const lid = eyelid(visor, [46, 33]);

const bones = [
	...humanoid({
		props: {
			r: [cube('mug', [4.75, 4.5, -3.75], [6.75, 7.5, -1.75], [8, 27], 'mug'), cube('mug_handle', [6.75, 5.5, -3.25], [7.75, 7.5, -2.25], [16, 27], 'mug')],
			l: [cube('pager', [-7.5, 7.5, -2], [-4.5, 9.5, -1], [20, 27], 'pager')],
		},
	}),
	{
		name: 'head', parent: 'body', pivot: [0, 14, 0],
		cubes: [
			cube('dome', [-5, 14, -4], [5, 22, 4], [0, 0], 'head'),
			cube('dome_top', [-4, 22, -3], [4, 24, 3], [0, 33], 'dome_top'),
			visor,
		],
	},
	// A luz da sirene é um osso próprio: no alerta ela pulsa.
	{ name: 'siren', parent: 'head', pivot: [0, 24, 0], cubes: [cube('siren', [-1, 24, -1], [1, 26, 1], [28, 36], 'siren')] },
	lid.bone,
];

const ramps = {
	leg: C.blue, boot: C.silver, waist: C.dark, torso: C.silver, shoulder: C.blue, arm: C.dark, hand: C.silver,
	head: C.red, dome_top: C.red, visor: C.cyan, eyelid: C.red, siren: C.siren, mug: C.silver, pager: C.dark,
};

const decor = {
	head(tex, c) {
		// Faixa escura em volta do visor e a borda de baixo do domo.
		tex.face(c, 'north', (x, y, w, h) => {
			if (y >= 2 && y <= 5) return y === 2 || y === 5 ? C.dark[2] : C.dark[3];
			if (y === h - 1) return C.red[3];
			if (x === 1 && y <= 1) return C.red[0];
			return null;
		});
		for (const f of ['east', 'west', 'south']) tex.face(c, f, (x, y, w, h) => (y === h - 1 ? C.red[3] : y >= 3 && y <= 4 ? C.dark[2] : null));
		chamfer(tex, c, ['north', 'east', 'west', 'south'], C.red[2]);
	},
	dome_top: (tex, c) => tex.face(c, 'up', (x, y) => (x === 1 && y === 1 ? C.glint : null)),
	siren: (tex, c) => tex.face(c, 'up', () => C.siren[0]),
	torso(tex, c) {
		tex.face(c, 'north', (x, y, w) => {
			if (y === 0 && x >= 2 && x <= 5) return C.dark[2]; // pescoço
			if (y >= 3 && y <= 4 && x >= 2 && x <= 5) return y === 3 ? C.dark[2] : (x % 2 ? C.dark[3] : C.dark[1]); // grelha
			if (x === 0 || x === w - 1) return C.blue[2]; // laterais azuis
			return null;
		});
		for (const f of ['east', 'west']) tex.face(c, f, (x, y, w, h) => (y === 0 ? C.blue[0] : y === h - 1 ? C.blue[3] : C.blue[1]));
	},
	waist: (tex, c) => tex.face(c, 'north', (x, y) => (y === 0 && x >= 2 && x <= 3 ? C.siren[1] : null)),
	mug(tex, c) {
		if (c.name === 'mug') {
			tex.face(c, 'up', (x, y, w, h) => (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? C.silver[0] : C.coffee));
			tex.face(c, 'north', (x, y) => (y === 1 ? C.blue[1] : null)); // faixa azul da caneca
		}
	},
	pager: (tex, c) => tex.face(c, 'north', (x, y, w) => (y === 0 && x < w - 1 ? C.siren[2] : x === w - 1 ? C.siren[1] : C.dark[3])),
};

const paint = (tex, cubes) => paintAgent(tex, cubes, ramps, decor, { glint: C.glint, sole: C.dark[3] });

const { raiseR, raiseL } = ARM;
const animations = [
	// Plantonista respira mais rápido.
	...baseAnimations({ T: 2.0, blink: { length: 2.9, at: 2.5, z: lid.z } }),
	{
		// Alerta: a sirene pulsa, ele dá um susto, ergue o pulso e lê o pager.
		name: 'quirk_pager',
		label: 'olhar o pager',
		length: 2.8,
		loop: false,
		tracks: [
			{ bone: 'siren', channel: 'scale', ...poses([[0, [1, 1, 1]], [0.15, [1.5, 1.6, 1.5]], [0.3, [1, 1, 1]], [0.45, [1.5, 1.6, 1.5]], [0.6, [1, 1, 1]], [0.75, [1.5, 1.6, 1.5]], [0.9, [1, 1, 1]], [2.8, [1, 1, 1]]]) },
			{ bone: 'root', channel: 'position', ...poses([[0, REST], [0.12, [0, 1, 0]], [0.3, REST], [2.8, REST]]) },
			{ bone: 'arm_l', channel: 'position', ...poses([[0, REST], [0.7, REST], [1.1, raiseL.pos], [2.3, raiseL.pos], [2.8, REST]]) },
			{ bone: 'arm_l', channel: 'rotation', ...poses([[0, REST], [0.7, REST], [1.1, raiseL.rot], [2.3, raiseL.rot], [2.8, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.2, [8, 0, 0]], [0.7, REST], [1.15, [-14, 16, -3]], [1.7, [-16, 12, -2]], [2.3, [-14, 16, -3]], [2.8, REST]]) },
		],
	},
	{
		// Café: leva a caneca até a frente do visor, dá um gole demorado e suspira.
		name: 'quirk_coffee',
		label: 'tomar café',
		length: 2.6,
		loop: false,
		tracks: [
			{ bone: 'arm_r', channel: 'position', ...poses([[0, REST], [0.5, raiseR.pos], [1.9, raiseR.pos], [2.6, REST]]) },
			{ bone: 'arm_r', channel: 'rotation', ...poses([[0, REST], [0.5, [50, 40, 0]], [1.2, [62, 30, 0]], [1.9, [50, 40, 0]], [2.6, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.5, [-14, -10, 0]], [1.2, [-4, -8, 0]], [1.9, [-12, -6, 0]], [2.2, [6, 0, 4]], [2.6, REST]]) },
		],
	},
];

export default {
	name: 'vigia',
	order: 2,
	label: 'Vigia',
	role: 'plantonista',
	blurb: 'o que investiga. Café numa mão, pager no pulso, sirene na cabeça.',
	texture: { w: 64, h: 64 },
	bones,
	paint,
	animations,
};
