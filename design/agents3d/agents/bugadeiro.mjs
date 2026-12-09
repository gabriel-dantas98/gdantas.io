// Bugadeiro (bug-developer) · o que cria. Robô laranja de cabeça-engrenagem, visor ciano,
// lupa numa mão e chave inglesa na outra. Cores tiradas da sprite do Elenco (deck SRE Day).
//
// Coordenadas em pixels do modelo (16 px = 1 bloco), chão em y=0, frente olhando pra -Z.
// O corpo vem de lib/rig.mjs (humanoid); aqui ficam cabeça, acessórios, paleta e quirks.
import { cube, humanoid, eyelid, paintAgent, baseAnimations, poses, REST, ARM } from '../lib/rig.mjs';

const C = {
	orange: ['#ff9a4d', '#f77122', '#d55917', '#bd430c'],
	cream: ['#fff1de', '#f4dabb', '#dfb490', '#b98d68'],
	steel: ['#8f7e79', '#675653', '#4b3a36', '#291c19'],
	cyan: ['#9ff7fb', '#0be3ea', '#0aa8b8', '#087080'],
	amber: ['#ffd36a', '#f0af35', '#c98a1c', '#8f5f10'],
	deep: '#8a310b',
	glint: '#e3efef',
};

const visor = cube('visor', [-3, 18, -5], [3, 20, -4], [34, 18], 'visor');
const lid = eyelid(visor, [48, 18]);

const bones = [
	...humanoid({
		props: {
			r: [cube('lens', [6.5, 7, -2.5], [10.5, 11, -1.5], [18, 27], 'lens'), cube('lens_handle', [7.5, 5, -2.5], [8.5, 7, -1.5], [28, 27], 'amber')],
			l: [cube('wrench_shaft', [-7, 5, -2.5], [-6, 9, -1.5], [32, 27], 'amber'), cube('wrench_head', [-8, 9, -2.5], [-5, 10, -1.5], [36, 27], 'wrench_head')],
		},
	}),
	{
		name: 'head', parent: 'body', pivot: [0, 14, 0],
		cubes: [
			cube('head', [-5, 14, -4], [5, 24, 4], [0, 0], 'head'),
			visor,
			// Dentes da engrenagem: todos dividem o mesmo pedaço da textura.
			cube('tooth_top', [-1, 24, -1.5], [1, 26, 1.5], [8, 27], 'tooth'),
			cube('tooth_tr', [3.6, 22.6, -1.5], [5.6, 24.6, 1.5], [8, 27], 'tooth', { rot: [0, 0, -45] }),
			cube('tooth_tl', [-5.6, 22.6, -1.5], [-3.6, 24.6, 1.5], [8, 27], 'tooth', { rot: [0, 0, 45] }),
			cube('tooth_r', [5, 18, -1.5], [7, 20, 1.5], [8, 27], 'tooth'),
			cube('tooth_l', [-7, 18, -1.5], [-5, 20, 1.5], [8, 27], 'tooth'),
		],
	},
	lid.bone,
];

const ramps = {
	leg: C.orange, boot: C.cream, waist: C.steel, torso: C.orange, shoulder: C.orange, arm: C.steel, hand: C.steel,
	head: C.orange, tooth: C.orange, visor: C.cyan, eyelid: C.orange, lens: C.amber, amber: C.amber, wrench_head: C.amber,
};

const decor = {
	head(tex, c) {
		// Frente: cubo de cabeça vira engrenagem — cantos chanfrados, anel do cubo, soquete do visor.
		tex.face(c, 'north', (x, y, w, h) => {
			const r = Math.hypot(x - 4.5, y - 4.5);
			if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) return C.orange[3];
			if (y >= 3 && y <= 6 && x >= 1 && x <= 8) return y === 3 || y === 6 ? C.orange[2] : C.steel[3];
			if ((x === 1 && y <= 2 && y >= 1) || (y === 1 && x === 2)) return C.orange[0];
			if (r > 3.9 && r < 4.9) return C.orange[2];
			return null;
		});
		// Laterais e costas: cantos chanfrados e o parafuso do eixo da engrenagem.
		for (const f of ['east', 'west', 'south'])
			tex.face(c, f, (x, y, w, h) => {
				if ((x === 0 || x === w - 1) && (y === 0 || y === h - 1)) return C.orange[3];
				const cx = Math.floor((w - 1) / 2);
				if ((x === cx || x === cx + 1) && (y === 4 || y === 5)) return x === cx && y === 4 ? C.steel[0] : C.steel[2];
				return null;
			});
	},
	torso(tex, c) {
		tex.face(c, 'north', (x, y) => {
			if (y === 0 && x >= 2 && x <= 5) return C.steel[2]; // pescoço
			if (y >= 1 && y <= 4 && x >= 1 && x <= 6) {
				if ((x === 1 || x === 6) && (y === 1 || y === 4)) return null; // placa com cantos arredondados
				return y === 1 ? C.cream[0] : y === 4 ? C.cream[2] : C.cream[1];
			}
			return null;
		});
		tex.face(c, 'south', (x, y) => ((y === 2 || y === 4) && x >= 2 && x <= 5 ? C.orange[3] : null)); // grelha
		tex.face(c, 'up', (x, y) => (x >= 2 && x <= 5 && y >= 1 && y <= 3 ? C.steel[2] : null));
	},
	waist: (tex, c) => tex.face(c, 'north', (x, y) => (y === 0 && (x === 2 || x === 3) ? C.amber[1] : null)), // fivela
	lens(tex, c) {
		for (const f of ['north', 'south'])
			tex.face(c, f, (x, y, w, h) => {
				const rim = x === 0 || y === 0 || x === w - 1 || y === h - 1;
				if (rim) return (x === 0 || x === w - 1) && (y === 0 || y === h - 1) ? C.amber[2] : C.amber[1];
				return x === 1 && y === 1 ? C.glint : C.cyan[0];
			});
	},
	wrench_head: (tex, c) => tex.face(c, 'north', (x) => (x === 1 ? C.amber[3] : null)), // boca da chave
};

const paint = (tex, cubes) => paintAgent(tex, cubes, ramps, decor, { glint: C.glint, lidLine: C.deep });

// No Bugadeiro (o que cria), os quirks vêm das ferramentas: a lupa (inspecionar) e a chave (consertar).
const { raiseR, acrossL } = ARM;
const animations = [
	...baseAnimations({ T: 2.4, blink: { length: 3.4, at: 3.0, z: lid.z } }),
	{
		// Inspecionar: o ombro avança, a lupa sobe na frente do peito, a cabeça desce até ela
		// e varre de um lado pro outro procurando o bug.
		name: 'quirk_inspect',
		label: 'inspecionar',
		length: 2.8,
		loop: false,
		tracks: [
			{ bone: 'arm_r', channel: 'position', ...poses([[0, REST], [0.45, raiseR.pos], [2.2, raiseR.pos], [2.8, REST]]) },
			{ bone: 'arm_r', channel: 'rotation', ...poses([[0, REST], [0.45, raiseR.rot], [1.0, [50, 55, 0]], [1.55, [52, 76, 0]], [2.1, [50, 62, 0]], [2.8, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.5, [-14, -16, 3]], [1.05, [-12, -8, 2]], [1.6, [-15, -24, 4]], [2.15, [-14, -16, 3]], [2.8, REST]]) },
			{ bone: 'body', channel: 'rotation', ...poses([[0, REST], [0.5, [6, -8, 0]], [2.15, [6, -8, 0]], [2.8, REST]]) },
		],
	},
	{
		// Consertar: leva a chave pra frente e dá três apertos rápidos de catraca, olhando pro serviço.
		name: 'quirk_fix',
		label: 'consertar',
		length: 2.4,
		loop: false,
		tracks: [
			{
				bone: 'arm_l', channel: 'rotation',
				...poses([[0, REST], [0.4, acrossL.rot], [0.6, [40, -50, 22]], [0.8, [40, -50, -6]], [1.0, [40, -50, 22]], [1.2, [40, -50, -6]], [1.4, [40, -50, 22]], [1.65, acrossL.rot], [2.4, REST]]),
			},
			{ bone: 'arm_l', channel: 'position', ...poses([[0, REST], [0.4, acrossL.pos], [1.65, acrossL.pos], [2.4, REST]]) },
			{ bone: 'head', channel: 'rotation', ...poses([[0, REST], [0.45, [-12, 14, -3]], [1.65, [-12, 14, -3]], [1.9, [4, 4, 0]], [2.4, REST]]) },
			// No fim, um pulinho de "pronto". Vai no root: o body já é do idle, e dois clipes no mesmo
			// canal viram média no AnimationMixer (o pulo sairia pela metade).
			{ bone: 'root', channel: 'position', ...poses([[0, REST], [1.65, REST], [1.85, [0, 0.8, 0]], [2.05, REST], [2.4, REST]]) },
		],
	},
];

export default {
	name: 'bugadeiro',
	order: 1,
	label: 'Bugadeiro',
	role: 'bug-developer',
	blurb: 'o que cria. Lupa pra achar o bug, chave pra consertar.',
	texture: { w: 64, h: 64 },
	bones,
	paint,
	animations,
};
