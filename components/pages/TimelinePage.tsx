import React from 'react';
import type { GetStaticProps } from 'next';

import { OperatorPage } from '~/components/Operator';
import { CareerPipeline } from '~/components/Profile/CareerPipeline';
import { buildCareerLayers } from '~/components/Profile/careerLayers';
import { ProfileHead, ProfileNext } from '~/components/Profile/ui';
import type { Timeline } from '~/types';
import timelineData from '~/data/timeline.json';
import { I18nProvider, useT } from '~/lib/i18n';

// /timeline: versão completa do pipeline da home. Mesmos dados
// (data/timeline.json → components/Profile/careerLayers), com o log inteiro de cada job.

interface TimelineProps {
	timeline: Timeline;
}

export const getStaticProps: GetStaticProps<TimelineProps> = async () => {
	return { props: { timeline: timelineData as Timeline } };
};

export function TimelinePage({ timeline, locale = 'pt' }: TimelineProps & { locale?: 'pt' | 'en' }) {
	return (
		<I18nProvider locale={locale}>
			<TimelinePageInner timeline={timeline} />
		</I18nProvider>
	);
}

function TimelinePageInner({ timeline }: { timeline: Timeline }) {
	const t = useT();
	const k = (key: string) => t(`profileV2.timeline.${key}`);
	const layers = buildCareerLayers(timeline);

	return (
		<OperatorPage title={t('seo.timeline.title')} description={t('seo.timeline.description')} active="/timeline">
			<ProfileHead
				eyebrow={k('eyebrow')}
				title={{ lead: k('titleLead'), em: k('titleEm'), tail: k('titleTail') }}
				lede={k('lede')}
			/>
			<CareerPipeline layers={layers} />
			<ProfileNext from="timeline" />
		</OperatorPage>
	);
}
