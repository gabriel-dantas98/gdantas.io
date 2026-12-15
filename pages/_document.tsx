import Document, {
	DocumentContext,
	DocumentInitialProps,
	Head,
	Html,
	Main,
	NextScript,
} from 'next/document';

interface Props extends DocumentInitialProps {
	htmlLang: 'pt' | 'en';
}

// Pega o locale do path no SSR pra emitir <html lang> correto pra search
// engines. Pages /en/* → "en"; resto → "pt". Client-side, o I18nProvider
// continua atualizando document.documentElement.lang quando o usuário troca.
class MyDocument extends Document<Props> {
	static async getInitialProps(ctx: DocumentContext): Promise<Props> {
		const initialProps = await Document.getInitialProps(ctx);
		const pathname = ctx.pathname || '';
		const htmlLang: 'pt' | 'en' = pathname.startsWith('/en') ? 'en' : 'pt';
		return { ...initialProps, htmlLang };
	}

	render() {
		const lang = this.props.htmlLang;
		return (
			<Html lang={lang}>
				<Head>
					<link rel="icon" type="image/png" href="/favicon.png" />
					{/* Descoberta por agents: catálogo ARD. GitHub Pages não deixa mandar
					   Link header, então vai como <link>. */}
					<link rel="ai-catalog" type="application/json" href="/.well-known/ai-catalog.json" />
					{/* Fontes Martian Mono + IBM Plex Sans self-hosted via next/font/google
					   (lib/fonts.ts) — zero render-blocking, zero requests ao gstatic. */}
					<link
						rel="preconnect"
						href="https://cdn.simpleicons.org"
						crossOrigin="anonymous"
					/>
				</Head>
				<body className="antialiased font-inter bg-gray-50 text-gray-500 dark:bg-gray-900 selection:(bg-gray-900 dark:bg-white text-white dark:text-primary-500)">
					{/* Antes da primeira pintura, inclusive no export estático. Sem JS a home fica aberta. */}
					<script dangerouslySetInnerHTML={{ __html: `
						if (['/', '/en', '/en/'].includes(location.pathname) && !location.hash &&
							!matchMedia('(prefers-reduced-motion: reduce)').matches && window.HTMLDialogElement?.prototype.showModal) {
							try {
								if (sessionStorage.getItem('gdantas:entered') !== '1') {
									document.documentElement.dataset.boot = 'on';
									setTimeout(() => {
										if (!document.querySelector('dialog[open]')) delete document.documentElement.dataset.boot;
									}, 5000);
								}
							} catch {}
						}
					` }} />
					<Main />
					<NextScript />
				</body>
			</Html>
		);
	}
}

export default MyDocument;
