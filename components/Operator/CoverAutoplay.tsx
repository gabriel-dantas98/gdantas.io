import React, { useEffect, useRef, useState } from 'react';
import posthog from 'posthog-js';

// Camada que toca a talk atrás da capa. Desktop: depois de HOVER_MS com o
// mouse parado em cima. Toque: quando o card fica quase todo visível por
// VIEW_MS, e só um card toca por vez na página inteira. Some no mouseleave
// ou quando o card sai do centro. Com reduced-motion não faz nada.
// O iframe não recebe clique (pointer-events: none): o card continua sendo
// o link/botão de sempre.

const HOVER_MS = 450;
const VIEW_MS = 900;

const DECK_STEP_MS = 3200;

let stopCurrent: (() => void) | null = null;
const tracked = new Set<string>();

export function trackAutoplay(slug: string, kind: string, trigger: 'hover' | 'view') {
	if (tracked.has(slug)) return;
	tracked.add(slug);
	posthog.capture('talk_preview_autoplayed', { slug, kind, trigger });
}

/**
 * Deck local (mesma origem) não tem modo automático: a gente aperta → por
 * ele a cada DECK_STEP_MS. Devolve a função que para.
 */
export function deckAutoAdvance(frame: HTMLIFrameElement | null): () => void {
	const id = window.setInterval(() => {
		try {
			const w = frame?.contentWindow as (Window & typeof globalThis) | null | undefined;
			w?.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		} catch {
			// origem diferente: não tem como apertar a tecla, fica parado
		}
	}, DECK_STEP_MS);
	return () => window.clearInterval(id);
}

export function CoverAutoplay({
	host,
	src,
	slug,
	kind,
	title,
}: {
	/** O elemento da capa (escuta hover e visibilidade nele). */
	host: React.RefObject<HTMLElement>;
	/** URL do embed em modo automático; null = só zoom na capa. */
	src: string | null;
	slug: string;
	kind: string;
	title: string;
}) {
	const [on, setOn] = useState(false);
	const [loaded, setLoaded] = useState(false);
	const stop = useRef(() => setOn(false));

	useEffect(() => {
		const el = host.current;
		if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
		let timer = 0;
		const start = (trigger: 'hover' | 'view') => {
			window.clearTimeout(timer);
			timer = window.setTimeout(
				() => {
					if (stopCurrent && stopCurrent !== stop.current) stopCurrent();
					stopCurrent = stop.current;
					setOn(true);
					trackAutoplay(slug, kind, trigger);
				},
				trigger === 'hover' ? HOVER_MS : VIEW_MS,
			);
		};
		const end = () => {
			window.clearTimeout(timer);
			if (stopCurrent === stop.current) stopCurrent = null;
			setOn(false);
		};

		const touch = window.matchMedia?.('(hover: none)').matches;
		if (!touch) {
			// Escuta no pai: em alguns cards um botão/overlay fica por cima da capa.
			const zone = el.parentElement ?? el;
			const enter = () => start('hover');
			zone.addEventListener('pointerenter', enter);
			zone.addEventListener('pointerleave', end);
			return () => {
				zone.removeEventListener('pointerenter', enter);
				zone.removeEventListener('pointerleave', end);
				end();
			};
		}
		const io = new IntersectionObserver(
			([e]) => (e.intersectionRatio >= 0.85 ? start('view') : end()),
			{ threshold: [0, 0.85] },
		);
		io.observe(el);
		return () => {
			io.disconnect();
			end();
		};
	}, [host, slug, kind]);

	useEffect(() => {
		if (!on) setLoaded(false);
	}, [on]);

	const frameRef = useRef<HTMLIFrameElement>(null);
	useEffect(() => {
		if (!on || !loaded || kind !== 'local-iframe') return;
		return deckAutoAdvance(frameRef.current);
	}, [on, loaded, kind]);

	if (!on) return null;
	if (!src) return <div aria-hidden className="op-cover-kb" />;
	return (
		<iframe
			ref={frameRef}
			src={src}
			title={title}
			tabIndex={-1}
			aria-hidden
			allow="autoplay; encrypted-media"
			onLoad={() => setLoaded(true)}
			style={{
				position: 'absolute',
				inset: 0,
				width: '100%',
				height: '100%',
				border: 0,
				pointerEvents: 'none',
				background: 'transparent',
				opacity: loaded ? 1 : 0,
				transition: 'opacity 500ms ease',
			}}
		/>
	);
}
