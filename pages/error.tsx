import React from 'react';
import { useRouter } from 'next/router';
import posthog from 'posthog-js';

import { OP, OperatorPage } from '~/components/Operator';
import { IncidentHero, usePathLocale } from '~/components/Work';
import { I18nProvider, useT, withLocale } from '~/lib/i18n';

// Página de erro genérica como incidente SEV-2. O código vem de ?status=.

export default function ErrorPage() {
	const locale = usePathLocale();
	return (
		<I18nProvider locale={locale}>
			<ErrorInner />
		</I18nProvider>
	);
}

function ErrorInner() {
	const t = useT();
	const k = (key: string) => t(`workV2.error.${key}`);
	const locale = usePathLocale();
	const router = useRouter();
	const { status } = router.query;
	const code = (Array.isArray(status) ? status[0] : status) || '500';

	const act = (action: 'back' | 'retry' | 'home') => posthog.capture('error_page_action_clicked', { action, code });

	return (
		<OperatorPage title={`${k('sev')} · ${code}`} description={k('lead')} active="/" noIndex>
			<IncidentHero
				sev={`${k('sev')} · ${code}`}
				state={k('state')}
				titlePre={k('title')}
				titleEm={k('titleEm')}
				lead={k('lead')}
				timeline={[{ k: 'status', v: <span style={{ color: OP.pagerText }}>HTTP {code}</span> }]}>
				<div className="er-actions">
					<button
						type="button"
						className="er-primary"
						onClick={() => {
							act('retry');
							window.location.reload();
						}}>
						{k('retry')} ↻
					</button>
					<button
						type="button"
						onClick={() => {
							act('back');
							history.go(-1);
						}}>
						← {k('back')}
					</button>
					<a href={withLocale('/', locale)} onClick={() => act('home')}>
						{k('home')} →
					</a>
				</div>
			</IncidentHero>
			<style jsx>{`
				.er-actions {
					margin-top: 32px;
					display: flex;
					flex-wrap: wrap;
					gap: 10px;
				}
				.er-actions button,
				.er-actions a {
					min-height: 44px;
					padding: 10px 18px;
					font-family: ${OP.font};
					font-size: 13px;
					color: ${OP.amber};
					background: transparent;
					border: 1px solid ${OP.amberLine};
					border-radius: 999px;
					text-decoration: none;
					cursor: pointer;
				}
				.er-actions .er-primary {
					color: ${OP.bg};
					background: ${OP.amber};
					border-color: ${OP.amber};
				}
			`}</style>
		</OperatorPage>
	);
}
