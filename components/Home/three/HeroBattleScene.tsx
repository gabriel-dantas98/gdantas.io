import React, { useEffect, useRef } from 'react';

import { HERO_ICONS } from '~/components/Operator/data';
import { THREE, LabStage, hasWebGL, loadAgent, type Agent, type AgentName } from '~/components/Lab/three/stage';

// Fundo do hero: os logos das ferramentas flutuando em profundidade (parallax
// com o ponteiro) e, no chão, um time de plataforma trabalhando em linha:
//   bugadeiro  escreve o código e joga o commit (cubo com logo) pra frente
//   jeronimo   é o CI: carimba o cubo (pulinho + contorno) e passa adiante
//   gabriel    acena, mostra a camiseta do Backstage e confirma o chamado do Índice
//   indice     registra o deploy e consulta o catálogo quando o pager toca
//   helm       é o scheduler: pega o cubo e encaixa como pod no cluster
//   grafos     cuida do gráfico flutuante, que sobe a cada deploy
//   vigia      está de plantão: quando um pod fica magenta, o pager pisca e
//              ele joga o fix (faísca verde) até o pod voltar
// Animações procedurais em cima do rig dos .glb (arm_r, root). No celular,
// Gabriel manda o commit direto pro Helm. Reduced-motion: nem monta (useBattleGate).

const LINE: AgentName[] = ['bugadeiro', 'jeronimo', 'gabriel', 'indice', 'helm', 'grafos', 'vigia'];
const NARROW_KEEP: AgentName[] = ['gabriel', 'indice', 'helm', 'vigia'];
const GRAVITY = -9.8;
const SLOTS = 6; // pods no cluster (3 colunas × 2 andares)
const BARS = 6;

type Worker = {
	agent: Agent;
	name: AgentName;
	home: THREE.Vector3;
	face: number;
	arm: THREE.Object3D | null;
	swingT: number; // -1 parado; 0..1 balançando o braço
	onRelease: (() => void) | null;
	hopT: number; // -1 parado; 0..1 pulando
};

type Flying = {
	mesh: THREE.Mesh;
	from: THREE.Vector3;
	vel: THREE.Vector3;
	t: number;
	flight: number;
	spin: number;
	arrive: () => void;
};

type Pod = { mesh: THREE.Mesh; mat: THREE.Material; broken: number; age: number; leaving: number };

// Desenha o logo do simpleicons num canvas (SVG em sprite fica borrado).
function iconCanvas(slug: string, color: string, framed: boolean): Promise<HTMLCanvasElement> {
	return new Promise((resolve) => {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		if (framed) {
			g.fillStyle = '#201d29';
			g.fillRect(0, 0, 128, 128);
			g.strokeStyle = '#dea627';
			g.lineWidth = 8;
			g.strokeRect(4, 4, 120, 120);
		}
		const img = new Image();
		img.crossOrigin = 'anonymous';
		img.onload = () => {
			const s = framed ? 76 : 112;
			g.drawImage(img, (128 - s) / 2, (128 - s) / 2, s, s);
			resolve(c);
		};
		img.onerror = () => resolve(c);
		img.src = `https://cdn.simpleicons.org/${slug}/${color}`;
	});
}

export default function HeroBattleScene({ onReady }: { onReady?: () => void }) {
	const hostRef = useRef<HTMLDivElement>(null);
	const ready = useRef(onReady);
	ready.current = onReady;

	useEffect(() => {
		const el = hostRef.current;
		if (!el || !hasWebGL) return;
		let disposed = false;
		const workers = new Map<AgentName, Worker>();
		const flying: Flying[] = [];
		const pods: (Pod | null)[] = new Array(SLOTS).fill(null);
		const logos: { sprite: THREE.Sprite; base: THREE.Vector3; phase: number; speed: number }[] = [];
		const blockMats: THREE.Material[] = [];
		let hw = 8;
		let hh = 5;
		let cameraY = 0;
		const pointer = { x: 0, y: 0 };
		const cam = { x: 0, y: 0 };
		let nextCommit = 2.5;
		let nextTurn = 3.2;
		let nextIncident = 7;
		let nextTick = 0;
		const bars: number[] = new Array(BARS).fill(0.25);
		let spike = 0;
		// O LabStage chama onResize já no construtor, antes das peças existirem.
		let built = false;

		const stage = new LabStage(el, {
			fov: 30,
			exposure: 1.15,
			onResize: (w, h, camera) => {
				// Mantém o chão a 40px da base. Em telas altas, o arco do commit
				// precisa caber no espaço reservado abaixo da citação.
				hh = Math.max(4.2, h / 116);
				const d = hh / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
				hw = hh * (w / h);
				cameraY = hh - (2 * hh * 40) / h;
				camera.position.set(0, cameraY, d);
				camera.lookAt(0, cameraY, 0);
				if (built) layout();
			},
			onFrame: (dt, time) => frame(dt, time),
		});
		stage.renderer.shadowMap.enabled = false;

		const narrow = () => hw < 5;
		const active = (n: AgentName) => {
			const w = workers.get(n);
			return w && w.agent.root.visible ? w : null;
		};

		// ---- cluster (onde os pods ficam) e o gráfico do grafos
		const podGeo = new THREE.BoxGeometry(0.34, 0.34, 0.34);
		const brokenMat = new THREE.MeshStandardMaterial({ color: '#c83ea7', emissive: '#c83ea7', emissiveIntensity: 0.6 });
		const sparkMat = new THREE.MeshStandardMaterial({ color: '#7fb886', emissive: '#7fb886', emissiveIntensity: 0.9 });
		const sparkGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
		const clusterBase = new THREE.Mesh(
			new THREE.BoxGeometry(1.45, 0.05, 0.6),
			new THREE.MeshStandardMaterial({ color: '#201d29', roughness: 0.9 }),
		);
		stage.scene.add(clusterBase);
		const clusterAt = new THREE.Vector3();
		const slotPos = (i: number) =>
			new THREE.Vector3(clusterAt.x - 0.42 + (i % 3) * 0.42, 0.2 + Math.floor(i / 3) * 0.36, clusterAt.z);

		const chart = new THREE.Group();
		const barMat = new THREE.MeshStandardMaterial({ color: '#dea627', emissive: '#dea627', emissiveIntensity: 0.25 });
		const barHot = new THREE.MeshStandardMaterial({ color: '#e05cbf', emissive: '#e05cbf', emissiveIntensity: 0.5 });
		const barMeshes = bars.map((_, i) => {
			const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.04), barMat);
			m.position.x = i * 0.15;
			chart.add(m);
			return m;
		});
		const chartFrame = new THREE.LineSegments(
			new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.05, 0.8)),
			new THREE.LineBasicMaterial({ color: '#5d586a' }),
		);
		chartFrame.position.set(0.37, 0.38, 0);
		chart.add(chartFrame);
		stage.scene.add(chart);

		const pager = new THREE.Mesh(
			new THREE.BoxGeometry(0.16, 0.1, 0.05),
			new THREE.MeshStandardMaterial({ color: '#7fb886', emissive: '#7fb886', emissiveIntensity: 0.4 }),
		);
		stage.scene.add(pager);

		function layout() {
			const n = narrow();
			const line = LINE.filter((name) => workers.has(name));
			const shown = n ? line.filter((name) => NARROW_KEEP.includes(name)) : line;
			const span = hw * (n ? 0.75 : 0.84);
			shown.forEach((name, i) => {
				const w = workers.get(name)!;
				const x = -span + (i / Math.max(1, shown.length - 1)) * span * 2;
				w.home.set(x, 0, name === 'helm' || name === 'grafos' ? -0.5 : 0);
			});
			line.forEach((name) => (workers.get(name)!.agent.root.visible = shown.includes(name)));

			const helm = workers.get('helm');
			const vigia = workers.get('vigia');
			if (helm && vigia) {
				const toward = n ? vigia.home.x : (workers.get('grafos')?.home.x ?? vigia.home.x);
				clusterAt.set(helm.home.x + (toward - helm.home.x) * 0.5, 0, -0.2);
			}
			clusterBase.position.set(clusterAt.x, 0.02, clusterAt.z);
			pods.forEach((p, i) => p && p.mesh.position.copy(slotPos(i)));
			const g = workers.get('grafos');
			chart.visible = !!g && !n;
			// Painel de pé ao lado do grafos, na altura dele (não sobe no texto do hero).
			if (g) chart.position.set(g.home.x + 0.45, 0.12, g.home.z - 0.4);

			logos.forEach((l, i) => {
				l.base.set(((i * 0.618) % 1) * 2 * hw * 1.4 - hw * 1.4, ((i * 0.371) % 1) * hh * 2.2, -4 - ((i * 0.53) % 1) * 12);
				l.sprite.visible = !n || i % 2 === 0;
			});
		}

		built = true;
		layout();

		// ---- logos no fundo
		Promise.all(
			HERO_ICONS.map((slug, i) =>
				iconCanvas(slug, i % 7 === 0 ? 'dea627' : 'f4f2f8', false).then((c) => {
					if (disposed) return;
					const tex = new THREE.CanvasTexture(c);
					tex.colorSpace = THREE.SRGBColorSpace;
					const sprite = new THREE.Sprite(
						new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: i % 7 === 0 ? 0.16 : 0.09, depthWrite: false }),
					);
					sprite.scale.setScalar(0.9 + (i % 4) * 0.25);
					stage.scene.add(sprite);
					logos.push({ sprite, base: new THREE.Vector3(), phase: i * 1.7, speed: 0.15 + (i % 5) * 0.05 });
				}),
			),
		).then(() => {
			layout();
			stage.render();
		});

		// ---- commits: cubos com o logo nas faces
		const AMMO = ['kubernetes', 'helm', 'terraform', 'grafana', 'prometheus', 'docker', 'argo', 'python'];
		Promise.all(AMMO.map((slug) => iconCanvas(slug, 'f4f2f8', true))).then((canvases) => {
			canvases.forEach((c) => {
				const tex = new THREE.CanvasTexture(c);
				tex.colorSpace = THREE.SRGBColorSpace;
				blockMats.push(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
			});
		});

		// ---- agentes
		const FACE: Record<AgentName, number> = { bugadeiro: 1.05, jeronimo: 0.9, gabriel: 0.32, indice: -0.35, helm: 0.7, grafos: -0.5, vigia: -0.95 };
		const spawn = (name: AgentName) =>
			loadAgent(name).then((agent) => {
				if (disposed) return;
				workers.set(name, {
					agent,
					name,
					home: new THREE.Vector3(),
					face: FACE[name],
					arm: agent.model.getObjectByName('arm_r') ?? null,
					swingT: -1,
					onRelease: null,
					hopT: -1,
				});
				agent.root.rotation.y = FACE[name];
				stage.scene.add(agent.root);
			});
		Promise.all(LINE.map(spawn)).then(() => {
			if (disposed) return;
			layout();
			workers.forEach((w) => w.agent.root.position.copy(w.home));
			stage.render();
			active('gabriel')?.agent.play('quirk_wave');
			ready.current?.();
		});

		const onMove = (e: PointerEvent) => {
			pointer.x = e.clientX / window.innerWidth - 0.5;
			pointer.y = e.clientY / window.innerHeight - 0.5;
		};
		window.addEventListener('pointermove', onMove, { passive: true });

		const handOf = (w: Worker) =>
			w.agent.root.position.clone().add(new THREE.Vector3(Math.sign(Math.sin(w.face)) * 0.3, 1.05, 0));
		const catchOf = (w: Worker) => w.agent.root.position.clone().add(new THREE.Vector3(0, 1.2, 0.1));

		function toss(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, flight: number, arrive: () => void, spin = 5) {
			mesh.position.copy(from);
			if (!mesh.parent) stage.scene.add(mesh);
			const vel = new THREE.Vector3(
				(to.x - from.x) / flight,
				(to.y - from.y - 0.5 * GRAVITY * flight * flight) / flight,
				(to.z - from.z) / flight,
			);
			flying.push({ mesh, from: from.clone(), vel, t: 0, flight, spin, arrive });
		}

		// Balança o braço e solta no meio do giro.
		const swing = (w: Worker, release: () => void) => {
			if (w.swingT >= 0) return false;
			w.swingT = 0;
			w.onRelease = release;
			return true;
		};
		const flash = (w: Worker) => {
			w.agent.setEdges(true);
			window.setTimeout(() => w.agent.setEdges(false), 180);
		};

		// Pipeline: commit → (CI) → scheduler → pod.
		function commit(dev: Worker) {
			const sched = active('helm');
			if (!sched || !blockMats.length) return;
			const mesh = new THREE.Mesh(podGeo, blockMats[Math.floor(Math.random() * blockMats.length)]);
			const ci = active('jeronimo');
			swing(dev, () => {
				if (ci) {
					toss(mesh, handOf(dev), catchOf(ci), 0.9, () => {
						ci.hopT = 0;
						flash(ci);
						mesh.position.copy(catchOf(ci)).add(new THREE.Vector3(0, 0.15, 0));
						window.setTimeout(() => {
							if (disposed) return;
							toss(mesh, catchOf(ci), catchOf(sched), 0.75, () => schedule(mesh));
						}, 420);
					});
				} else toss(mesh, handOf(dev), catchOf(sched), 1.0, () => schedule(mesh));
			});
		}

		function schedule(mesh: THREE.Mesh) {
			const sched = active('helm');
			if (!sched) {
				stage.scene.remove(mesh);
				return;
			}
			sched.hopT = 0;
			let slot = pods.findIndex((p) => !p);
			if (slot < 0) {
				// Cluster cheio: rolling update, o pod mais velho sai.
				let oldest = 0;
				pods.forEach((p, i) => p && pods[oldest] && p.age > pods[oldest]!.age && p.broken <= 0 && (oldest = i));
				pods[oldest]!.leaving = 0.001;
				slot = oldest;
			}
			mesh.position.copy(catchOf(sched));
			swing(sched, () =>
				toss(mesh, handOf(sched), slotPos(slot), 0.55, () => {
					const prev = pods[slot];
					if (prev && prev.mesh !== mesh) stage.scene.remove(prev.mesh);
					pods[slot] = { mesh, mat: mesh.material as THREE.Material, broken: 0, age: 0, leaving: 0 };
					mesh.position.copy(slotPos(slot));
					mesh.rotation.set(0, 0, 0);
					bars.push(Math.min(1, 0.35 + pods.filter(Boolean).length / SLOTS * 0.5 + Math.random() * 0.1));
					bars.shift();
					active('indice')?.agent.play('quirk_register');
					const g = active('grafos');
					if (g && !g.agent.busy && Math.random() < 0.3) g.agent.play();
				}, 3),
			);
		}

		function incident() {
			const live = pods.map((p, i) => [p, i] as const).filter(([p]) => p && p.broken <= 0 && p.leaving <= 0);
			const vigia = active('vigia');
			if (!live.length || !vigia) return;
			const [pod] = live[Math.floor(Math.random() * live.length)];
			pod!.broken = 0.001;
			pod!.mesh.material = brokenMat;
			active('indice')?.agent.play('quirk_lookup');
			spike = 1;
		}

		function fix(pod: Pod) {
			active('gabriel')?.agent.play('quirk_ack');
			const vigia = active('vigia');
			if (!vigia) return;
			swing(vigia, () => {
				const spark = new THREE.Mesh(sparkGeo, sparkMat);
				toss(spark, handOf(vigia), pod.mesh.position.clone(), 0.6, () => {
					stage.scene.remove(spark);
					pod.broken = 0;
					pod.mesh.material = pod.mat;
					pod.mesh.scale.setScalar(1.25);
					spike = 0;
				}, 8);
			});
		}

		function frame(dt: number, time: number) {
			cam.x += (pointer.x * 1.2 - cam.x) * Math.min(1, dt * 2);
			cam.y += (-pointer.y * 0.6 - cam.y) * Math.min(1, dt * 2);
			stage.camera.position.x = cam.x;
			stage.camera.lookAt(cam.x * 0.4, cameraY + cam.y * 0.3, 0);

			logos.forEach((l) => {
				const t = time * l.speed + l.phase;
				l.sprite.position.set(
					l.base.x + Math.sin(t) * 0.6,
					((l.base.y + time * l.speed * 0.6) % (hh * 2.4)) - 0.2,
					l.base.z,
				);
				l.sprite.material.rotation = Math.sin(t * 0.7) * 0.4;
			});

			// No celular o próprio Gabriel lança o commit. Se ele estiver de costas,
			// o lançamento aguarda a volta sem perder a vez.
			const gabriel = active('gabriel');
			const dev = active('bugadeiro') ?? gabriel;
			nextCommit -= dt;
			if (nextCommit <= 0 && dev && !dev.agent.busy) {
				commit(dev);
				nextCommit = 2.6 + Math.random() * 1.6;
			}
			nextIncident -= dt;
			if (nextIncident <= 0) {
				incident();
				nextIncident = 8 + Math.random() * 5;
			}
			const brokenPod = pods.find((p) => p && p.broken > 0) ?? null;
			nextTurn -= dt;
			if (nextTurn <= 0 && gabriel && gabriel.swingT < 0 && !gabriel.agent.busy && !brokenPod) {
				const turn = gabriel.agent.actions.quirk_backstage;
				if (turn && nextIncident > turn.getClip().duration) {
					gabriel.agent.play('quirk_backstage');
					nextTurn = 16 + Math.random() * 6;
				}
			}
			nextTick -= dt;
			if (nextTick <= 0) {
				bars.push(Math.max(0.15, bars[BARS - 1] * 0.85 + Math.random() * 0.12 + spike * 0.6));
				bars.shift();
				nextTick = 1.4;
			}

			workers.forEach((w) => {
				if (!w.agent.root.visible) return;
				w.agent.update(dt);
				let armOffset = 0;
				if (w.swingT >= 0) {
					const prev = w.swingT;
					w.swingT += dt / 0.55;
					const p = w.swingT;
					armOffset = p < 0.55 ? -2.6 * (p / 0.55) : -2.6 + 3.4 * Math.min(1, (p - 0.55) / 0.2);
					if (prev < 0.62 && p >= 0.62 && w.onRelease) {
						const r = w.onRelease;
						w.onRelease = null;
						r();
					}
					if (p >= 1) w.swingT = -1;
				}
				if (w.arm) w.arm.rotation.x += armOffset;
				let y = 0;
				if (w.hopT >= 0) {
					w.hopT += dt / 0.45;
					y = Math.sin(Math.min(1, w.hopT) * Math.PI) * 0.35;
					if (w.hopT >= 1) w.hopT = -1;
				}
				w.agent.root.position.set(w.home.x, y + Math.sin(time * 5 + w.home.x) * 0.02, w.home.z);
				w.agent.root.rotation.y = w.face;
			});

			// pager do vigia: verde calmo, magenta piscando com pod quebrado
			const vigia = active('vigia');
			pager.visible = !!vigia;
			if (vigia) {
				pager.position.copy(vigia.agent.root.position).add(new THREE.Vector3(0, 1.75 + Math.sin(time * 3) * 0.04, 0));
				const m = pager.material as THREE.MeshStandardMaterial;
				const hot = !!brokenPod;
				m.color.set(hot ? '#e05cbf' : '#7fb886');
				m.emissive.set(hot ? '#e05cbf' : '#7fb886');
				m.emissiveIntensity = hot ? 0.4 + (Math.sin(time * 14) > 0 ? 0.8 : 0) : 0.35;
			}

			pods.forEach((p, i) => {
				if (!p) return;
				p.age += dt;
				p.mesh.scale.setScalar(Math.max(0.01, p.mesh.scale.x + (1 - p.mesh.scale.x) * Math.min(1, dt * 6)));
				if (p.broken > 0) {
					p.broken += dt;
					p.mesh.rotation.z = Math.sin(time * 30) * 0.08;
					// o pager toca, o vigia leva um tempinho pra acordar e manda o fix
					if (p.broken > 1.1 && p.broken - dt <= 1.1) fix(p);
					if (p.broken > 6) fix(p);
				} else p.mesh.rotation.z = 0;
				if (p.leaving > 0) {
					p.leaving += dt;
					p.mesh.scale.setScalar(Math.max(0.01, 1 - p.leaving * 2.5));
					if (p.leaving > 0.4 && pods[i] === p) {
						stage.scene.remove(p.mesh);
						pods[i] = null;
					}
				}
			});

			// gráfico: barras crescem suave; a última fica magenta durante o incidente
			barMeshes.forEach((m, i) => {
				const target = Math.max(0.05, Math.min(0.75, bars[i] * 0.75));
				m.scale.y += (target - m.scale.y) * Math.min(1, dt * 5);
				m.position.y = m.scale.y / 2;
				m.material = i === BARS - 1 && brokenPod ? barHot : barMat;
			});

			for (let i = flying.length - 1; i >= 0; i--) {
				const f = flying[i];
				f.t += dt;
				const t = Math.min(f.t, f.flight);
				f.mesh.position.set(
					f.from.x + f.vel.x * t,
					f.from.y + f.vel.y * t + 0.5 * GRAVITY * t * t,
					f.from.z + f.vel.z * t,
				);
				f.mesh.rotation.x += f.spin * dt;
				f.mesh.rotation.y += f.spin * 0.7 * dt;
				if (f.t >= f.flight) {
					flying.splice(i, 1);
					f.arrive();
				}
			}
		}

		return () => {
			disposed = true;
			window.removeEventListener('pointermove', onMove);
			podGeo.dispose();
			sparkGeo.dispose();
			stage.dispose();
		};
	}, []);

	return <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} aria-hidden />;
}
