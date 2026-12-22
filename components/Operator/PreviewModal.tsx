import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { TalkCover } from './TalkCover';
import { OP } from './tokens';
import type { NormalizedPreview } from '~/lib/preview';
import { useT } from '~/lib/i18n';

interface PreviewModalProps {
	open: boolean;
	onClose: () => void;
	title: string;
	tag?: { label: string; color: string };
	meta?: string;
	preview: NormalizedPreview | null;
	/** Capa da talk: aparece enquanto o embed carrega e fica se ele falhar. */
	thumbnail?: string;
	href: string;
	/** Disparado no clique do CTA principal (ex.: `presentation_played`). */
	onCtaClick?: () => void;
	/** Link extra no rodapé (ex.: página da talk). */
	secondary?: { href: string; label: string; onClick?: () => void };
}

// Modal de preview: iframe do material + CTA "conferir ↗". Portal pra body
// pra escapar de containing blocks (mesmo motivo do MobileMenuDrawer).
// Fecha em backdrop click / ESC / close button.
export function PreviewModal({
	open,
	onClose,
	title,
	tag,
	meta,
	preview,
	thumbnail,
	href,
	onCtaClick,
	secondary,
}: PreviewModalProps) {
	const t = useT();
	const [mounted, setMounted] = useState(false);
	const closeRef = useRef<HTMLButtonElement>(null);
	const [loaded, setLoaded] = useState(false);
	const [stalled, setStalled] = useState(false);

	// Cada abertura (ou troca de material) recomeça o ciclo capa → embed.
	useEffect(() => {
		setLoaded(false);
		setStalled(false);
		if (!open || !preview) return;
		const id = window.setTimeout(() => setStalled(true), 12000);
		return () => window.clearTimeout(id);
	}, [open, preview]);

	useEffect(() => {
		setMounted(true);
	}, []);

	useEffect(() => {
		if (!open) return;
		document.body.style.overflow = 'hidden';
		// Foco vai pro fechar e volta pra quem abriu (teclado não se perde).
		const opener = document.activeElement as HTMLElement | null;
		closeRef.current?.focus();
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		window.addEventListener('keydown', onKey);
		return () => {
			document.body.style.overflow = '';
			window.removeEventListener('keydown', onKey);
			opener?.focus?.();
		};
	}, [open, onClose]);

	if (!mounted || !open) return null;

	const isAudio = preview?.kind === 'spotify';
	const fallback = stalled || !preview;

	const node = (
		<div
			onClick={onClose}
			role="dialog"
			aria-modal="true"
			aria-label={title}
			style={{
				position: 'fixed',
				inset: 0,
				background: 'rgba(11, 8, 18, 0.85)',
				backdropFilter: 'blur(6px)',
				zIndex: 40,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				padding: '24px 16px',
				fontFamily: OP.font,
			}}>
			<div
				onClick={(e) => e.stopPropagation()}
				style={{
					background: OP.bg2,
					border: `1px solid ${OP.rule2}`,
					maxWidth: 1100,
					width: '100%',
					maxHeight: '90vh',
					display: 'flex',
					flexDirection: 'column',
					boxShadow: '0 30px 80px rgba(0,0,0,0.5)',
				}}>
				{/* HEADER */}
				<header
					style={{
						display: 'flex',
						alignItems: 'center',
						gap: 12,
						padding: '14px 18px',
						borderBottom: `1px solid ${OP.rule}`,
						background: 'rgba(17,14,27,0.6)',
					}}>
					<span style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
						<span style={{ width: 9, height: 9, borderRadius: '50%', background: OP.pager }} />
						<span style={{ width: 9, height: 9, borderRadius: '50%', background: OP.amber }} />
						<span style={{ width: 9, height: 9, borderRadius: '50%', background: OP.ok }} />
					</span>
					{tag && (
						<span
							style={{
								fontSize: 10,
								color: tag.color,
								border: `1px solid ${tag.color}`,
								padding: '2px 8px',
								letterSpacing: '0.12em',
								flexShrink: 0,
							}}>
							{tag.label}
						</span>
					)}
					<span
						style={{
							fontSize: 12,
							color: OP.fg,
							flex: 1,
							minWidth: 0,
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						}}>
						{title}
					</span>
					{meta && (
						<span
							className="op-modal-meta"
							style={{ fontSize: 11, color: OP.dim, flexShrink: 0 }}>
							{meta}
						</span>
					)}
					<button
						ref={closeRef}
						type="button"
						onClick={onClose}
						aria-label={t('common.close')}
						style={{
							background: 'transparent',
							border: `1px solid ${OP.rule2}`,
							color: OP.amber,
							fontFamily: OP.font,
							fontSize: 13,
							padding: '4px 10px',
							cursor: 'pointer',
							letterSpacing: '0.08em',
							flexShrink: 0,
						}}>
						[ × ]
					</button>
				</header>

				{/* BODY: capa por baixo, embed por cima quando carregar */}
				<div
					style={{
						flex: 1,
						minHeight: 0,
						background: '#000',
						overflow: 'auto',
					}}>
					{preview || thumbnail ? (
						<div
							style={{
								width: '100%',
								height: isAudio ? 232 : 'min(70vh, 620px)',
								position: 'relative',
							}}>
							{thumbnail && (!loaded || stalled || !preview) && (
								<TalkCover
									src={thumbnail}
									sizes="(max-width: 1200px) 100vw, 1200px"
									alt={title}
									eager
									ratio="auto"
									dim={0.5}
									style={{ position: 'absolute', inset: 0 }}>
									<span
										style={{
											position: 'absolute',
											left: 16,
											bottom: 16,
											right: 16,
											fontFamily: fallback ? OP.sans : OP.font,
											fontSize: fallback ? 14 : 11,
											letterSpacing: fallback ? 0 : '0.08em',
											color: fallback ? OP.fg : OP.dim,
										}}>
										{fallback ? t('common.previewUnavailable') : t('common.loading')}
									</span>
								</TalkCover>
							)}
							{preview && !stalled && (
								<iframe
									title={title}
									src={preview.src}
									referrerPolicy="strict-origin-when-cross-origin"
									allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
									allowFullScreen
									onLoad={() => setLoaded(true)}
									style={{
										position: 'absolute',
										inset: 0,
										width: '100%',
										height: '100%',
										border: 0,
										background: '#000',
										opacity: loaded || !thumbnail ? 1 : 0,
										transition: 'opacity 400ms ease',
									}}
								/>
							)}
						</div>
					) : (
						<div
							style={{
								padding: '48px 24px',
								textAlign: 'center',
								fontFamily: OP.sans,
								fontSize: 14,
								color: OP.dim,
							}}>
							{t('common.previewUnavailable')}
						</div>
					)}
				</div>

				{/* FOOTER — CTA */}
				<footer
					style={{
						display: 'flex',
						justifyContent: 'space-between',
						alignItems: 'center',
						gap: 12,
						padding: '14px 18px',
						borderTop: `1px solid ${OP.rule}`,
						background: 'rgba(17,14,27,0.6)',
					}}>
					<span style={{ fontSize: 11, color: OP.dim, letterSpacing: '0.06em' }}>
						$ open {preview?.kind || 'external'}
					</span>
					<span style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
					{secondary && (
						<a
							href={secondary.href}
							onClick={secondary.onClick}
							style={{
								fontFamily: OP.font,
								fontSize: 13,
								color: OP.fg,
								padding: '8px 18px',
								textDecoration: 'none',
								letterSpacing: '0.08em',
								border: `1px solid ${OP.rule2}`,
							}}>
							{secondary.label}
						</a>
					)}
					<a
						href={href}
						target="_blank"
						rel="noreferrer noopener"
						onClick={onCtaClick}
						style={{
							fontFamily: OP.font,
							fontSize: 13,
							color: OP.bg,
							background: OP.amber,
							padding: '8px 18px',
							textDecoration: 'none',
							letterSpacing: '0.08em',
							border: `1px solid ${OP.amber}`,
							fontWeight: 500,
						}}>
						{t('common.confer')}
					</a>
					</span>
				</footer>
			</div>

			<style jsx>{`
				@media (max-width: 600px) {
					:global(.op-modal-meta) {
						display: none !important;
					}
				}
			`}</style>
		</div>
	);

	return createPortal(node, document.body);
}
