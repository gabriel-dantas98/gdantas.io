// Escreve o .bbmodel (projeto do Blockbench, formato "Generic Model"/free) com a mesma geometria,
// textura embutida e animações. É o arquivo editável: abre no Blockbench, mexe, exporta .glb.
import { createHash } from 'node:crypto';
import { faceRects, FACES } from './cube.mjs';

// UUID determinístico: rebuild não gera diff à toa.
const uuid = (s) => {
	const h = createHash('md5').update(s).digest('hex');
	return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

export function writeBBModel(spec, png, clips) {
	const elements = [];
	const groups = {};
	for (const b of spec.bones) {
		groups[b.name] = {
			name: b.name,
			origin: b.pivot,
			color: 0,
			uuid: uuid(`${spec.name}/bone/${b.name}`),
			export: true,
			isOpen: true,
			locked: false,
			visibility: true,
			autouv: 0,
			children: [],
		};
		for (const c of b.cubes) {
			const id = uuid(`${spec.name}/cube/${b.name}/${c.name}`);
			const rects = faceRects(c);
			elements.push({
				name: c.name,
				box_uv: !c.uvSize,
				rescale: false,
				locked: false,
				render_order: 'default',
				allow_mirror_modeling: true,
				from: c.from,
				to: c.to,
				autouv: 0,
				color: 0,
				origin: c.origin || c.from.map((f, i) => (f + c.to[i]) / 2),
				...(c.rot ? { rotation: c.rot } : {}),
				uv_offset: c.uv,
				faces: Object.fromEntries(FACES.map((f) => {
					const [x, y, w, h] = rects[f];
					return [f, { uv: [x, y, x + w, y + h], texture: 0 }];
				})),
				type: 'cube',
				uuid: id,
			});
			groups[b.name].children.push(id);
		}
	}
	for (const b of spec.bones) if (b.parent) groups[b.parent].children.push(groups[b.name]);
	const root = spec.bones.find((b) => !b.parent).name;

	const animations = clips.map((clip) => {
		const animators = {};
		for (const tr of clip.tracks) {
			const g = groups[tr.bone];
			const a = (animators[g.uuid] ||= { name: tr.bone, type: 'bone', keyframes: [] });
			tr.bbKeys.forEach(([t, v], i) =>
				a.keyframes.push({
					channel: tr.channel,
					data_points: [{ x: String(+v[0].toFixed(4)), y: String(+v[1].toFixed(4)), z: String(+v[2].toFixed(4)) }],
					uuid: uuid(`${spec.name}/${clip.name}/${tr.bone}/${tr.channel}/${i}`),
					time: +t.toFixed(4),
					color: -1,
					interpolation: tr.interp === 'step' ? 'step' : 'catmullrom',
				}),
			);
		}
		return {
			uuid: uuid(`${spec.name}/anim/${clip.name}`),
			name: clip.name,
			loop: clip.loop === false ? 'once' : 'loop',
			override: false,
			length: clip.length,
			snapping: 24,
			selected: false,
			anim_time_update: '',
			blend_weight: '',
			start_delay: '',
			loop_delay: '',
			animators,
		};
	});

	return JSON.stringify(
		{
			meta: { format_version: '4.10', model_format: 'free', box_uv: true },
			name: spec.name,
			model_identifier: spec.name,
			visible_box: [1, 1, 0],
			variable_placeholders: '',
			variable_placeholder_buttons: [],
			timeline_setups: [],
			unhandled_root_fields: {},
			resolution: { width: spec.texture.w, height: spec.texture.h },
			elements,
			outliner: [groups[root]],
			textures: [{
				path: '',
				name: `${spec.name}.png`,
				folder: '',
				namespace: '',
				id: '0',
				width: spec.texture.w,
				height: spec.texture.h,
				uv_width: spec.texture.w,
				uv_height: spec.texture.h,
				particle: false,
				use_as_default: false,
				layers_enabled: false,
				render_mode: 'default',
				render_sides: 'auto',
				frame_time: 1,
				frame_order_type: 'loop',
				frame_order: '',
				frame_interpolate: false,
				visible: true,
				internal: true,
				saved: false,
				uuid: uuid(`${spec.name}/texture`),
				source: `data:image/png;base64,${png.toString('base64')}`,
			}],
			animations,
		},
		null,
		'\t',
	);
}
