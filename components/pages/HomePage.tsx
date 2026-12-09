import React, { useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { NextSeo } from 'next-seo';
import posthog from 'posthog-js';

import { useSeoProps } from '~/lib';
import {
	OP,
	useReveal,
	useUtcClock,
	useGsapReady,
	PLATFORM_TOOLS,
	Prompt,
	Sec,
	MobileMenuDrawer,
} from '~/components/Operator';
import { LangSwitcher } from '~/components/Operator/LangSwitcher';
import { SocialLinks } from '~/components/Operator/Header';
import { HeroSection } from '~/components/Home/Hero';
import { ManifestoSection } from '~/components/Home/Manifesto';
import { TrajectorySection } from '~/components/Home/Trajectory';
import { StageSection } from '~/components/Home/Stage';
import { WorkshopSection } from '~/components/Home/Workshop';
import { AquariumSection } from '~/components/Home/Aquarium';
import { LabTeaser } from '~/components/Lab/LabTeaser';
import { AgentCameo } from '~/components/Lab/AgentCameo';
import styles from '../../pages/home.module.css';
import { I18nProvider, useI18n, useT } from '~/lib/i18n';
import { BootSplash } from '~/components/Boot/BootSplash';
import { StructuredData } from '~/components/Seo/StructuredData';
import { buildPerson, buildWebSite } from '~/lib/structured-data';

// Marquee é below-the-fold e carrega GSAP; fica fora do critical path.
const Marquee = dynamic(() => import('~/components/Operator/Marquee').then((m) => m.Marquee), {
	ssr: false,
	loading: () => <div style={{ height: 56 }} />,
});

const CTA_META: Array<{ href: string; color: string }> = [
	{ href: 'https://www.linkedin.com/in/gabrieldantasg/', color: OP.amber },
	{ href: 'https://www.linkedin.com/in/gabrieldantasg/', color: OP.violet },
	{ href: 'https://www.linkedin.com/in/gabrieldantasg/', color: OP.pager },
];

const CONTACTS = [
	{ url: 'https://www.linkedin.com/in/gabrieldantasg/', label: 'linkedin/gabrieldantasg' },
	{ url: 'https://github.com/gabriel-dantas98', label: 'github/gabriel-dantas98' },
	{ url: 'https://medium.com/@_gdantas', label: 'medium/@_gdantas' },
];

export function HomePage({ locale = 'pt' }: { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<BootSplash />
			<HomePageInner />
		</I18nProvider>
	);
}

// Home v2: a história contada em seções (components/Home/*). Aqui só fica a
// moldura: barra de topo, progresso de scroll e o bloco de contato no fim.
function HomePageInner() {
	const t = useT();
	const { locale } = useI18n();
	const seo = useSeoProps({
		title: t('seo.home.title'),
		description: t('seo.home.description'),
	});
	const pingRef = useReveal({ stagger: 0.1, y: 22, scroll: true });
	const progressRef = useRef<HTMLDivElement>(null);
	const clock = useUtcClock();

	const topbarLinks: Array<[string, string]> = [
		[t('nav.about'), '/about'],
		[t('nav.career'), '/timeline'],
		[t('nav.cv'), '/cv'],
		[t('nav.talks'), '/talks'],
		[t('nav.projects'), '/projects'],
		[t('nav.sidequests'), '/sidequests'],
		[t('nav.lab'), '/lab'],
		[t('nav.writing'), '/writing'],
	];

	const ctas = CTA_META.map((meta, i) => ({
		...meta,
		tag: t(`ping.ctas[${i}].tag`),
		title: t(`ping.ctas[${i}].title`),
		desc: t(`ping.ctas[${i}].desc`),
	}));

	useGsapReady(() => {
		window.gsap.registerPlugin(window.ScrollTrigger);
		if (!progressRef.current) return;
		const tween = window.gsap.to(progressRef.current, {
			scaleX: 1,
			ease: 'none',
			scrollTrigger: {
				trigger: document.body,
				start: 'top top',
				end: 'bottom bottom',
				scrub: 0.2,
			},
		});
		return () => {
			tween.scrollTrigger?.kill();
			tween.kill();
		};
	}, []);

	return (
		<>
			<NextSeo {...seo} />
			<StructuredData data={[buildPerson(locale), buildWebSite(locale)]} />
			<Head>
				<style>{`html, body { background: ${OP.bg}; scroll-behavior: smooth; } body { font-family: ${OP.sans}; color: ${OP.fg}; margin: 0; }`}</style>
			</Head>
			<div
				ref={progressRef}
				style={{
					position: 'fixed',
					top: 0,
					left: 0,
					right: 0,
					height: 2,
					background: OP.amber,
					transformOrigin: '0 50%',
					transform: 'scaleX(0)',
					zIndex: 50,
					boxShadow: `0 0 12px ${OP.amber}88`,
				}}
			/>
			<main
				className={styles.host}
				style={{
					width: '100%',
					minHeight: '100vh',
					background: OP.bg,
					color: OP.fg,
					fontFamily: OP.font,
					position: 'relative',
					overflow: 'hidden',
				}}
			>
				{/* TOP BAR */}
				<div
					className={styles.hostPad}
					style={{ padding: '40px 64px 0', position: 'relative', zIndex: 2 }}
				>
					<div
						style={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: 16,
							flexWrap: 'wrap',
						}}
					>
						<div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
							<span
								style={{
									width: 10,
									height: 10,
									borderRadius: 99,
									background: OP.pager,
								}}
							/>
							<span
								style={{
									width: 10,
									height: 10,
									borderRadius: 99,
									background: OP.amber,
								}}
							/>
							<span
								style={{
									width: 10,
									height: 10,
									borderRadius: 99,
									background: OP.ok,
								}}
							/>
							<span style={{ marginLeft: 14, fontSize: 12, color: OP.dim }}>
								tty/0 · gdantas.io ·{' '}
								<span style={{ color: OP.ok }} suppressHydrationWarning>
									{clock || '—'}
								</span>
							</span>
						</div>
						<div
							className={styles.topbarNav}
							style={{ display: 'flex', gap: 22, fontSize: 13 }}
						>
							{topbarLinks.map(([label, href]) => (
								<Link
									key={href}
									href={href}
									style={{
										color: OP.dim,
										textDecoration: 'none',
										transition: 'color .15s',
									}}
									onMouseEnter={(e) => (e.currentTarget.style.color = OP.amber)}
									onMouseLeave={(e) => (e.currentTarget.style.color = OP.dim)}
								>
									<span style={{ color: OP.amber }}>›</span> {label}
								</Link>
							))}
						</div>
						<div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
							<SocialLinks />
							<LangSwitcher />
							<MobileMenuDrawer
								items={topbarLinks.map(([label, href]) => ({ label, href }))}
								topOffset={0}
							/>
						</div>
					</div>
				</div>

				<HeroSection />
				<ManifestoSection />
				<TrajectorySection />
				<StageSection />
				<WorkshopSection />
				<AquariumSection />
				<div className={styles.hostPad} style={{ padding: '24px 64px 72px', maxWidth: 1328, margin: '0 auto' }}>
					<LabTeaser source="home" />
				</div>

				<div
					className={styles.hostPad}
					style={{ padding: '0 64px 80px', maxWidth: 1328, margin: '0 auto' }}
				>
					{/* 05 — PING --HELP */}
					<div ref={pingRef} style={{ position: 'relative', zIndex: 1 }}>
						<Sec
							label={t('sections.ping.label')}
							title={t('sections.ping.title')}
							sub={t('sections.ping.sub')}
						/>
						<div
							style={{
								marginTop: 24,
								border: `1px solid ${OP.rule}`,
								background: 'rgba(17,14,27,0.65)',
								padding: '28px 32px',
								position: 'relative',
							}}
						>
							<div
								style={{
									position: 'absolute',
									top: -1,
									left: -1,
									fontFamily: OP.font,
									fontSize: 10,
									color: OP.amber,
									padding: '4px 10px',
									background: OP.bg,
									border: `1px solid ${OP.rule2}`,
								}}
							>
								{t('ping.chrome')}
							</div>
							<div
								style={{
									fontFamily: OP.sans,
									fontSize: 17,
									lineHeight: 1.65,
									color: OP.fg,
									marginTop: 14,
									maxWidth: 760,
								}}
							>
								<p style={{ margin: '0 0 8px' }}>{t('ping.intro')}</p>
								<p style={{ margin: 0, color: OP.dim, fontSize: 15 }}>
									{t('ping.prompt')}
								</p>
							</div>
							<div className={styles.pingGrid}>
								{ctas.map((cta) => (
									<a
										key={cta.tag}
										href={cta.href}
										target="_blank"
										rel="noreferrer noopener"
										onClick={() =>
											posthog.capture('cta_clicked', {
												cta_type: cta.tag,
												cta_title: cta.title,
											})
										}
										style={{
											display: 'block',
											padding: '20px 22px',
											border: `1px solid ${OP.rule2}`,
											background: OP.bg2,
											textDecoration: 'none',
											color: OP.fg,
											transition:
												'transform 120ms ease, border-color 120ms ease, background 120ms ease',
										}}
									>
										<div
											style={{
												fontFamily: OP.font,
												fontSize: 11,
												color: cta.color,
												letterSpacing: '0.1em',
											}}
										>
											{cta.tag}
										</div>
										<div
											style={{
												fontFamily: OP.font,
												fontSize: 16,
												marginTop: 8,
												color: OP.fg,
											}}
										>
											{cta.title}
										</div>
										<div
											style={{
												fontFamily: OP.sans,
												fontSize: 13,
												color: OP.dim,
												marginTop: 10,
												lineHeight: 1.55,
											}}
										>
											{cta.desc}
										</div>
										<div
											style={{
												fontFamily: OP.font,
												fontSize: 11,
												color: cta.color,
												marginTop: 14,
												letterSpacing: '0.08em',
											}}
										>
											./run ↗
										</div>
									</a>
								))}
							</div>
						</div>
					</div>

					{/* MARQUEE */}
					<div style={{ marginTop: 96, position: 'relative', zIndex: 1 }}>
						<Marquee items={PLATFORM_TOOLS} speed={80} />
					</div>

					{/* CONTACT */}
					<div
						style={{
							marginTop: 64,
							paddingTop: 40,
							borderTop: `1px solid ${OP.rule}`,
							position: 'relative',
							zIndex: 1,
						}}
					>
						<div
							className={styles.contactGrid}
							style={{
								display: 'grid',
								gridTemplateColumns: '1fr auto',
								gap: 32,
								alignItems: 'end',
							}}
						>
							<div>
								<div style={{ fontSize: 13, color: OP.dim }}>
									<Prompt path="~">{t('footer.prompt')}</Prompt>
								</div>
								<div
									style={{
										fontSize: 36,
										fontWeight: 500,
										letterSpacing: '-0.025em',
										marginTop: 14,
									}}
								>
									— <span style={{ color: OP.amber }}>gd</span>
								</div>
								<div style={{ fontSize: 13, color: OP.dim, marginTop: 8 }}>
									{t('footer.baseValue')}
								</div>
							</div>
							<div style={{ fontSize: 14, textAlign: 'right' }}>
								<div className={styles.contactCameo}>
									<AgentCameo name="helm" source="home_contact" size={128} style={{ marginLeft: 'auto' }} />
								</div>
								<div style={{ color: OP.dim }}>{t('footer.contactLabel')}</div>
								{CONTACTS.map((c) => (
									<div key={c.url} style={{ marginTop: 6 }}>
										<a
											href={c.url}
											target="_blank"
											rel="noreferrer noopener"
											onClick={() =>
												posthog.capture('contact_link_clicked', {
													label: c.label,
												})
											}
											style={{
												color: OP.fg,
												textDecoration: 'none',
												display: 'inline-block',
												padding: '6px 0',
												minHeight: 24,
											}}
										>
											{c.label} ↗
										</a>
									</div>
								))}
							</div>
						</div>
					</div>
				</div>
			</main>
		</>
	);
}
