import React from 'react';
import posthog from 'posthog-js';

import { OP } from './tokens';
import { useI18n } from '~/lib/i18n';

export function LangSwitcher() {
	const { locale, t, switchTo } = useI18n();
	return (
		<span
			role="group"
			aria-label={t('common.langSwitchLabel')}
			style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: OP.font }}>
			{(['pt', 'en'] as const).map((lang) => {
				const active = locale === lang;
				return (
					<button
						key={lang}
						type="button"
						lang={lang}
						aria-label={lang === 'pt' ? 'Mudar para Português' : 'Switch to English'}
						aria-pressed={active}
						disabled={active}
						onClick={() => {
							posthog.capture('cta_clicked', { cta: 'language_switch', locale, target: lang });
							switchTo(lang);
						}}
						style={{
							width: 44,
							height: 44,
							padding: 0,
							background: 'transparent',
							border: `1px solid ${active ? OP.amberLine : OP.rule2}`,
							borderRadius: 8,
							color: active ? OP.amber : OP.dim,
							fontFamily: OP.font,
							fontSize: 12,
							cursor: active ? 'default' : 'pointer',
						}}>
						{lang.toUpperCase()}
					</button>
				);
			})}
		</span>
	);
}
