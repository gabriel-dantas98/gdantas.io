// O que todo agente do elenco compartilha: o corpo-padrão (mesmos cubos e mesmo lugar no atlas),
// o visor com pálpebra escondida, a pintura de base e as camadas de animação idle/sway/blink.
// Cada agente em agents/<nome>.mjs só diz o que o torna ele: cabeça, acessórios, paleta e quirks.
//
// Mapa do atlas 64×64 reservado pelo corpo-padrão (o resto é livre pra cabeça e acessórios):
//   (0,0)  36×18  cabeça principal (até 10×10×8)   (36,0)  26×11 tronco   (36,11) 20×6 cintura
//   (0,18) 16×8   ombro      (16,18) 18×7 bota    (34,21) 12×6  mão      (46,21) 12×6 perna
//   (0,27) 8×5    braço
// O build avisa se dois cubos diferentes caírem no mesmo pedaço do atlas.

export const cube = (name, from, to, uv, mat, extra = {}) => ({ name, from, to, uv, mat, ...extra });
export const REST = [0, 0, 0];

// Espelha uma pose do braço direito pro esquerdo: rotação Y e Z trocam de sinal, posição X também.
export const mirrorRot = ([x, y, z]) => [x, -y, -z];
export const mirrorPos = ([x, y, z]) => [-x, y, z];

// Pose-chave → curva: suaviza entre as poses (smoothstep). O glb amostra a curva
// e o bbmodel recebe as próprias poses como keyframes catmull-rom, que é o que se edita no Blockbench.
export const poses = (keys) => ({
	bbKeys: keys,
	fn: (t) => {
		const i = Math.max(0, keys.findIndex(([k], j) => t >= k && (j === keys.length - 1 || t < keys[j + 1][0])));
		const [t0, a] = keys[i];
		const [t1, b] = keys[Math.min(i + 1, keys.length - 1)];
		const u = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
		const e = u * u * (3 - 2 * u);
		return a.map((v, k) => v + (b[k] - v) * e);
	},
});

// Corpo-padrão: pernas, botas, cintura, tronco, ombros, braços e mãos.
// props.r / props.l: cubos extras presos no braço direito (+X) / esquerdo (-X).
export function humanoid({ props = {} } = {}) {
	return [
		{ name: 'root', pivot: [0, 0, 0], cubes: [] },
		{
			name: 'leg_r', parent: 'root', pivot: [3, 5, 0],
			cubes: [cube('leg_r', [1.5, 2, -1.5], [4.5, 5, 1.5], [46, 21], 'leg'), cube('boot_r', [1, 0, -3], [5, 2, 2], [16, 18], 'boot')],
		},
		{
			name: 'leg_l', parent: 'root', pivot: [-3, 5, 0],
			cubes: [cube('leg_l', [-4.5, 2, -1.5], [-1.5, 5, 1.5], [46, 21], 'leg'), cube('boot_l', [-5, 0, -3], [-1, 2, 2], [16, 18], 'boot')],
		},
		{
			name: 'body', parent: 'root', pivot: [0, 5, 0],
			cubes: [
				cube('waist', [-3, 5, -2], [3, 7, 2], [36, 11], 'waist'),
				cube('torso', [-4, 7, -2.5], [4, 13, 2.5], [36, 0], 'torso'),
				cube('shoulder_r', [4, 10, -2], [8, 14, 2], [0, 18], 'shoulder'),
				cube('shoulder_l', [-8, 10, -2], [-4, 14, 2], [0, 18], 'shoulder'),
			],
		},
		{
			name: 'arm_r', parent: 'body', pivot: [6, 11, 0],
			cubes: [cube('arm_r', [5, 7, -1], [7, 10, 1], [0, 27], 'arm'), cube('hand_r', [4.5, 4, -1.5], [7.5, 7, 1.5], [34, 21], 'hand'), ...(props.r || [])],
		},
		{
			name: 'arm_l', parent: 'body', pivot: [-6, 11, 0],
			cubes: [cube('arm_l', [-7, 7, -1], [-5, 10, 1], [0, 27], 'arm'), cube('hand_l', [-7.5, 4, -1.5], [-4.5, 7, 1.5], [34, 21], 'hand'), ...(props.l || [])],
		},
	];
}

// Pálpebra pro visor dado: mora escondida 0,4 px atrás da face (dentro da cabeça) e, no piscar,
// salta até 0,2 px na frente do visor. Devolve o osso e o deslocamento Z do piscar.
export function eyelid(visor, uv, parent = 'head') {
	const [x0, y0, z0] = visor.from;
	const [x1, y1, z1] = visor.to; // z1 = encosta na face; z0 = frente do visor
	const from = [x0 - 0.1, y0 - 0.1, z1 + 0.4];
	const to = [x1 + 0.1, y1 + 0.1, z1 + 1.4];
	return {
		bone: { name: 'eyelid', parent, pivot: [(x0 + x1) / 2, (y0 + y1) / 2, z1 + 1], cubes: [cube('eyelid', from, to, uv, 'eyelid')] },
		z: +(z0 - 0.2 - from[2]).toFixed(3),
	};
}

// Cantos chanfrados: pinta os 4 cantos das faces dadas, o truque que arredonda um cubo.
export const chamfer = (tex, c, faces, color) => {
	for (const f of faces) tex.face(c, f, (x, y, w, h) => ((x === 0 || x === w - 1) && (y === 0 || y === h - 1) ? color : null));
};
export const SIDES = ['north', 'east', 'west', 'south'];

// Pintura de base: volume de bloco em todo cubo + os detalhes comuns do corpo-padrão.
// ramps[mat] = [luz, base, meio, sombra]. decor[mat](tex, cube) desenha o que é do agente.
// Opções: glint (brilho), sole (sola da bota), lidLine (traço do olho fechado).
export function paintAgent(tex, cubes, ramps, decor = {}, opt = {}) {
	const glint = opt.glint || '#e3efef';
	const done = new Set();
	for (const c of cubes) {
		const key = c.uv.join(',');
		if (done.has(key)) continue; // cubos que dividem UV pintam uma vez só
		done.add(key);
		const r = ramps[c.mat];
		if (!r) throw new Error(`sem rampa pro material "${c.mat}" (cubo ${c.name})`);
		tex.shade(c, r);
		if (c.mat === 'shoulder')
			for (const f of ['north', 'east', 'west', 'south', 'up'])
				tex.face(c, f, (x, y, w, h) => ((x === 0 || x === w - 1) && (y === 0 || y === h - 1) ? r[2] : x === 1 && y === 1 ? glint : null));
		if (c.mat === 'boot') {
			for (const f of ['north', 'east', 'west', 'south']) tex.face(c, f, (x, y, w, h) => (y === h - 1 ? opt.sole || ramps.arm[3] : null));
			tex.face(c, 'up', (x, y, w, h) => (y >= h - 2 ? r[0] : r[2])); // bico claro na frente
		}
		if (c.mat === 'hand') for (const f of ['north', 'east', 'west', 'south']) tex.face(c, f, (x, y) => (y === 0 || (y === 1 && x % 2) ? r[0] : null));
		if (c.mat === 'visor') {
			tex.face(c, 'north', (x, y, w) => (y === 0 ? (x === 1 ? glint : r[0]) : x === w - 1 ? r[2] : r[1]));
			tex.face(c, 'up', () => r[0]);
		}
		if (c.mat === 'eyelid') tex.face(c, 'north', (x, y, w, h) => (y < h - 1 ? r[1] : opt.lidLine || r[3])); // olho fechado = traço
		decor[c.mat]?.(tex, c);
	}
}

// Camadas que nunca param (idle, blink) e o balanço que os quirks substituem (sway).
// T: período da respiração. Cada agente tem o seu, assim o elenco lado a lado não respira em uníssono.
// blink: { length, at, z } — o piscar acontece em `at` e dura 0,14 s.
export function baseAnimations({ T, blink, sway = 1 }) {
	const w = (t, phase = 0) => Math.sin(((t / T) + phase) * Math.PI * 2);
	return [
		{
			name: 'idle',
			length: T,
			bbStep: T / 8,
			tracks: [
				{ bone: 'body', channel: 'position', fn: (t) => [0, -0.5 + 0.5 * w(t, 0.25), 0] },
				{ bone: 'head', channel: 'position', fn: (t) => [0, 0.35 * w(t, 0.1), 0] },
			],
		},
		{
			name: 'sway',
			length: T,
			bbStep: T / 8,
			tracks: [
				{ bone: 'head', channel: 'rotation', fn: (t) => [2 * sway * w(t, 0.05), 0, 0] },
				{ bone: 'arm_r', channel: 'rotation', fn: (t) => [3 * sway * w(t, 0.5), 0, 3 * sway * w(t, 0.25)] },
				{ bone: 'arm_l', channel: 'rotation', fn: (t) => [-3 * sway * w(t, 0.5), 0, -3 * sway * w(t, 0.25)] },
			],
		},
		{
			name: 'blink',
			length: blink.length,
			tracks: [{
				bone: 'eyelid', channel: 'position', interp: 'step',
				keys: [[0, REST], [blink.at, [0, 0, blink.z]], [blink.at + 0.14, REST], [blink.length, REST]],
			}],
		},
	];
}

// Poses de braço já resolvidas (ver README, "Calcule a pose"): o ombro avança porque braço de chibi é curto.
// raise: leva o que está na mão pra frente do peito, na altura do ombro.
export const ARM = {
	raiseR: { pos: [-1, 1, -2.5], rot: [50, 65, 0] },
	raiseL: { pos: mirrorPos([-1, 1, -2.5]), rot: mirrorRot([50, 65, 0]) },
	// across: a mão cruza pra frente do peito do lado oposto (a chave do Bugadeiro).
	acrossL: { pos: [1, 0.5, -2.5], rot: [40, -50, 0] },
	acrossR: { pos: mirrorPos([1, 0.5, -2.5]), rot: mirrorRot([40, -50, 0]) },
};
