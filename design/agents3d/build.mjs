// Gera textura, .glb e .bbmodel de cada agente a partir da spec em agents/<nome>.mjs.
//   node design/agents3d/build.mjs            → todos
//   node design/agents3d/build.mjs bugadeiro  → só um
// Zero dependências: só Node.
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Atlas } from './lib/paint.mjs';
import { encodePNG } from './lib/png.mjs';
import { writeGLB } from './lib/glb.mjs';
import { writeBBModel } from './lib/bbmodel.mjs';
import { size } from './lib/cube.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');
mkdirSync(out, { recursive: true });

const FPS = 24;
const sample = (fn, length, step) => {
	const n = Math.round(length / step);
	return Array.from({ length: n + 1 }, (_, i) => [i * step, fn(i * step)]);
};

// Tracks com fn viram keyframes: densos no glb (24 fps, linear) e poucos no bbmodel
// (catmull-rom do Blockbench reconstrói a curva). Se a track já traz bbKeys (poses-chave), elas vão
// direto pro bbmodel. Tracks só com keys passam direto pros dois.
function resolve(clip) {
	return {
		...clip,
		tracks: clip.tracks.map((tr) =>
			tr.keys
				? { ...tr, bbKeys: tr.keys }
				: { ...tr, keys: sample(tr.fn, clip.length, 1 / FPS), bbKeys: tr.bbKeys || sample(tr.fn, clip.length, clip.bbStep || clip.length / 8) },
		),
	};
}

const only = process.argv[2];
const files = readdirSync(join(here, 'agents')).filter((f) => f.endsWith('.mjs') && (!only || f === `${only}.mjs`));
if (!files.length) throw new Error(`nenhum agente encontrado${only ? `: ${only}` : ''}`);

// Dois cubos só podem dividir pedaço do atlas se forem a mesma peça (mesmo uv e mesmo tamanho).
function checkAtlas(spec, cubes) {
	const rects = [...new Map(cubes.map((c) => {
		const [w, h, d] = size(c);
		return [`${c.uv}|${w},${h},${d}`, { name: c.name, uv: c.uv, w: 2 * (w + d), h: d + h }];
	})).values()];
	for (const r of rects) if (r.uv[0] + r.w > spec.texture.w || r.uv[1] + r.h > spec.texture.h) throw new Error(`${spec.name}: ${r.name} sai do atlas`);
	for (let i = 0; i < rects.length; i++)
		for (let j = i + 1; j < rects.length; j++) {
			const [a, b] = [rects[i], rects[j]];
			if (a.uv[0] < b.uv[0] + b.w && b.uv[0] < a.uv[0] + a.w && a.uv[1] < b.uv[1] + b.h && b.uv[1] < a.uv[1] + a.h)
				throw new Error(`${spec.name}: ${a.name} e ${b.name} se sobrepõem no atlas`);
		}
}

const manifest = [];
for (const f of files) {
	const spec = (await import(pathToFileURL(join(here, 'agents', f)))).default;
	const cubes = spec.bones.flatMap((b) => b.cubes);
	checkAtlas(spec, cubes);
	const tex = new Atlas(spec.texture.w, spec.texture.h);
	spec.paint(tex, cubes);
	const png = encodePNG(tex.w, tex.h, tex.px);
	const clips = spec.animations.map(resolve);
	writeFileSync(join(out, `${spec.name}.png`), png);
	writeFileSync(join(out, `${spec.name}.glb`), writeGLB(spec, png, clips));
	writeFileSync(join(out, `${spec.name}.bbmodel`), writeBBModel(spec, png, clips));
	console.log(`${spec.name}: ${cubes.length} cubos, ${spec.bones.length} ossos, ${clips.map((c) => c.name).join(' + ')} → out/`);
	manifest.push({ name: spec.name, order: spec.order, cubes: cubes.length, bones: spec.bones.length, label: spec.label, role: spec.role, blurb: spec.blurb, quirks: spec.animations.filter((a) => a.loop === false).map((a) => ({ name: a.name, label: a.label || a.name })) });
}
// Índice que o preview lê pra montar o elenco (só quando o build roda com todos).
if (!only) writeFileSync(join(out, 'agents.json'), JSON.stringify(manifest.sort((a, b) => a.order - b.order), null, '\t'));
