import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';

import ptDict from '~/locales/pt.json';

export type Locale = 'pt' | 'en';

// PT é source of truth — type das chaves vem dele. EN tem que espelhar
// (validado por scripts/i18n-check.ts no CI).
type Dict = typeof ptDict;

// Só o PT vai no bundle comum, porque também é o fallback. O EN chega pelo chunk
// das páginas de /en, que importam '~/lib/i18n-en' (cobrado por i18n:check).
const DICTS: { pt: Dict; en?: Dict } = { pt: ptDict };

export function registerEnglish(dict: Dict): void {
	DICTS.en = dict;
}

interface I18nValue {
	locale: Locale;
	t: (key: string) => string;
	/** Troca a locale via router.push pro mirror path. */
	switchTo: (next: Locale) => void;
	/** Path no outro locale — usado pelo LangSwitcher pra preview do destino. */
	mirrorPath: (target: Locale) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

// Dot-notation lookup. Suporta arrays (key[i]) e graceful fallback pra PT
// se a chave não existir no locale ativo. Se nem em PT existir, devolve a
// própria chave (sinal visível pra dev "tem chave faltando aqui").
function lookup(dict: any, key: string): string | undefined {
	const parts = key.split('.');
	let cur: any = dict;
	for (const p of parts) {
		if (cur == null) return undefined;
		// suporta `roles[0].title`
		const arrMatch = p.match(/^([^\[]+)\[(\d+)\]$/);
		if (arrMatch) {
			cur = cur[arrMatch[1]];
			if (Array.isArray(cur)) cur = cur[Number(arrMatch[2])];
			else cur = undefined;
		} else {
			cur = cur[p];
		}
	}
	return typeof cur === 'string' ? cur : undefined;
}

export function detectLocaleFromPath(path: string): Locale {
	const route = pathnameOf(path);
	return route === '/en' || route.startsWith('/en/') ? 'en' : 'pt';
}

export function stripLocale(path: string): string {
	const route = pathnameOf(path);
	const suffix = path.slice(route.length);
	if (route === '/en' || route === '/en/') return '/' + suffix;
	return route.startsWith('/en/') ? path.slice(3) : path;
}

// Páginas sem mirror em pages/en. /go é o encurtador (spec: PT only) e
// /error é a página de incidente, também sem par. Prefixar /en aqui cai no 404.
const LOCALE_NEUTRAL_ROOTS = ['/go', '/error'];

function pathnameOf(path: string): string {
	const cut = path.search(/[?#]/);
	return (cut === -1 ? path : path.slice(0, cut)) || '/';
}

export function isLocaleNeutralPath(path: string): boolean {
	const bare = stripLocale(pathnameOf(path));
	const normalized = bare.length > 1 ? bare.replace(/\/+$/, '') : bare;
	return LOCALE_NEUTRAL_ROOTS.some(
		(root) => normalized === root || normalized.startsWith(`${root}/`),
	);
}

export function withLocale(path: string, locale: Locale): string {
	// Rota sem mirror: tira um /en que tenha sobrado, não inventa outro.
	if (isLocaleNeutralPath(path)) return stripLocale(path);
	const clean = stripLocale(path);
	if (locale === 'pt') return clean;
	if (pathnameOf(clean) === '/') return '/en' + clean.slice(1);
	return '/en' + clean;
}

/** Pra onde a 1ª visita deve ir, ou null se a URL atual já está certa.
 *  `storageAvailable: false` = localStorage bloqueado: não chuta idioma
 *  (comportamento antigo), mas ainda desfaz /en numa rota sem mirror. */
export function initialLocaleRedirect(
	path: string,
	opts: { storedLang: string | null; browserLanguage: string; storageAvailable?: boolean },
): string | null {
	if (isLocaleNeutralPath(path)) {
		const bare = stripLocale(path);
		return bare === path ? null : bare;
	}
	if (opts.storageAvailable === false || opts.storedLang) return null;
	const browser = (opts.browserLanguage || 'pt').toLowerCase();
	if (!browser.startsWith('en')) return null;
	if (detectLocaleFromPath(path) !== 'pt') return null;
	const target = withLocale(path, 'en');
	return target === path ? null : target;
}

interface ProviderProps {
	/** Locale forçado (ex: página `/en/about` passa locale="en"). Default:
	 *  deriva da URL via router. Permite o page component receber locale
	 *  como prop e respeitar. */
	locale?: Locale;
	children: React.ReactNode;
}

export function I18nProvider({ locale: forced, children }: ProviderProps) {
	const router = useRouter();
	const locale: Locale = forced || detectLocaleFromPath(router.asPath);

	const t = useCallback(
		(key: string): string => {
			const hit = lookup(DICTS[locale], key);
			if (hit !== undefined) return hit;
			const fallback = lookup(DICTS.pt, key);
			if (fallback !== undefined) return fallback;
			if (process.env.NODE_ENV !== 'production') {
				// eslint-disable-next-line no-console
				console.warn(`[i18n] missing key: ${key}`);
			}
			return key;
		},
		[locale],
	);

	const mirrorPath = useCallback(
		(target: Locale) => withLocale(router.asPath, target),
		[router.asPath],
	);

	const switchTo = useCallback(
		(target: Locale) => {
			const next = mirrorPath(target);
			// /go e /error não têm mirror, então next === asPath. Gravar
			// lang sem navegar desliga a detecção de primeira visita: um
			// browser en-US que clicou EN aqui ficava preso em / pra sempre.
			// Preferência só persiste quando a troca de fato acontece.
			if (next === router.asPath) return;
			if (typeof window !== 'undefined') {
				try {
					window.localStorage.setItem('lang', target);
				} catch {
					// ignore — preferência só não persiste.
				}
			}
			router.push(next);
		},
		[router, mirrorPath],
	);

	const value = useMemo<I18nValue>(
		() => ({ locale, t, switchTo, mirrorPath }),
		[locale, t, switchTo, mirrorPath],
	);

	// Atualiza <html lang> client-side toda vez que troca locale (server-side
	// é setado pelo _document.tsx via initial render).
	useEffect(() => {
		if (typeof document !== 'undefined') {
			document.documentElement.lang = locale;
		}
	}, [locale]);

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
	const ctx = useContext(I18nContext);
	if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
	return ctx;
}

export function useT(): (key: string) => string {
	return useI18n().t;
}
