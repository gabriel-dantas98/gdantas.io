import NProgress from 'nprogress';
import posthog from 'posthog-js';
import { AppProps } from 'next/app';
import dynamic from 'next/dynamic';
import { ThemeProvider } from 'next-themes';
import { useEffectOnce, useEvent } from 'react-use';
import { useRouter } from 'next/router';

import 'nprogress/nprogress.css';
import 'windi.css';

import { OP } from '~/components/Operator/tokens';
import { buildAiReferralEvent } from '~/lib/ai-referrals';
import { ensureGsap } from '~/lib/gsap-loader';
import { fontVars } from '~/lib/fonts';
import { I18nProvider, initialLocaleRedirect } from '~/lib/i18n';
import { useClick } from '~/lib/sounds';
import { registerWebMcpTools } from '~/lib/webmcp';
import { Theme } from '~/types';

// Chunk próprio: só a home abre com o splash. O SSR fica ligado porque o
// <dialog> precisa estar no HTML antes da primeira pintura.
const BootSplash = dynamic(() =>
	import('~/components/Boot/BootSplash').then((m) => m.BootSplash),
);

NProgress.configure({
	easing: 'ease',
	minimum: 0.3,
	showSpinner: false,
	speed: 800,
});

const documentsWithAiReferralCapture = new WeakSet<Document>();

import { reportWebVitals as axiomReportWebVitals } from 'next-axiom';
import type { NextWebVitalsMetric } from 'next/app';

export function reportWebVitals(metric: NextWebVitalsMetric) {
	// Só envia pra axiom em prod com endpoint configurado — evita warnings em
	// dev e em deploys sem env vars.
	if (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_AXIOM_INGEST_ENDPOINT) {
		axiomReportWebVitals(metric);
	}
}

export default function App({ Component, pageProps }: AppProps) {
	const router = useRouter();
	const play = useClick();

	useEvent('mousedown', () => play());
	useEvent('mouseup', () => play());

	useEffectOnce(() => {
		router.events.on('routeChangeStart', () => NProgress.start());
		router.events.on('routeChangeComplete', () => NProgress.done());
		router.events.on('routeChangeError', () => NProgress.done());

		// GSAP via dynamic import — substitui o <Script> CDN bloqueante.
		// Chamado uma vez aqui; hooks Operator esperam window.gsap via retry.
		ensureGsap();

		// WebMCP: ferramentas do site pra agents no navegador (no-op sem suporte).
		registerWebMcpTools();

		// i18n: na 1ª visita sem preferência salva, se o browser prefere EN e
		// o usuário caiu numa rota PT que tem mirror, manda pro /en/<path>.
		// Preferência explícita no LangSwitcher grava localStorage.lang e essa
		// detecção para de atuar. /go e /error não têm mirror — prefixar /en
		// caía no 404. A URL da barra (não o asPath) é a fonte: no 404 estático
		// o asPath fica /404 mesmo quando o visitante pediu /en/go.
		const path = `${window.location.pathname}${window.location.search}${window.location.hash}`;
		let storedLang: string | null = null;
		let storageAvailable = true;
		try {
			storedLang = window.localStorage.getItem('lang');
		} catch {
			// localStorage bloqueado (modo privado iOS): não chuta o idioma.
			storageAvailable = false;
		}
		const target = initialLocaleRedirect(path, {
			storedLang,
			browserLanguage: navigator.language || 'pt',
			storageAvailable,
		});
		if (target) router.replace(target);

		posthog.init(
			process.env.NEXT_PUBLIC_POSTHOG_KEY ||
				'phc_CNLrSr8MiyZPcFQHcd2HdtfdvBdmP3CHwmHj82hbUy2T',
			{
				api_host: 'https://us.i.posthog.com',
				ui_host: 'https://us.posthog.com',
				defaults: '2026-01-30',
				capture_exceptions: true,
				person_profiles: 'identified_only',
				debug: process.env.NODE_ENV === 'development',
				// Fora do domínio de produção (localhost, preview) nada é enviado,
				// pra não misturar tráfego de dev nos dados do site.
				opt_out_capturing_by_default: !window.location.hostname.endsWith('gdantas.com.br'),
			},
		);

		if (!documentsWithAiReferralCapture.has(document)) {
			const aiReferral = buildAiReferralEvent({
				referrer: document.referrer,
				path: window.location.pathname,
			});
			if (aiReferral) {
				documentsWithAiReferralCapture.add(document);
				posthog.capture('ai_referral_landed', aiReferral);
			}
		}
	});

	return (
		<ThemeProvider attribute="class" defaultTheme={Theme.DARK} themes={Object.values(Theme)}>
			{/* Clarity removido — script bloqueado por CSP gerava console error +
			   inspector issue; análise não justificava o custo de perf/BP. */}
			<I18nProvider>
				<div className={fontVars} style={{ minHeight: '100vh' }}>
					{(router.pathname === '/' || router.pathname === '/en') && <BootSplash />}
					<Component {...pageProps} />
				</div>
			</I18nProvider>
			<style jsx global>{`
				#nprogress .bar {
					height: 0.25rem;
					background-color: ${OP.amber};
				}
			`}</style>
		</ThemeProvider>
	);
}
