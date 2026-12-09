import React, { useEffect, useRef } from 'react';

import { THREE, LabStage, loadAgent, type Agent, type AgentName } from '~/components/Lab/three/stage';

export type CrewMood = 'wait' | 'yes' | 'no';

// Tripulação 3D na frente do notebook do splash, reagindo ao shouldideploy:
// wait → o bugadeiro pula ansioso; yes → todo mundo pula em onda e faz quirk;
// no → o vigia entra na frente do bugadeiro, que cai sentado, e o resto treme.
// Agentes ficam em x fixos (CREW_X) pra o splash posicionar os balões em %.

export const CREW: AgentName[] = ['jeronimo', 'grafos', 'bugadeiro', 'vigia', 'helm'];
const SPACING = 1.1;
export const CREW_X = CREW.map((_, i) => (i - 2) * SPACING);
// Onde o vigia para no 418: entre ele e o bugadeiro, um pouco à frente.
const BLOCK_X = CREW_X[2] + SPACING * 0.55;

export default function BootCrewScene({ mood, onReady }: { mood: CrewMood; onReady?: () => void }) {
	const hostRef = useRef<HTMLDivElement>(null);
	const moodRef = useRef(mood);
	const cb = useRef({ onReady });
	cb.current = { onReady };

	useEffect(() => {
		const el = hostRef.current;
		if (!el) return;
		let disposed = false;
		const agents: (Agent | null)[] = CREW.map(() => null);
		let since = 0;
		let last: CrewMood = moodRef.current;
		let quirked = false;

		const stage = new LabStage(el, {
			fov: 22,
			exposure: 1.2,
			onResize: (w, h, cam) => {
				const tn = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
				// Enquadra a fileira inteira na largura (5 agentes + folga).
				const dist = Math.max(1.0 / tn, 3.0 / (tn * (w / h)));
				cam.position.set(0, dist * 0.22, dist);
				cam.lookAt(0, 0.62, 0);
			},
			onFrame: (dt, time) => {
				const m = moodRef.current;
				if (m !== last) {
					last = m;
					since = 0;
					quirked = false;
				}
				since += dt;
				agents.forEach((a, i) => {
					if (!a) return;
					a.update(dt);
					const r = a.root;
					const name = CREW[i];
					let x = CREW_X[i];
					let y = 0;
					let rz = 0;
					let ry = 0;
					if (m === 'wait') {
						if (name === 'bugadeiro') {
							y = Math.abs(Math.sin(time * 7)) * 0.16;
							ry = Math.sin(time * 3) * 0.3;
						} else ry = Math.sin(time * 0.8 + i) * 0.12;
						// todo mundo olhando pro notebook (pra cima/trás)
						r.rotation.x = -0.05;
					} else if (m === 'yes') {
						const tt = since - i * 0.09;
						y = tt > 0 && tt < 1.3 ? Math.abs(Math.sin(tt * Math.PI * 1.55)) * 0.5 : 0;
					} else {
						const k = Math.min(1, since / 0.35);
						if (name === 'vigia') {
							x = THREE.MathUtils.lerp(CREW_X[i], BLOCK_X, k);
							ry = -0.5 * k;
							r.position.z = 0.35 * k;
						} else if (name === 'bugadeiro') {
							const f = Math.min(1, Math.max(0, (since - 0.15) / 0.4));
							rz = f * f * 1.35;
							x = CREW_X[i] - f * 0.35;
						} else if (since < 0.6) {
							x += Math.sin(since * 60) * 0.05;
						}
					}
					r.position.x = x;
					r.position.y = y;
					r.rotation.y += (ry - r.rotation.y) * Math.min(1, dt * 8);
					r.rotation.z = rz;
				});
				if (!quirked && m !== 'wait' && since > 0.4) {
					quirked = true;
					agents.forEach((a, i) => {
						if (!a) return;
						if (m === 'yes' || CREW[i] === 'vigia') a.play();
					});
				}
			},
		});
		// Sombra num chão invisível, pra eles não flutuarem.
		const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), new THREE.ShadowMaterial({ opacity: 0.35 }));
		floor.rotation.x = -Math.PI / 2;
		floor.receiveShadow = true;
		stage.scene.add(floor);
		stage.resize();

		Promise.all(CREW.map((n) => loadAgent(n)))
			.then((list) => {
				if (disposed) return;
				list.forEach((a, i) => {
					a.root.position.x = CREW_X[i];
					agents[i] = a;
					stage.scene.add(a.root);
				});
				stage.render();
				cb.current.onReady?.();
			})
			.catch(() => {});

		return () => {
			disposed = true;
			stage.dispose();
		};
	}, []);

	useEffect(() => {
		moodRef.current = mood;
	}, [mood]);

	return <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />;
}
