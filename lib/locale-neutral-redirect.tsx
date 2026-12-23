import Head from 'next/head';

/** SSG shell: /en/go* e /en/error viram HTML 200 com redirect pro path sem mirror. */
export function LocaleNeutralRedirect({ target, label }: { target: string; label: string }) {
	return (
		<>
			<Head>
				<title>↗ {label}</title>
				<meta httpEquiv="refresh" content={`0; url=${target}`} />
				<meta name="robots" content="noindex,nofollow" />
			</Head>
			<a href={target}>Redirecting…</a>
			<script
				dangerouslySetInnerHTML={{
					__html: `window.location.replace(${JSON.stringify(target)});`,
				}}
			/>
		</>
	);
}