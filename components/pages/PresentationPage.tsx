import dynamic from 'next/dynamic';
import React from 'react';

import { OP, OperatorPage, Sec } from '~/components/Operator';
import { I18nProvider, useI18n, useT, type Locale } from '~/lib/i18n';

// @remotion/player só pode rodar no browser (acessa Web Audio + canvas).
// next/dynamic({ ssr: false }) garante que o static export não tenta
// prerender o componente.
const PresentationPlayer = dynamic(
	() => import('~/components/presentation/PresentationPlayer'),
	{
		ssr: false,
		loading: () => (
			<div
				style={{
					padding: 24,
					border: `1px dashed ${OP.rule2}`,
					borderRadius: 12,
					color: OP.dim,
					fontFamily: OP.font,
				}}
			>
				booting…
			</div>
		),
	},
);

export function PresentationPage({ locale = 'pt' }: { locale?: Locale }) {
	return (
		<I18nProvider locale={locale}>
			<PresentationPageInner />
		</I18nProvider>
	);
}

function PresentationPageInner() {
	const t = useT();
	const { locale } = useI18n();
	return (
		<OperatorPage
			title={t('seo.presentation.title')}
			description={t('seo.presentation.description')}
			active="/presentation"
		>
			<Sec
				as="h1"
				label={t('presentation.header.label')}
				title={t('presentation.header.title')}
				sub={t('presentation.header.sub')}
			/>
			<div style={{ marginTop: 32 }}>
				<PresentationPlayer locale={locale} />
			</div>
		</OperatorPage>
	);
}
