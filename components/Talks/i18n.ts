import { useCallback } from 'react';

import { useT } from '~/lib/i18n';

// Atalho pro namespace `talksV2`, com interpolação simples de `{chave}`.
export function useTalksT() {
	const t = useT();
	return useCallback(
		(key: string, vars?: Record<string, string | number>) => {
			let out = t(`talksV2.${key}`);
			if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
			return out;
		},
		[t],
	);
}
