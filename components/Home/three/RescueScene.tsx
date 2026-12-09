import React, { useEffect, useRef } from 'react';

import { THREE, LabStage, bindTap, loadAgent, plinth, COLORS, type Agent } from '~/components/Lab/three/stage';

// "So others may live" em loop: o bugadeiro escorrega pra água do incidente,
// o vigia joga a boia, puxa pela corda e os dois comemoram. Tudo procedural
// em cima do rig (root, arm_*, leg_*) com as quirks do .glb no fim.
// Reduced-motion: cena parada com os dois lado a lado; o clique toca um ciclo.

const CYCLE = 12;
const POOL_X = 1.35;
const EDGE_X = 0.62;
const SINK_Y = -0.82;
const HOME = { bug: 0.05, vigia: -1.05 };

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const seg = (t: number, a: number, b: number) => THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);
const lerp = THREE.MathUtils.lerp;

type Rig = { agent: Agent; arm_r: THREE.Object3D | null; arm_l: THREE.Object3D | null; leg_r: THREE.Object3D | null; leg_l: THREE.Object3D | null };

function rig(agent: Agent): Rig {
	const n = (k: string) => agent.model.getObjectByName(k) ?? null;
	return { agent, arm_r: n('arm_r'), arm_l: n('arm_l'), leg_r: n('leg_r'), leg_l: n('leg_l') };
}

function walk(r: Rig, phase: number, amt: number) {
	const s = Math.sin(phase) * 0.6 * amt;
	if (r.leg_r) r.leg_r.rotation.x += s;
	if (r.leg_l) r.leg_l.rotation.x -= s;
	if (r.arm_r) r.arm_r.rotation.x -= s * 0.7;
	if (r.arm_l) r.arm_l.rotation.x += s * 0.7;
}

export default function RescueScene({ onReady, onRescue }: { onReady?: () => void; onRescue?: () => void }) {
	const hostRef = useRef<HTMLDivElement>(null);
	const cb = useRef({ onReady, onRescue });
	cb.current = { onReady, onRescue };

	useEffect(() => {
		const el = hostRef.current;
		if (!el) return;
		let disposed = false;
		let bug: Rig | null = null;
		let vig: Rig | null = null;
		let t = 0;
		let celebrated = false;
		const look = new THREE.Vector3(0.15, 0.2, 0);

		// Água do incidente: caixa translúcida encostada no pedestal.
		const water = new THREE.Mesh(
			new THREE.BoxGeometry(1.25, 1.15, 1.5),
			new THREE.MeshStandardMaterial({ color: 0x2f6fb0, transparent: true, opacity: 0.5, roughness: 0.2, depthWrite: false }),
		);
		water.position.set(POOL_X, -0.6, 0);
		water.add(
			new THREE.LineSegments(
				new THREE.EdgesGeometry(water.geometry),
				new THREE.LineBasicMaterial({ color: 0x7fb4e6, transparent: true, opacity: 0.5 }),
			),
		);
		const ripple = new THREE.Mesh(
			new THREE.RingGeometry(0.18, 0.24, 32),
			new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0, side: THREE.DoubleSide }),
		);
		ripple.rotation.x = -Math.PI / 2;
		ripple.position.set(POOL_X, -0.015, 0);

		// Boia: anel âmbar com faixas claras, e a corda até a mão do vigia.
		const buoy = new THREE.Group();
		const ring = new THREE.Mesh(
			new THREE.TorusGeometry(0.22, 0.07, 10, 24),
			new THREE.MeshStandardMaterial({ color: COLORS.amber, roughness: 0.6 }),
		);
		buoy.add(ring);
		for (let i = 0; i < 4; i++) {
			const band = new THREE.Mesh(
				new THREE.TorusGeometry(0.22, 0.075, 10, 4, 0.32),
				new THREE.MeshStandardMaterial({ color: 0xf4f2f8, roughness: 0.6 }),
			);
			band.rotation.z = (i * Math.PI) / 2;
			buoy.add(band);
		}
		buoy.visible = false;
		const ropeGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
		const rope = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0xf4f2f8, transparent: true, opacity: 0.8 }));
		rope.visible = false;
		rope.frustumCulled = false;

		const hand = new THREE.Vector3();
		const flightFrom = new THREE.Vector3();
		const flightTo = new THREE.Vector3();

		function pose(dt: number) {
			if (!bug || !vig) return;
			const b = bug.agent.root;
			const v = vig.agent.root;
			bug.agent.update(dt);
			vig.agent.update(dt);
			b.rotation.set(0, 0, 0);
			v.rotation.set(0, 0, 0);
			buoy.visible = false;
			rope.visible = false;
			(ripple.material as THREE.MeshBasicMaterial).opacity = 0;

			// 1. bugadeiro anda distraído até a beirada (0 → 1.8)
			const w = ease(seg(t, 0.2, 1.8));
			let bx = lerp(HOME.bug, EDGE_X, w);
			let by = 0;
			b.rotation.y = Math.PI / 2;
			if (t < 1.8) walk(bug, t * 11, seg(t, 0.2, 0.4) * (1 - seg(t, 1.6, 1.8)));
			// 2. escorrega e cai na água (1.8 → 2.5)
			const f = seg(t, 1.8, 2.5);
			if (t >= 1.8) {
				bx = lerp(EDGE_X, POOL_X, f);
				by = f < 0.35 ? Math.sin((f / 0.35) * Math.PI * 0.5) * 0.18 : lerp(0.18, SINK_Y, ease((f - 0.35) / 0.65));
				b.rotation.z = -Math.sin(f * Math.PI) * 0.9;
				const rp = seg(t, 2.4, 3.4);
				ripple.scale.setScalar(1 + rp * 2.6);
				(ripple.material as THREE.MeshBasicMaterial).opacity = rp > 0 && rp < 1 ? (1 - rp) * 0.8 : 0;
			}
			// 3. se debatendo na água (2.5 → resgate)
			const pull = ease(seg(t, 5.2, 7.0));
			if (t >= 2.5 && t < 7.0) {
				by = SINK_Y + Math.sin(t * 5) * 0.035 + pull * 0.1;
				b.rotation.y = 0;
				const flail = (1 - seg(t, 4.9, 5.2)) * Math.sin(t * 9);
				if (bug.arm_r) bug.arm_r.rotation.x += -2.6 + flail * 0.5;
				if (bug.arm_l) bug.arm_l.rotation.x += -2.6 - flail * 0.5;
				bx = lerp(POOL_X, EDGE_X + 0.25, pull);
			}
			// 4. sai da água com um pulo (7.0 → 7.6) e volta pra perto do vigia
			if (t >= 7.0) {
				const j = seg(t, 7.0, 7.6);
				bx = lerp(EDGE_X + 0.25, 0.25, ease(j));
				by = lerp(SINK_Y + 0.1, 0, j) + Math.sin(j * Math.PI) * 0.45;
				b.rotation.y = lerp(0, -0.35, j);
				const back = ease(seg(t, 10.4, 11.6));
				bx = lerp(bx, HOME.bug, back);
				if (t > 10.4) {
					b.rotation.y = -Math.PI / 2 + 0.0;
					walk(bug, t * 11, 1 - seg(t, 11.4, 11.6));
				}
			}
			b.position.set(bx, by, 0);

			// Vigia: percebe, mira, joga, puxa, comemora.
			const turn = ease(seg(t, 2.6, 3.2)) * (1 - ease(seg(t, 7.4, 8.0)));
			v.rotation.y = turn * (Math.PI / 2);
			v.position.set(HOME.vigia + ease(seg(t, 3.0, 3.8)) * 0.5 * (1 - ease(seg(t, 7.4, 8.4))), 0, 0);
			if (t < 3.8 && t > 3.0) walk(vig, t * 12, 1);
			const wind = seg(t, 3.9, 4.3);
			const thr = seg(t, 4.3, 4.45);
			if (vig.arm_r) vig.arm_r.rotation.x += -wind * 2.4 + thr * 3.0 * (t < 5.0 ? 1 : 0);
			if (t >= 5.2 && t < 7.0) {
				v.rotation.z = Math.sin(t * 7) * 0.05 + 0.18;
				if (vig.arm_r) vig.arm_r.rotation.x += -1.3;
				if (vig.arm_l) vig.arm_l.rotation.x += -1.3;
			}

			// Boia em voo balístico (4.4 → 5.2), depois presa no bugadeiro.
			hand.set(v.position.x + 0.32, 0.85, 0.12);
			if (t >= 4.4 && t < 7.4) {
				buoy.visible = true;
				rope.visible = t >= 4.4;
				const fl = seg(t, 4.4, 5.2);
				if (fl < 1) {
					flightFrom.copy(hand);
					flightTo.set(POOL_X, SINK_Y + 0.72, 0);
					buoy.position.lerpVectors(flightFrom, flightTo, fl);
					buoy.position.y += Math.sin(fl * Math.PI) * 0.9;
					buoy.rotation.set(fl * 6, fl * 4, 0);
				} else {
					buoy.position.set(b.position.x, b.position.y + 0.72, 0);
					buoy.rotation.set(Math.PI / 2, 0, 0);
				}
				const fade = 1 - seg(t, 7.0, 7.4);
				buoy.scale.setScalar(Math.max(0.001, fade));
				rope.visible = rope.visible && fade > 0.5;
				const pos = ropeGeo.attributes.position as THREE.BufferAttribute;
				pos.setXYZ(0, hand.x, hand.y, hand.z);
				pos.setXYZ(1, buoy.position.x - 0.2, buoy.position.y, buoy.position.z);
				pos.needsUpdate = true;
			}

			// 5. comemoração: os dois tocam uma quirk juntos
			if (t >= 7.7 && !celebrated) {
				celebrated = true;
				bug.agent.play();
				vig.agent.play();
				cb.current.onRescue?.();
			}
		}

		const stage = new LabStage(el, {
			fov: 26,
			exposure: 1.2,
			onResize: (w, h, cam) => {
				const aspect = w / h;
				const tn = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
				const dist = Math.max(1.3 / tn, 2.25 / (tn * aspect));
				cam.position.set(0.2, dist * 0.42, dist);
				cam.lookAt(look);
			},
			onFrame: (dt) => {
				if (!bug || !vig) return;
				t += dt;
				if (t > CYCLE) {
					t = 0;
					celebrated = false;
				}
				pose(dt);
			},
		});
		const deck = plinth(2.35, 1.5, 0.16);
		deck.position.x = -0.55;
		stage.scene.add(deck, water, ripple, buoy, rope);
		stage.resize();

		// Reduced-motion: os dois parados lado a lado (t no fim do ciclo).
		const still = () => {
			t = 9;
			celebrated = true;
			pose(0);
			stage.render();
		};

		const unbind = bindTap(stage.canvas, () => {
			if (!bug || !vig) return;
			if (stage.reduced) {
				t = 0;
				celebrated = false;
				stage.burst(CYCLE * 1000);
				window.setTimeout(() => !disposed && still(), CYCLE * 1000 + 50);
			} else if (t > 7.7) {
				bug.agent.play();
				vig.agent.play();
			}
		});
		stage.canvas.style.cursor = 'pointer';

		Promise.all([loadAgent('bugadeiro'), loadAgent('vigia')])
			.then(([a, b]) => {
				if (disposed) return;
				bug = rig(a);
				vig = rig(b);
				stage.scene.add(a.root, b.root);
				if (stage.reduced) still();
				else pose(0);
				stage.render();
				cb.current.onReady?.();
			})
			.catch(() => {});

		return () => {
			disposed = true;
			unbind();
			stage.dispose();
		};
	}, []);

	return <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />;
}
