import React from 'react';

import { OperatorPage, useReveal } from '~/components/Operator';
import { PhotoStack, type StackPhoto } from '~/components/Profile/PhotoStack';
import { ProfileHead, ProfileNext } from '~/components/Profile/ui';
import { I18nProvider, useI18n, useT } from '~/lib/i18n';
import { buildProfilePage } from '~/lib/structured-data';

// /about: uma frase e as fotos. O resto do site já conta o que eu faço.

const PHOTOS: { file: string; caption: string; position?: string }[] = [
	{ file: 'retrato-janela', caption: 'portrait' },
	{ file: 'sre-day-palco', caption: 'SRE Day Campinas 2026', position: 'center 30%' },
	{ file: 'platformcon-sp-painel-falando', caption: 'PlatformCon SP' },
	{ file: 'devopsdays-sp-2024-closeup', caption: 'DevOpsDays SP 2024' },
	{ file: 'codecon-summit-2026-closeup', caption: 'Codecon Summit 2026', position: 'center 25%' },
];

export function AboutPage({ locale = 'pt' }: { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<AboutPageInner />
		</I18nProvider>
	);
}

function AboutPageInner() {
	const t = useT();
	const { locale } = useI18n();
	const k = (key: string) => t(`profileV2.about.${key}`);
	const photoRef = useReveal({ delay: 0.2, y: 28, duration: 0.9 });

	const photos: StackPhoto[] = PHOTOS.map((p) => ({
		file: p.file,
		position: p.position,
		caption: p.caption === 'portrait' ? k('photos.portrait') : p.caption,
		alt: p.caption === 'portrait' ? k('photos.portraitAlt') : `${k('photos.stageAlt')} ${p.caption}`,
	}));

	return (
		<OperatorPage
			title={t('seo.about.title')}
			description={t('seo.about.description')}
			structuredData={buildProfilePage(locale, locale === 'en' ? '/en/about' : '/about')}
			active="/about">
			<div className="about-hero">
				<ProfileHead
					eyebrow={k('eyebrow')}
					title={{ lead: k('titleLead'), em: k('titleEm'), tail: k('titleTail') }}
				/>
				<div ref={photoRef}>
					<PhotoStack photos={photos} hint={k('photos.hint')} label={k('photos.label')} />
				</div>
			</div>

			<ProfileNext from="about" />

			<style jsx>{`
				.about-hero {
					display: grid;
					grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
					gap: 64px;
					align-items: center;
					min-height: min(70vh, 640px);
				}
				@media (max-width: 760px) {
					.about-hero {
						grid-template-columns: minmax(0, 1fr);
						gap: 48px;
						min-height: 0;
					}
					.about-hero > :global(div:last-child) {
						padding: 0 12px;
					}
				}
			`}</style>
		</OperatorPage>
	);
}
