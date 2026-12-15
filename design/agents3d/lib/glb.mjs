// Escreve um .glb (glTF 2.0 binário) a partir da spec do agente: um nó por osso, uma malha por osso
// com os cubos já "assados" no espaço do osso, uma textura NEAREST e as animações como clipes.
// Mesmo resultado que o "Export glTF" do Blockbench, sem depender dele.
import { faceCorners, faceRects, rotator, FACES } from './cube.mjs';

const PX = 1 / 16; // 1 pixel do modelo = 1/16 de bloco = 1/16 de unidade three.js

function quat([x, y, z]) {
	// Euler XYZ em graus → quaternion [x, y, z, w]
	const [a, b, c] = [x, y, z].map((d) => (d * Math.PI) / 360);
	const [ca, cb, cc, sa, sb, sc] = [Math.cos(a), Math.cos(b), Math.cos(c), Math.sin(a), Math.sin(b), Math.sin(c)];
	return [sa * cb * cc + ca * sb * sc, ca * sb * cc - sa * cb * sc, ca * cb * sc + sa * sb * cc, ca * cb * cc - sa * sb * sc];
}

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function meshFor(bone, tex) {
	const pos = [], nrm = [], uv = [], idx = [];
	for (const cube of bone.cubes) {
		const R = rotator(cube);
		const corners = faceCorners(cube);
		const rects = faceRects(cube);
		for (const f of FACES) {
			const [rx, ry, rw, rh] = rects[f];
			const tc = [[rx, ry], [rx + rw, ry], [rx + rw, ry + rh], [rx, ry + rh]]; // TL TR BR BL
			const base = pos.length / 3;
			const p = corners[f].p.map((c) => sub(R.point(c), bone.pivot).map((v) => v * PX));
			const n = R.normal(corners[f].n);
			p.forEach((v, i) => {
				pos.push(...v);
				nrm.push(...n);
				uv.push(tc[i][0] / tex.w, tc[i][1] / tex.h);
			});
			// Garante winding anti-horário visto de fora, seja qual for a orientação da face.
			const ccw = dot(cross(sub(p[3], p[0]), sub(p[2], p[0])), n) > 0;
			idx.push(...(ccw ? [0, 3, 2, 0, 2, 1] : [0, 2, 3, 0, 1, 2]).map((i) => base + i));
		}
	}
	return { pos, nrm, uv, idx };
}

export function writeGLB(spec, png, clips) {
	const chunks = [];
	let offset = 0;
	const bufferViews = [], accessors = [];
	const pushView = (buf, target) => {
		const pad = (4 - (buf.length % 4)) % 4;
		chunks.push(buf, Buffer.alloc(pad));
		bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: buf.length, ...(target ? { target } : {}) });
		offset += buf.length + pad;
		return bufferViews.length - 1;
	};
	const pushAccessor = (arr, type, comp, target, minmax) => {
		const typed = comp === 5125 ? new Uint32Array(arr) : new Float32Array(arr);
		const view = pushView(Buffer.from(typed.buffer), target);
		const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type];
		const acc = { bufferView: view, componentType: comp, count: arr.length / n, type };
		if (minmax) {
			acc.min = Array.from({ length: n }, (_, i) => Math.min(...arr.filter((_, j) => j % n === i)));
			acc.max = Array.from({ length: n }, (_, i) => Math.max(...arr.filter((_, j) => j % n === i)));
		}
		accessors.push(acc);
		return accessors.length - 1;
	};

	const boneIndex = Object.fromEntries(spec.bones.map((b, i) => [b.name, i]));
	const meshes = [];
	const nodes = spec.bones.map((b) => {
		const parent = b.parent ? spec.bones[boneIndex[b.parent]].pivot : [0, 0, 0];
		const node = { name: b.name, translation: sub(b.pivot, parent).map((v) => v * PX) };
		// A resolução do avatar é o dobro da dos bots. Escale o rig inteiro, incluindo os gestos.
		if (!b.parent && spec.scale) node.scale = [spec.scale, spec.scale, spec.scale];
		if (b.cubes.length) {
			const m = meshFor(b, spec.texture);
			meshes.push({
				name: b.name,
				primitives: [{
					attributes: {
						POSITION: pushAccessor(m.pos, 'VEC3', 5126, 34962, true),
						NORMAL: pushAccessor(m.nrm, 'VEC3', 5126, 34962),
						TEXCOORD_0: pushAccessor(m.uv, 'VEC2', 5126, 34962),
					},
					indices: pushAccessor(m.idx, 'SCALAR', 5125, 34963),
					material: 0,
				}],
			});
			node.mesh = meshes.length - 1;
		}
		const kids = spec.bones.map((c, i) => (c.parent === b.name ? i : -1)).filter((i) => i >= 0);
		if (kids.length) node.children = kids;
		return node;
	});

	const image = pushView(png);

	const animations = clips.map((clip) => {
		const samplers = [], channels = [];
		for (const tr of clip.tracks) {
			const node = boneIndex[tr.bone];
			const rest = nodes[node].translation;
			const times = tr.keys.map(([t]) => t);
			let out, path;
			if (tr.channel === 'position') { path = 'translation'; out = tr.keys.flatMap(([, v]) => v.map((x, i) => rest[i] + x * PX)); }
			if (tr.channel === 'rotation') { path = 'rotation'; out = tr.keys.flatMap(([, v]) => quat(v)); }
			if (tr.channel === 'scale') { path = 'scale'; out = tr.keys.flatMap(([, v]) => v); }
			samplers.push({
				input: pushAccessor(times, 'SCALAR', 5126, undefined, true),
				output: pushAccessor(out, path === 'rotation' ? 'VEC4' : 'VEC3', 5126),
				interpolation: tr.interp === 'step' ? 'STEP' : 'LINEAR',
			});
			channels.push({ sampler: samplers.length - 1, target: { node, path } });
		}
		return { name: clip.name, samplers, channels };
	});

	const bin = Buffer.concat(chunks);
	const gltf = {
		asset: { version: '2.0', generator: 'gdantas agents3d (design/agents3d/build.mjs)' },
		scene: 0,
		scenes: [{ name: spec.name, nodes: [boneIndex[spec.bones.find((b) => !b.parent).name]] }],
		nodes,
		meshes,
		materials: [{
			name: spec.name,
			pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 1 },
		}],
		textures: [{ sampler: 0, source: 0 }],
		samplers: [{ magFilter: 9728, minFilter: 9728, wrapS: 33071, wrapT: 33071 }], // NEAREST, CLAMP
		images: [{ bufferView: image, mimeType: 'image/png', name: `${spec.name}.png` }],
		accessors,
		bufferViews,
		buffers: [{ byteLength: bin.length }],
		animations,
	};

	let json = Buffer.from(JSON.stringify(gltf));
	json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
	const header = Buffer.alloc(12);
	header.writeUInt32LE(0x46546c67, 0); // "glTF"
	header.writeUInt32LE(2, 4);
	header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
	const ch = (len, type) => {
		const b = Buffer.alloc(8);
		b.writeUInt32LE(len, 0);
		b.writeUInt32LE(type, 4);
		return b;
	};
	return Buffer.concat([header, ch(json.length, 0x4e4f534a), json, ch(bin.length, 0x004e4942), bin]);
}
