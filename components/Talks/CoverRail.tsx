import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';

import { OP, TalkCover, useReveal } from '~/components/Operator';
import { useI18n, useT, withLocale } from '~/lib/i18n';
import { resolveTalkCopy } from '~/lib/talk-copy';
import { formatTalkDate, type CatalogTalk } from './catalog';
import { useTalksT } from './i18n';
import { FormatBadge, eyebrow, talkMeta } from './ui';

// Coverflow das capas: scroll horizontal nativo (scroll-snap, funciona com
// trackpad, toque e teclado) e, por cima, cada capa gira em Y conforme a
// distância do centro. A conta roda num rAF a cada scroll e escreve
// transform/opacity direto no DOM. Mouse também arrasta.

const MAX_ROT = 42;

export function CoverRail({ talks }: { talks: CatalogTalk[] }) {
	const t = useT();
	const tt = useTalksT();
	const { locale } = useI18n();
	const headRef = useReveal({ y: 18, scroll: true });
	const trackRef = useRef<HTMLDivElement>(null);
	const [center, setCenter] = useState(0);
	const drag = useRef({ down: false, x: 0, left: 0, moved: 0 });

	const layout = useCallback(() => {
		const track = trackRef.current;
		if (!track) return;
		const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
		const mid = track.scrollLeft + track.clientWidth / 2;
		let best = 0;
		let bestDist = Infinity;
		const items = Array.from(track.children) as HTMLElement[];
		items.forEach((el, i) => {
			const c = el.offsetLeft + el.offsetWidth / 2;
			const o = (c - mid) / el.offsetWidth;
			if (Math.abs(o) < bestDist) {
				bestDist = Math.abs(o);
				best = i;
			}
			const card = el.firstElementChild as HTMLElement | null;
			if (!card) return;
			if (reduced) {
				card.style.transform = '';
				card.style.opacity = '';
				return;
			}
			const a = Math.min(Math.abs(o), 2.5);
			const rot = Math.max(-MAX_ROT, Math.min(MAX_ROT, -o * 30));
			card.style.transform = `perspective(1200px) translateZ(${-a * 70}px) rotateY(${rot}deg)`;
			card.style.opacity = String(1 - Math.min(a, 2.5) * 0.22);
			el.style.zIndex = String(100 - Math.round(a * 10));
		});
		setCenter(best);
	}, []);

	useEffect(() => {
		const track = trackRef.current;
		if (!track) return;
		let raf = 0;
		const onScroll = () => {
			cancelAnimationFrame(raf);
			raf = requestAnimationFrame(layout);
		};
		layout();
		track.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		return () => {
			cancelAnimationFrame(raf);
			track.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	}, [layout]);

	const go = (index: number, via: 'button' | 'key') => {
		const track = trackRef.current;
		const el = track?.children[Math.max(0, Math.min(talks.length - 1, index))] as HTMLElement | undefined;
		if (!track || !el) return;
		track.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - track.clientWidth / 2, behavior: 'smooth' });
		if (via === 'button') posthog.capture('talk_rail_navigated', { direction: index > center ? 'next' : 'prev' });
	};

	const onKey = (e: React.KeyboardEvent) => {
		if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
		e.preventDefault();
		const nextIndex = center + (e.key === 'ArrowRight' ? 1 : -1);
		go(nextIndex, 'key');
		const link = trackRef.current?.children[nextIndex]?.querySelector('a');
		(link as HTMLElement | null)?.focus({ preventScroll: true });
	};

	// Arrastar com mouse (toque e trackpad já rolam nativamente).
	const onPointerDown = (e: React.PointerEvent) => {
		if (e.pointerType !== 'mouse' || !trackRef.current) return;
		drag.current = { down: true, x: e.clientX, left: trackRef.current.scrollLeft, moved: 0 };
	};
	const onPointerMove = (e: React.PointerEvent) => {
		const d = drag.current;
		const track = trackRef.current;
		if (!d.down || !track) return;
		d.moved = Math.max(d.moved, Math.abs(e.clientX - d.x));
		if (d.moved > 4) {
			track.classList.add('is-dragging');
			track.scrollLeft = d.left - (e.clientX - d.x);
		}
	};
	const endDrag = () => {
		drag.current.down = false;
		trackRef.current?.classList.remove('is-dragging');
	};

	const current = talks[center];
	const currentCopy = current
		? resolveTalkCopy(t, current.slug, { title: current.title, description: current.description })
		: null;

	return (
		<section id="capas" style={{ marginTop: 120, scrollMarginTop: 80 }}>
			<div ref={headRef} className="tk-rail-head">
				<div>
					<div style={eyebrow}>{tt('rail.eyebrow')}</div>
					<h2 className="tk-h2">{tt('rail.title')}</h2>
				</div>
				<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
					<span className="tk-rail-hint">{tt('rail.hint')}</span>
					<button type="button" className="tk-arrow" aria-label={tt('rail.prev')} onClick={() => go(center - 1, 'button')} disabled={center === 0}>
						←
					</button>
					<button
						type="button"
						className="tk-arrow"
						aria-label={tt('rail.next')}
						onClick={() => go(center + 1, 'button')}
						disabled={center >= talks.length - 1}>
						→
					</button>
				</div>
			</div>

			<div
				ref={trackRef}
				className="tk-rail"
				onKeyDown={onKey}
				onPointerDown={onPointerDown}
				onPointerMove={onPointerMove}
				onPointerUp={endDrag}
				onPointerLeave={endDrag}
				onClickCapture={(e) => {
					if (drag.current.moved > 4) {
						e.preventDefault();
						e.stopPropagation();
						drag.current.moved = 0;
					}
				}}>
				{talks.map((talk, i) => {
					const copy = resolveTalkCopy(t, talk.slug, { title: talk.title, description: talk.description });
					return (
						<div key={talk.slug} className="tk-rail-item" data-center={i === center || undefined}>
							<div className="tk-rail-card">
								<Link
									href={withLocale(`/talks/${talk.slug}`, locale)}
									draggable={false}
									aria-label={`${talk.event}: ${copy.title}`}
									onClick={() =>
										posthog.capture('talk_card_clicked', {
											talk_slug: talk.slug,
											talk_title: copy.title,
											talk_event: talk.event,
											source: 'talks_rail',
										})
									}>
									<TalkCover
										src={talk.thumb}
										alt=""
										label={talk.event}
										eager={i < 4}
										autoplay={{ slug: talk.slug, preview: talk.preview }}>
										<span style={{ position: 'absolute', top: 10, left: 10 }}>
											<FormatBadge talk={talk} />
										</span>
									</TalkCover>
								</Link>
							</div>
						</div>
					);
				})}
			</div>

			{current && currentCopy && (
				<div className="tk-rail-caption" aria-live="polite">
					<span style={{ color: OP.amber }}>
						{String(center + 1).padStart(2, '0')}/{String(talks.length).padStart(2, '0')}
					</span>
					<span className="tk-rail-caption-event">{current.event}</span>
					<span className="tk-rail-caption-title">{currentCopy.title}</span>
					<span style={{ color: OP.dim2 }}>{talkMeta(current, formatTalkDate(current.date, locale), tt)}</span>
				</div>
			)}
		</section>
	);
}
