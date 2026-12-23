import Head from 'next/head';
import { useEffect } from 'react';

function redirectUrl(target: string) {
	if (typeof window === 'undefined') return target;
	return target + window.location.search + window.location.hash;
}

function redirectInlineScript(target: string) {
	const base = JSON.stringify(target);
	return `(function(){
var base=${base};
var u=base+window.location.search+window.location.hash;
var m=document.querySelector('meta[http-equiv="refresh"]');
if(m)m.setAttribute('content','0; url='+u);
var a=document.querySelector('[data-locale-neutral-redirect]');
if(a)a.setAttribute('href',u);
window.location.replace(u);
})();`;
}

/** SSG shell: /en/go* e /en/error viram HTML 200 com redirect pro path sem mirror. */
export function LocaleNeutralRedirect({ target, label }: { target: string; label: string }) {
	useEffect(() => {
		const u = redirectUrl(target);
		const meta = document.querySelector('meta[http-equiv="refresh"]');
		meta?.setAttribute('content', `0; url=${u}`);
		const link = document.querySelector<HTMLAnchorElement>('[data-locale-neutral-redirect]');
		if (link) link.href = u;
	}, [target]);

	return (
		<>
			<Head>
				<title>↗ {label}</title>
				<meta httpEquiv="refresh" content={`0; url=${target}`} />
				<meta name="robots" content="noindex,nofollow" />
			</Head>
			<a href={target} data-locale-neutral-redirect>
				Redirecting…
			</a>
			<script
				dangerouslySetInnerHTML={{
					__html: redirectInlineScript(target),
				}}
			/>
		</>
	);
}
