// Grafos (sre-observability) · observabilidade. Capacete laranja com duas antenas, visor ciano,
// o peito é uma tela com um gráfico, ombros vermelhos e um gauge no pulso.
// Cores tiradas da sprite do Elenco.
import { cube, humanoid, eyelid, paintAgent, baseAnimations, poses, chamfer, REST, ARM } from '../lib/rig.mjs';

const C = {
	orange: ['#ffa24a', '#f37205', '#cd4b04', '#92400d'],
	red: ['#ff7a5c', '#e94d34', '#bb2d27', '#692615'],
	gray: ['#a3a1b0', '#706e7e', '#404552', '#28222b'],
	screen: ['#3a3442', '#28222b', '#1a1520', '#120c11'],
	cyan: ['#9ff7fb', '#18c6d0', '#0d8f9e', '#087080'],
	line: '#f2a93c',
	glint: '#edd5bd',
};

const visor = cube('visor', [-3, 18, -5], [3, 20, -4], [48, 27], 'visor');
const lid = eyelid(visor, [48, 30]);

const bones = [
	...humanoid({ props: { l: [cube('gauge', [-8.5, 7.5, -1], [-6.5, 9.5, 1], [40, 27], 'gauge')] } }),
	{
		name: 'head', parent: 'body', pivot: [0, 14, 0],
		cubes: [
			cube('helmet', [-5, 14, -4], [5, 23, 4], [0, 0], 'head'),
			cube('cap', [-3, 23, -3], [3, 24, 3], [8, 27], 'head_cap'),
			cube('antenna_r', [3.5, 22, -0.5], [4.5, 26, 0.5], [32, 27], 'antenna'),
			cube('antenna_l', [-4.5, 22, -0.5], [-3.5, 26, 0.5], [32, 27], 'antenna'),
			cube('tip_r', [3.5, 26, -0.5], [4.5, 27, 0.5], [36, 27], 'tip'),
			cube('tip_l', [-4.5, 26, -0.5], [-3.5, 27, 0.5], [36, 27], 'tip'),
			visor,
		],
	},
	lid.bone,
];

const ramps = {
	leg: C.gray, boot: C.red, waist: C.gray, torso: C.orange, shoulder: C.red, arm: C.gray, hand: C.orange,
	head: C.orange, head_cap: C.orange, antenna: C.gray, tip: C.orange, visor: C.cyan, eyelid: C.orange, gauge: C.orange,
};

// Gráfico do peito: altura da linha em cada coluna da tela (0 = embaixo).
const CHART = [0, 1, 0, 2, 1, 3];

const decor = {
	head(tex, c) {
		tex.face(c, 'north', (x, y, w, h) => {
			if (y >= 3 && y <= 6 && x >= 1 && x <= 8) return y === 3 || y === 6 ? C.orange[3] : C.screen[3]; // moldura do visor
			if (x === 1 && y === 1) return C.glint;
			return null;
		});
		chamfer(tex, c, ['north', 'east', 'west', 'south'], C.orange[3]);
		for (const f of ['east', 'west']) tex.face(c, f, (x, y) => (y === 4 && x >= 2 && x <= 5 ? C.orange[3] : null)); // fenda lateral
	},
	torso(tex, c) {
		// A tela: moldura laranja, fundo escuro, linha do gráfico e as três luzinhas do topo.
		tex.face(c, 'north', (x, y, w, h) => {
			if (x === 0 || x === w - 1 || y === 0 || y === h - 1) return y === 0 ? C.orange[0] : C.orange[2];
			const col = x - 1, row = h - 2 - y; // linha de baixo da tela = 0
			if (row === CHART[col]) return C.line;
			if (row === -1) return C.screen[0];
			return y === 1 && x <= 3 ? (x === 1 ? C.red[1] : C.orange[1]) : C.screen[2];
		});
	},
	gauge(tex, c) {
		for (const f of ['west', 'north'])
			tex.face(c, f, (x, y) => (x === 0 && y === 0 ? C.cyan[0] : C.cyan[1]));
	},
};

const paint = (tex, cubes) => paintAgent(tex, cubes, ramps, decor, { glint: C.glint, sole: C.gray[3] });

const { acrossR, raiseL } = ARM;
const animations = [
	...baseAnimations({ T: 2.6, blink: { length: 3.7, at: 3.3, z: lid.z } }),
	{
		// Apontar: cruza o braço até a tela do peito, olha pra baixo e dá dois toques no gráfico.
		name: 'quirk_point',
		label: 'apontar o gráfico',
		length: 2.6,
		loop: false,
		tracks: [
			{ bone: 'arm_r', channel: 'position', ...poses([[0, REST], [0.45, acrossR.pos], [2.0, acrossR.pos], [2.6, REST]]) },
			{ bone: 'arm_r', channel: 'rotation', ...poses([[0, REST], [0.45, acrossR.rot], [0.8, [52, 50, 0]], [1.0, acrossR.rot], [1.25, [52, 50, 0]], [1.45, acrossR.rot], [2.0, acrossR.rot], [2.6, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.5, [-24, 0, 0]], [1.6, [-22, -4, 0]], [2.0, [4, 0, 0]], [2.6, REST]]) },
		],
	},
	{
		// Gauge: ergue o pulso, confere o mostrador e faz que sim com a cabeça.
		name: 'quirk_gauge',
		label: 'checar o gauge',
		length: 2.4,
		loop: false,
		tracks: [
			{ bone: 'arm_l', channel: 'position', ...poses([[0, REST], [0.45, raiseL.pos], [1.8, raiseL.pos], [2.4, REST]]) },
			{ bone: 'arm_l', channel: 'rotation', ...poses([[0, REST], [0.45, raiseL.rot], [1.8, raiseL.rot], [2.4, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.5, [-14, 16, -3]], [1.1, [-14, 16, -3]], [1.3, [-2, 10, 0]], [1.5, [-14, 12, 0]], [1.7, [-2, 8, 0]], [2.4, REST]]) },
		],
	},
];

export default {
	name: 'grafos',
	order: 3,
	label: 'Grafos',
	role: 'sre-observability',
	blurb: 'observabilidade. O gráfico mora no peito, o gauge no pulso.',
	texture: { w: 64, h: 64 },
	bones,
	paint,
	animations,
};
