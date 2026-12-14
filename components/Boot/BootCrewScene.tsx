import React, { useEffect, useRef, useState } from 'react';

import { THREE, LabStage, hasWebGL, loadAgent, type Agent, type AgentName } from '~/components/Lab/three/stage';

export type CrewMood = 'wait' | 'yes' | 'no';

// Tripulação 3D na frente do notebook do splash, reagindo ao shouldideploy:
// wait → o bugadeiro pula ansioso; yes → todo mundo pula em onda e faz quirk;
// no → o vigia entra na frente do bugadeiro, que cai sentado, e o resto treme.
// A cena carrega junto com a pergunta. Se o WebGL não abrir, ficam os sprites.

const CREW: AgentName[] = ['jeronimo', 'grafos', 'bugadeiro', 'vigia', 'helm'];
const SPACING = 1.34;
const CREW_X = CREW.map((_, i) => (i - 2) * SPACING);
// Onde o vigia para quando a resposta é não: entre ele e o bugadeiro, um pouco à frente.
const BLOCK_X = CREW_X[2] + SPACING * 0.55;

export default function BootCrewScene({ mood }: { mood: CrewMood }) {
	const hostRef = useRef<HTMLDivElement>(null);
	const moodRef = useRef(mood);
	const [ready, setReady] = useState(false);

	useEffect(() => {
		const el = hostRef.current;
		if (!el || !hasWebGL) return;
		let disposed = false;
		const agents: (Agent | null)[] = CREW.map(() => null);
		let since = 0;
		let last: CrewMood = 'wait';
		let quirked = false;

		const stage = new LabStage(el, {
			fov: 22,
			exposure: 1.2,
			onResize: (w, h, cam) => {
				const tn = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
				// Enquadra a fileira inteira na largura (5 agentes + folga).
				const dist = Math.max(1.23 / tn, 3.46 / (tn * (w / h)));
				cam.position.set(0, dist * 0.22, dist);
				cam.lookAt(0, 0.91, 0);
			},
			onFrame: (dt, time) => {
				if (!agents[0]) return;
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
							rz = f * f * 0.36;
							r.position.z = 0.5 * f;
						} else {
							if (name === 'grafos' || name === 'jeronimo') x -= 0.28 * k;
							if (since < 0.6) x += Math.sin(since * 60) * 0.05;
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
				setReady(true);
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

	return (
		<div ref={hostRef} style={{ position: 'absolute', inset: 0 }}>
			{!ready && (
				<div className="sprites" data-mood={mood}>
					{CREW.map((bot, i) => (
						<i key={bot} style={{ backgroundImage: `url(/talks/sre-day-2026/deck/assets/${bot}.png)`, animationDelay: `${i * 90}ms` }} />
					))}
				</div>
			)}
			<style jsx>{`
				.sprites {
					position: absolute;
					inset: 8% 5% 4%;
					display: flex;
					align-items: end;
					justify-content: space-between;
				}
				.sprites i { width: 20%; aspect-ratio: 72 / 74; background-size: 600% 100%; image-rendering: pixelated; }
				.sprites[data-mood='yes'] i { animation: hop .55s ease-out 2; }
				.sprites[data-mood='no'] i:nth-child(3) { transform: rotate(-18deg); transition: transform .4s; }
				.sprites[data-mood='no'] i:nth-child(4) { transform: translateX(-32%) scale(1.1); transition: transform .35s; }
				@keyframes hop { 50% { transform: translateY(-35%); } }
			`}</style>
		</div>
	);
}
