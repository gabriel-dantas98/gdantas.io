// Base three.js do Lab. Só entra em chunks carregados via next/dynamic
// (ssr: false) — nenhuma página fora do /lab puxa este arquivo.
// Renderer, luz e a classe Agent seguem design/agents3d/stage.js (mesmo look
// do deck: ACES, sRGB, key quente + rim âmbar).
import * as THREE from 'three';
import WebGL from 'three/examples/jsm/capabilities/WebGL.js';
import { GLTFLoader, type GLTF, type GLTFLoaderPlugin } from 'three/examples/jsm/loaders/GLTFLoader.js';

export { THREE };

// Os cenários da home mantêm a imagem estática se o navegador não puder criar o contexto.
export const hasWebGL = typeof window !== 'undefined' && WebGL.isWebGLAvailable();

export const AGENT_NAMES = ['bugadeiro', 'vigia', 'grafos', 'helm', 'jeronimo', 'indice', 'gabriel'] as const;
export type AgentName = (typeof AGENT_NAMES)[number];

export const COLORS = {
	bg4: 0x201d29,
	amber: 0xdea627,
	pager: 0xc83ea7,
	violet: 0x9650c0,
	ok: 0x7fb886,
	fg: 0xf4f2f8,
	recede: 0x2c2936,
};

export function prefersReducedMotion(): boolean {
	return (
		typeof window !== 'undefined' &&
		typeof window.matchMedia === 'function' &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

// ---------------------------------------------------------------- stage

interface StageOpts {
	fov?: number;
	exposure?: number;
	onFrame?: (dt: number, t: number) => void;
	onResize?: (w: number, h: number, camera: THREE.PerspectiveCamera) => void;
}

// Palco: renderer + cena + câmera, com loop que só roda enquanto o canvas
// está na tela e a aba visível. Em reduced-motion o loop não roda: quem usa
// chama `render()` quando o estado muda.
export class LabStage {
	renderer: THREE.WebGLRenderer;
	scene = new THREE.Scene();
	camera: THREE.PerspectiveCamera;
	reduced = prefersReducedMotion();
	private el: HTMLElement;
	private opts: StageOpts;
	private clock = new THREE.Clock(false);
	private raf = 0;
	private visible = false;
	private io: IntersectionObserver;
	private ro: ResizeObserver;
	private onVis = () => this.sync();

	constructor(el: HTMLElement, opts: StageOpts = {}) {
		this.el = el;
		this.opts = opts;
		const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.toneMappingExposure = opts.exposure ?? 1.25;
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		const canvas = renderer.domElement;
		// pan-y: arrastar na vertical rola a página; toque vira clique.
		Object.assign(canvas.style, {
			position: 'absolute',
			inset: '0',
			width: '100%',
			height: '100%',
			display: 'block',
			touchAction: 'pan-y',
		});
		el.prepend(canvas);
		this.renderer = renderer;

		this.camera = new THREE.PerspectiveCamera(opts.fov ?? 28, 1, 0.1, 100);
		this.scene.add(new THREE.HemisphereLight(0xf4f2f8, 0x2c2936, 1.9));
		const key = new THREE.DirectionalLight(0xfff1de, 2.8);
		key.position.set(-3, 6, 4.5);
		key.castShadow = true;
		key.shadow.mapSize.set(1024, 1024);
		Object.assign(key.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, near: 0.5, far: 30 });
		key.shadow.radius = 4;
		this.scene.add(key);
		const rim = new THREE.DirectionalLight(0xdea627, 1.6);
		rim.position.set(4, 3, -4);
		this.scene.add(rim);

		this.ro = new ResizeObserver(() => this.resize());
		this.ro.observe(el);
		this.resize();

		this.io = new IntersectionObserver(([entry]) => {
			this.visible = entry.isIntersecting;
			this.sync();
		});
		this.io.observe(el);
		document.addEventListener('visibilitychange', this.onVis);
	}

	get canvas() {
		return this.renderer.domElement;
	}

	resize() {
		const w = this.el.clientWidth || 1;
		const h = this.el.clientHeight || 1;
		this.renderer.setSize(w, h, false);
		this.camera.aspect = w / h;
		this.opts.onResize?.(w, h, this.camera);
		this.camera.updateProjectionMatrix();
		this.render();
	}

	render() {
		this.renderer.render(this.scene, this.camera);
	}

	// Em reduced-motion, gesto disparado pelo usuário ainda anima: o loop roda
	// só durante a janela pedida e para sozinho.
	private burstUntil = 0;
	burst(ms: number) {
		this.burstUntil = Math.max(this.burstUntil, performance.now() + ms);
		this.sync();
	}

	private sync() {
		const run =
			this.visible &&
			!document.hidden &&
			(!this.reduced || performance.now() < this.burstUntil);
		if (run && !this.raf) {
			this.clock.start();
			const tick = () => {
				if (this.reduced && performance.now() >= this.burstUntil) {
					this.raf = 0;
					this.clock.stop();
					this.render();
					return;
				}
				this.raf = requestAnimationFrame(tick);
				const dt = Math.min(this.clock.getDelta(), 0.05);
				this.opts.onFrame?.(dt, this.clock.elapsedTime);
				this.render();
			};
			this.raf = requestAnimationFrame(tick);
		} else if (!run && this.raf) {
			cancelAnimationFrame(this.raf);
			this.raf = 0;
			this.clock.stop();
		}
	}

	// Objeto 3D sob o ponto (clientX/Y). Devolve o primeiro hit.
	pick(clientX: number, clientY: number, targets: THREE.Object3D[]) {
		const r = this.canvas.getBoundingClientRect();
		const ndc = new THREE.Vector2(
			((clientX - r.left) / r.width) * 2 - 1,
			-((clientY - r.top) / r.height) * 2 + 1,
		);
		const ray = new THREE.Raycaster();
		ray.setFromCamera(ndc, this.camera);
		return ray.intersectObjects(targets, true)[0] ?? null;
	}

	dispose() {
		cancelAnimationFrame(this.raf);
		this.io.disconnect();
		this.ro.disconnect();
		document.removeEventListener('visibilitychange', this.onVis);
		this.scene.traverse((o) => {
			const m = o as THREE.Mesh;
			m.geometry?.dispose();
			const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
			mats.forEach((mat) => {
				Object.values(mat).forEach((v) => (v as THREE.Texture)?.isTexture && (v as THREE.Texture).dispose());
				mat.dispose();
			});
		});
		this.renderer.dispose();
		this.canvas.remove();
	}
}

// Toque/clique sem brigar com o scroll: só conta como tap se o dedo quase não
// andou. Hover (mouse) é opcional.
export function bindTap(
	canvas: HTMLCanvasElement,
	onTap: (x: number, y: number) => void,
	onHover?: (x: number, y: number) => void,
) {
	let start: { x: number; y: number; t: number } | null = null;
	const down = (e: PointerEvent) => {
		start = { x: e.clientX, y: e.clientY, t: performance.now() };
	};
	const up = (e: PointerEvent) => {
		if (!start) return;
		const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
		if (moved < 10 && performance.now() - start.t < 600) onTap(e.clientX, e.clientY);
		start = null;
	};
	const move = (e: PointerEvent) => {
		if (e.pointerType === 'mouse') onHover?.(e.clientX, e.clientY);
	};
	const cancel = () => (start = null);
	canvas.addEventListener('pointerdown', down);
	canvas.addEventListener('pointerup', up);
	canvas.addEventListener('pointercancel', cancel);
	canvas.addEventListener('pointermove', move);
	return () => {
		canvas.removeEventListener('pointerdown', down);
		canvas.removeEventListener('pointerup', up);
		canvas.removeEventListener('pointercancel', cancel);
		canvas.removeEventListener('pointermove', move);
	};
}

// Pedestal: caixa baixa bg-4 com aresta âmbar.
export function plinth(w: number, d: number, h = 0.22) {
	const box = new THREE.Mesh(
		new THREE.BoxGeometry(w, h, d),
		new THREE.MeshStandardMaterial({ color: COLORS.bg4, roughness: 0.9 }),
	);
	box.position.y = -h / 2;
	box.receiveShadow = true;
	box.add(
		new THREE.LineSegments(
			new THREE.EdgesGeometry(box.geometry),
			new THREE.LineBasicMaterial({ color: COLORS.amber, transparent: true, opacity: 0.55 }),
		),
	);
	return box;
}

// ---------------------------------------------------------------- agents

// O .glb é pequeno (~50KB) e fica em cache por nome; cada uso faz o próprio
// parse, então o mesmo agente pode estar em duas cenas sem clonar rig.
const glbCache = new Map<string, Promise<ArrayBuffer>>();

function fetchGLB(name: AgentName) {
	let p = glbCache.get(name);
	if (!p) {
		p = fetch(`/models/agents/${name}.glb`).then((r) => {
			if (!r.ok) throw new Error(`${name}.glb: ${r.status}`);
			return r.arrayBuffer();
		});
		glbCache.set(name, p);
	}
	return p;
}

export async function loadAgent(name: AgentName): Promise<Agent> {
	const buf = await fetchGLB(name);
	const loader = new GLTFLoader();
	// Textura embutida vira blob: URL. O ImageBitmapLoader padrão busca via
	// fetch (connect-src), que a CSP não libera pra blob:; <img> (img-src) libera.
	loader.register((parser) => {
		(parser as unknown as { textureLoader: THREE.Loader }).textureLoader = new THREE.TextureLoader(
			parser.options.manager,
		);
		return { name: 'lab_img_textures' } as unknown as GLTFLoaderPlugin;
	});
	const gltf = await new Promise<GLTF>((res, rej) => loader.parse(buf, '/', res, rej));
	return new Agent(name, gltf);
}

// Um agente no palco. `root` é o grupo que a cena move e gira; o modelo vem
// virado pra +Z. idle e blink rodam sempre; sway sai em crossfade quando entra
// um quirk e volta no fim (mesma receita do stage.js do agents3d).
export class Agent {
	name: AgentName;
	root = new THREE.Group();
	model: THREE.Group;
	mixer: THREE.AnimationMixer;
	actions: Record<string, THREE.AnimationAction> = {};
	quirks: string[] = [];
	private current: THREE.AnimationAction | null = null;
	private edges: THREE.LineSegments[] = [];
	onQuirkEnd?: () => void;

	constructor(name: AgentName, gltf: GLTF) {
		this.name = name;
		this.model = gltf.scene;
		this.model.rotation.y = Math.PI;
		this.root.add(this.model);
		this.root.userData.agent = this;
		this.model.traverse((o) => {
			const mesh = o as THREE.Mesh;
			if (!mesh.isMesh) return;
			mesh.castShadow = mesh.receiveShadow = true;
			const lines = new THREE.LineSegments(
				new THREE.EdgesGeometry(mesh.geometry),
				new THREE.LineBasicMaterial({ color: COLORS.fg, transparent: true, opacity: 0.85 }),
			);
			lines.visible = false;
			lines.raycast = () => {};
			mesh.add(lines);
			this.edges.push(lines);
		});
		this.mixer = new THREE.AnimationMixer(this.model);
		for (const clip of gltf.animations) {
			const a = (this.actions[clip.name] = this.mixer.clipAction(clip));
			if (clip.name.startsWith('quirk_')) {
				a.setLoop(THREE.LoopOnce, 1);
				a.clampWhenFinished = true;
				this.quirks.push(clip.name);
			} else a.play();
		}
		this.mixer.addEventListener('finished', (e) => {
			if (e.action !== this.current) return;
			const sway = this.actions.sway;
			if (sway) {
				sway.reset().play();
				this.current.crossFadeTo(sway, 0.35, false);
			}
			this.current = null;
			this.onQuirkEnd?.();
		});
		this.mixer.update(0);
	}

	get busy() {
		return !!this.current;
	}

	play(name?: string) {
		const clip = name ?? this.quirks[Math.floor(Math.random() * this.quirks.length)];
		const q = this.actions[clip];
		if (!q || this.current) return null;
		this.current = q;
		q.reset().play();
		this.actions.sway?.crossFadeTo(q, 0.3, false);
		return clip;
	}

	setEdges(on: boolean) {
		this.edges.forEach((l) => (l.visible = on));
	}

	update(dt: number) {
		this.mixer.update(dt);
	}
}

export function agentFromObject(o: THREE.Object3D | null): Agent | null {
	let cur: THREE.Object3D | null = o;
	while (cur) {
		if (cur.userData.agent) return cur.userData.agent as Agent;
		cur = cur.parent;
	}
	return null;
}
