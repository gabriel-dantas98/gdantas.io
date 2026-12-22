import React from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { NextSeo } from 'next-seo';

import { useSeoProps } from '~/lib/seo';
import { OP, OperatorFooter, OperatorHeader, PLATFORM_TOOLS } from '~/components/Operator';
import { HeroSection } from '~/components/Home/Hero';
import { ManifestoSection } from '~/components/Home/Manifesto';
import { TrajectorySection } from '~/components/Home/Trajectory';
import { StageSection } from '~/components/Home/Stage';
import { WorkshopSection } from '~/components/Home/Workshop';
import { AquariumSection } from '~/components/Home/Aquarium';
import { ContactSection } from '~/components/Home/Contact';
import { LabTeaser } from '~/components/Lab/LabTeaser';
import styles from '../../pages/home.module.css';
import { I18nProvider, useI18n, useT } from '~/lib/i18n';
import { StructuredData } from '~/components/Seo/StructuredData';
import { buildPerson, buildWebSite } from '~/lib/structured-data';

// Marquee é below-the-fold e carrega GSAP; fica fora do critical path.
const Marquee = dynamic(() => import('~/components/Operator/Marquee').then((m) => m.Marquee), {
	ssr: false,
	loading: () => <div style={{ height: 56 }} />,
});

export function HomePage({ locale = 'pt' }: { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<HomePageInner />
		</I18nProvider>
	);
}

// Home v2: a história contada em seções (components/Home/*). Aqui só fica a
// moldura: barra de topo, progresso de scroll e o rodapé comum.
function HomePageInner() {
	const t = useT();
	const { locale } = useI18n();
	const seo = useSeoProps({
		title: t('seo.home.title'),
		description: t('seo.home.description'),
	});

	return (
		<>
			<NextSeo {...seo} />
			<StructuredData data={[buildPerson(locale), buildWebSite(locale)]} />
			<Head>
				<style>{`html, body { background: ${OP.bg}; scroll-behavior: smooth; } @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } } body { font-family: ${OP.sans}; color: ${OP.fg}; margin: 0; }`}</style>
			</Head>
			<OperatorHeader active="/" />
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
				<HeroSection />
				<ManifestoSection />
				<TrajectorySection />
				<StageSection />
				<WorkshopSection />
				<AquariumSection />
				<div className={styles.lab}>
					<LabTeaser source="home" />
				</div>
				<ContactSection />
				<div className={styles.marquee}>
					<Marquee items={PLATFORM_TOOLS} speed={80} />
				</div>
			</main>
			<OperatorFooter />
		</>
	);
}
