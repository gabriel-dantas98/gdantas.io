// Palco three.js compartilhado entre o preview (preview.html) e a cena do GIF (scene.html):
// renderer igual ao do deck, luzes, pedestal, carregamento dos agentes e o tocador de quirks.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export { THREE };

// Onde os .glb moram. A cópia publicada como Artifact troca só esta função (o host não serve .glb).
export async function fetchGLB(name) {
	const r = await fetch(`./out/${name}.glb`);
	if (!r.ok) throw new Error(`out/${name}.glb: ${r.status}`);
	return r.arrayBuffer();
}

// Mesmo renderer do motor do deck: ACES, sRGB, sombras suaves.
export function createStage(el, { size, exposure = 1.25 } = {}) {
	const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!size });
	renderer.setPixelRatio(size ? 1 : Math.min(devicePixelRatio, 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = exposure;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	el.prepend(renderer.domElement);

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
	scene.add(new THREE.HemisphereLight(0xf4f2f8, 0x2c2936, 1.9));
	const key = new THREE.DirectionalLight(0xfff1de, 2.8);
	key.position.set(-2.5, 4, 3.5);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	Object.assign(key.shadow.camera, { left: -5, right: 5, top: 3, bottom: -3 });
	key.shadow.radius = 4;
	scene.add(key);
	const rim = new THREE.DirectionalLight(0xdea627, 1.6);
	rim.position.set(3, 2.5, -3);
	scene.add(rim);

	const stage = { renderer, scene, camera, onResize: null };
	const setSize = (w, h) => {
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		stage.onResize?.(w, h);
		camera.updateProjectionMatrix();
	};
	if (size) {
		setSize(...size);
	} else {
		new ResizeObserver(() => setSize(el.clientWidth, el.clientHeight)).observe(el);
		setSize(el.clientWidth, el.clientHeight);
	}
	return stage;
}

// Pedestal: caixa baixa bg-4 com a aresta de cima em âmbar.
export function plinth(w, d) {
	const box = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), new THREE.MeshStandardMaterial({ color: 0x201d29, roughness: 0.9 }));
	box.position.y = -0.11;
	box.receiveShadow = true;
	box.add(new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color: 0xdea627, transparent: true, opacity: 0.55 })));
	return box;
}

export async function loadAgent(name) {
	const buf = await fetchGLB(name);
	const gltf = await new Promise((res, rej) => new GLTFLoader().parse(buf, './', res, rej));
	return new Agent(name, gltf, buf.byteLength);
}

// Um agente no palco. root é o grupo que a cena posiciona e gira; o modelo vem virado pra +Z
// (modelos em blocos olham pra -Z).
// Camadas: idle e blink rodam sempre; sway sai em crossfade quando entra um quirk e volta no fim.
export class Agent {
	constructor(name, gltf, bytes) {
		this.name = name;
		this.bytes = bytes;
		this.root = new THREE.Group();
		this.model = gltf.scene;
		this.model.rotation.y = Math.PI;
		this.root.add(this.model);
		this.edges = [];
		this.model.traverse((o) => {
			if (!o.isMesh) return;
			o.castShadow = o.receiveShadow = true;
			const lines = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry), new THREE.LineBasicMaterial({ color: 0xf4f2f8, transparent: true, opacity: 0.85 }));
			lines.visible = false;
			o.add(lines);
			this.edges.push(lines);
		});
		this.mixer = new THREE.AnimationMixer(this.model);
		this.actions = {};
		this.quirks = [];
		for (const clip of gltf.animations) {
			const a = (this.actions[clip.name] = this.mixer.clipAction(clip));
			if (clip.name.startsWith('quirk_')) {
				a.setLoop(THREE.LoopOnce, 1);
				a.clampWhenFinished = true;
				this.quirks.push(clip.name);
			} else a.play();
		}
		// Instante do piscar: o segundo keyframe da pálpebra.
		this.blinkAt = gltf.animations.find((c) => c.name === 'blink')?.tracks[0].times[1] ?? 0;
		this.current = null;
		this.auto = false;
		this.mixer.addEventListener('finished', (e) => {
			if (e.action !== this.current) return;
			this.actions.sway.reset().play();
			this.current.crossFadeTo(this.actions.sway, 0.35, false);
			this.current = null;
			this.schedule();
		});
	}
	play(name) {
		const q = this.actions[name];
		if (!q || this.current) return false;
		clearTimeout(this.timer);
		this.current = q;
		q.reset().play();
		this.actions.sway.crossFadeTo(q, 0.3, false);
		return true;
	}
	// Quirk sorteado a cada 5–9 s enquanto auto estiver ligado.
	setAuto(on) {
		this.auto = on;
		on ? this.schedule() : clearTimeout(this.timer);
	}
	schedule() {
		clearTimeout(this.timer);
		if (!this.auto || !this.quirks.length) return;
		this.timer = setTimeout(() => this.play(this.quirks[Math.floor(Math.random() * this.quirks.length)]), 5000 + Math.random() * 4000);
	}
	blink() {
		this.actions.blink.time = this.blinkAt - 0.02;
	}
	setEdges(on) {
		this.edges.forEach((l) => (l.visible = on));
	}
	update(dt) {
		this.mixer.update(dt);
	}
	// Pose determinística (gravação de GIF): fixa tempo e peso de cada clipe em vez de acumular dt.
	// clips: { nome: [tempo, peso] }; clipes fora da lista ficam com peso 0.
	poseAt(clips) {
		for (const [name, a] of Object.entries(this.actions)) {
			const [time, weight] = clips[name] || [0, 0];
			a.enabled = true;
			a.play();
			a.paused = true;
			a.time = time;
			a.setEffectiveWeight(weight);
		}
		this.mixer.update(0);
	}
}
