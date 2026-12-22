import React, { useEffect, useRef, useState } from 'react';
import { MDXRemote } from 'next-mdx-remote';

import { Elements as BlogElements } from '~/components/Blog/Styles';
import { useT } from '~/lib/i18n';
import type { PresentationItem } from '~/lib/presentations-static-props';
import { derivePreview, previewLabel } from '~/lib/preview';
import { deckAutoAdvance, trackAutoplay } from './CoverAutoplay';
import { TalkCover } from './TalkCover';
import { OP } from './tokens';

// Player inline de uma talk. Capa primeiro, sempre:
// - sem `autoLoad`: mostra a capa com `$ play <slug>`; o embed só monta no
//   clique (facade: nada de baixar Google Slides/YouTube sem pedir).
// - com `autoLoad`: monta o embed na hora, com a capa por baixo servindo de
//   skeleton até o iframe carregar.
// Se o embed não responde em EMBED_TIMEOUT_MS, a capa volta com o link pro
// original. O link "abrir original" fica na barra o tempo todo.

const EMBED_TIMEOUT_MS = 12000;

type Embed = { src: string; allow?: string; height?: number };

function embedOf(p: PresentationItem): Embed | null {
	const preview = p.preview;
	if (!preview) return null;
	switch (preview.type) {
		case 'google-slides':
			return { src: preview.slidesEmbedUrl };
		case 'youtube':
			return {
				src: `https://www.youtube-nocookie.com/embed/${preview.youtubeId}?autoplay=1`,
				allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
			};
		case 'spotify':
			return {
				src: preview.spotifyEmbedUrl,
				allow: 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture',
				height: 232,
			};
		case 'canva':
			return { src: preview.canvaEmbedUrl, allow: 'clipboard-write' };
		case 'pdf':
			return { src: preview.pdfUrl };
		case 'local-iframe':
			return { src: preview.deckUrl, allow: 'fullscreen' };
		default:
			return null;
	}
}

export function PresentationPreview({
	presentation,
	title = presentation.title,
	poster = presentation.thumbnail,
	autoLoad = false,
	onPlay,
}: {
	presentation: PresentationItem;
	title?: string;
	/** Capa. Default: `presentation.thumbnail`. */
	poster?: string;
	autoLoad?: boolean;
	/** Chamado quando a pessoa dá play na capa. */
	onPlay?: () => void;
}) {
	const t = useT();
	const [active, setActive] = useState(!poster);
	const [loaded, setLoaded] = useState(false);
	const [stalled, setStalled] = useState(false);
	const embed = embedOf(presentation);
	const original = presentation.contentUrl || presentation.url;
	const slug = presentation.slug || 'talk';

	// autoLoad monta o iframe só depois da hidratação: um iframe vindo do HTML
	// estático pode terminar de carregar antes do React ligar o onLoad, e aí a
	// capa nunca sairia da frente.
	useEffect(() => {
		if (autoLoad) setActive(true);
	}, [autoLoad]);

	useEffect(() => {
		if (!active || loaded || !embed) return;
		const id = window.setTimeout(() => setStalled(true), EMBED_TIMEOUT_MS);
		return () => window.clearTimeout(id);
	}, [active, loaded, embed]);

	// Deck local já aberto (autoLoad): com o mouse parado em cima ele passa os
	// slides sozinho. Clicou dentro pra usar ← →, o controle é da pessoa até
	// o mouse sair.
	const boxRef = useRef<HTMLDivElement>(null);
	const frameRef = useRef<HTMLIFrameElement>(null);
	const isDeck = presentation.preview?.type === 'local-iframe';
	useEffect(() => {
		const box = boxRef.current;
		if (!box || !active || !loaded || !isDeck) return;
		if (window.matchMedia?.('(hover: none)').matches) return;
		if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
		let timer = 0;
		let stop: (() => void) | null = null;
		const halt = () => {
			window.clearTimeout(timer);
			stop?.();
			stop = null;
		};
		const enter = () => {
			halt();
			timer = window.setTimeout(() => {
				if (document.activeElement === frameRef.current) return;
				stop = deckAutoAdvance(frameRef.current);
				trackAutoplay(slug, 'local-iframe', 'hover');
			}, 450);
		};
		const took = () => window.setTimeout(() => document.activeElement === frameRef.current && halt(), 0);
		box.addEventListener('pointerenter', enter);
		box.addEventListener('pointerleave', halt);
		window.addEventListener('blur', took);
		return () => {
			halt();
			box.removeEventListener('pointerenter', enter);
			box.removeEventListener('pointerleave', halt);
			window.removeEventListener('blur', took);
		};
	}, [active, loaded, isDeck, slug]);

	if (!presentation.preview) return null;

	const tag = (
		<div
			style={{
				position: 'absolute',
				top: -1,
				left: -1,
				right: -1,
				display: 'flex',
				justifyContent: 'space-between',
				gap: 8,
				fontFamily: OP.font,
				fontSize: 10,
				letterSpacing: '0.08em',
				zIndex: 3,
				pointerEvents: 'none',
			}}>
			<span
				style={{
					color: OP.amber,
					padding: '3px 9px',
					background: OP.bg,
					border: `1px solid ${OP.rule2}`,
					minWidth: 0,
					overflow: 'hidden',
					textOverflow: 'ellipsis',
					whiteSpace: 'nowrap',
				}}>
				~/talks/{slug} · {previewLabel(presentation.preview.type)}
			</span>
			{original && (
				<a
					href={original}
					target="_blank"
					rel="noreferrer noopener"
					style={{
						pointerEvents: 'auto',
						color: OP.fg,
						padding: '3px 9px',
						background: OP.bg,
						border: `1px solid ${OP.rule2}`,
						textDecoration: 'none',
						whiteSpace: 'nowrap',
						flexShrink: 0,
					}}>
					{t('common.confer')}
				</a>
			)}
		</div>
	);

	if (presentation.preview.type === 'github-readme') {
		return (
			<div
				style={{
					marginTop: 16,
					padding: '20px 22px',
					border: `1px solid ${OP.rule2}`,
					background: OP.bg2,
					position: 'relative',
				}}>
				{tag}
				<div className="prose prose-sm dark:prose-invert" style={{ marginTop: 14 }}>
					<BlogElements />
					<MDXRemote {...presentation.preview.mdx} />
				</div>
			</div>
		);
	}
	if (!embed) return null;

	const audio = !!embed.height;
	const showCover = !!poster && (!active || !loaded || stalled);

	return (
		<div
			ref={boxRef}
			className="op-pp"
			style={{
				marginTop: 16,
				width: '100%',
				aspectRatio: audio && active ? 'auto' : '16 / 9',
				height: audio && active ? embed.height : undefined,
				border: `1px solid ${OP.rule2}`,
				background: OP.bg2,
				position: 'relative',
			}}>
			{tag}
			{showCover && (
				<TalkCover
					src={poster}
					sizes="(max-width: 1200px) 100vw, 1200px"
					alt={title}
					eager={autoLoad}
					dim={active ? 0.55 : 0.25}
					ratio="auto"
					style={{ position: 'absolute', inset: 0, zIndex: 1 }}
					autoplay={active ? undefined : { slug, preview: derivePreview(presentation) }}
				/>
			)}
			{active && !stalled && (
				<iframe
					ref={frameRef}
					src={embed.src}
					title={title}
					allow={embed.allow}
					allowFullScreen
					referrerPolicy="strict-origin-when-cross-origin"
					loading={autoLoad ? 'eager' : 'lazy'}
					onLoad={() => setLoaded(true)}
					style={{
						position: 'absolute',
						inset: 0,
						width: '100%',
						height: '100%',
						border: 0,
						background: OP.bg2,
						zIndex: 2,
						opacity: loaded ? 1 : 0,
						transition: 'opacity 400ms ease',
					}}
				/>
			)}
			{!active && (
				<button
					type="button"
					className="op-pp-play"
					aria-label={`${t('common.open')}: ${title}`}
					onClick={() => {
						setActive(true);
						onPlay?.();
					}}>
					<span className="op-pp-dot">▶</span>
					<span className="op-pp-cmd">$ play {slug}</span>
				</button>
			)}
			{active && !loaded && !stalled && poster && (
				<span className="op-pp-status" aria-live="polite">
					{t('common.loading')}
				</span>
			)}
			{stalled && (
				<div className="op-pp-status op-pp-stalled" role="status">
					<span>{t('common.previewUnavailable')}</span>
					{original && (
						<a href={original} target="_blank" rel="noreferrer noopener">
							{t('common.confer')}
						</a>
					)}
				</div>
			)}
			<style jsx global>{`
				.op-pp-play {
					position: absolute;
					inset: 0;
					z-index: 2;
					display: flex;
					flex-direction: column;
					align-items: center;
					justify-content: center;
					gap: 14px;
					background: transparent;
					border: 0;
					cursor: pointer;
					font-family: ${OP.font};
					color: ${OP.fg};
				}
				.op-pp-dot {
					width: 64px;
					height: 64px;
					border-radius: 99px;
					display: grid;
					place-items: center;
					background: ${OP.amber};
					color: ${OP.bg};
					font-size: 20px;
					transition: transform 200ms ease;
				}
				.op-pp-cmd {
					font-size: 13px;
					letter-spacing: 0.06em;
					padding: 4px 10px;
					background: rgba(9, 8, 13, 0.78);
				}
				.op-pp-play:hover .op-pp-dot,
				.op-pp-play:focus-visible .op-pp-dot {
					transform: scale(1.08);
				}
				.op-pp-play:focus-visible {
					outline: 2px solid ${OP.amber};
					outline-offset: -2px;
				}
				.op-pp-status {
					position: absolute;
					left: 12px;
					bottom: 12px;
					z-index: 3;
					font-family: ${OP.font};
					font-size: 11px;
					letter-spacing: 0.08em;
					color: ${OP.dim};
					background: rgba(9, 8, 13, 0.8);
					padding: 4px 10px;
				}
				.op-pp-stalled {
					right: 12px;
					display: flex;
					flex-wrap: wrap;
					gap: 10px;
					align-items: center;
					justify-content: space-between;
					font-family: ${OP.sans};
					font-size: 13px;
					letter-spacing: 0;
					color: ${OP.fg};
				}
				.op-pp-stalled a {
					font-family: ${OP.font};
					color: ${OP.bg};
					background: ${OP.amber};
					padding: 6px 12px;
					text-decoration: none;
				}
			`}</style>
		</div>
	);
}
