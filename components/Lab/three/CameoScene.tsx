import React, { useEffect, useRef } from 'react';

import { THREE, LabStage, hasWebGL, bindTap, loadAgent, plinth, type Agent, type AgentName } from './stage';

export interface CameoSceneProps {
	name: AgentName;
	/** Clique no agente: devolve o quirk que ele fez. */
	onPoke?: (quirk: string) => void;
	onReady?: () => void;
	/** Segundos entre quirks espontâneos (0 desliga). */
	every?: number;
}

// Um agente sozinho num pedestal pequeno: participação especial fora do /lab.
// Gira devagar pra olhar o cursor (em qualquer lugar da página), faz um quirk
// de vez em quando e outro no clique. Reduced-motion: fica parado e só anima
// a reação ao clique.
export default function CameoScene({ name, onPoke, onReady, every = 9 }: CameoSceneProps) {
	const hostRef = useRef<HTMLDivElement>(null);
	const cb = useRef({ onPoke, onReady });
	cb.current = { onPoke, onReady };

	useEffect(() => {
		const el = hostRef.current;
		if (!el || !hasWebGL) return;
		let disposed = false;
		let agent: Agent | null = null;
		let facing = 0;
		let idle = 0;
		const look = new THREE.Vector3(0, 0.55, 0);

		const stage = new LabStage(el, {
			fov: 24,
			onResize: (w, h, cam) => {
				const aspect = w / h;
				const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
				const dist = Math.max(1.05 / t, 0.85 / (t * aspect));
				cam.position.set(0, dist * 0.38, dist);
				cam.lookAt(look);
			},
			onFrame: (dt, time) => {
				if (!agent) return;
				agent.update(dt);
				const r = agent.root.rotation;
				r.y += (facing - r.y) * Math.min(1, dt * 4);
				agent.root.position.y = Math.max(0, Math.sin(time * 2.1)) * 0.015;
				if (every > 0 && !agent.busy) {
					idle += dt;
					if (idle > every) {
						idle = 0;
						agent.play();
					}
				}
			},
		});
		stage.scene.add(plinth(1.5, 1.5, 0.16));
		stage.resize();

		const onMove = (e: PointerEvent) => {
			const r = stage.canvas.getBoundingClientRect();
			const dx = e.clientX - (r.left + r.width / 2);
			const dy = e.clientY - (r.top + r.height / 2);
			// Olha pro cursor no plano da tela; limita o giro pra não dar as costas.
			facing = THREE.MathUtils.clamp(
				Math.atan2(dx, Math.max(240, Math.abs(dy) + 240)),
				-1.1,
				1.1,
			);
			if (stage.reduced) {
				agent && (agent.root.rotation.y = facing);
				stage.render();
			}
		};
		window.addEventListener('pointermove', onMove, { passive: true });

		const unbind = bindTap(stage.canvas, () => {
			if (!agent) return;
			const clip = agent.play();
			if (!clip) return;
			idle = 0;
			stage.burst(2600);
			cb.current.onPoke?.(clip.replace(/^quirk_/, ''));
		});
		stage.canvas.style.cursor = 'pointer';

		loadAgent(name)
			.then((a) => {
				if (disposed) return;
				agent = a;
				stage.scene.add(a.root);
				stage.render();
				cb.current.onReady?.();
			})
			.catch(() => {});

		return () => {
			disposed = true;
			window.removeEventListener('pointermove', onMove);
			unbind();
			stage.dispose();
		};
	}, [name, every]);

	return <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />;
}
