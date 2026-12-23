import '~/lib/i18n-en';

import type { GetStaticPaths, GetStaticProps, NextPage } from 'next';

import { LocaleNeutralRedirect } from '~/lib/locale-neutral-redirect';
import { findShortcut, loadShortcuts } from '~/lib/shortcuts';

interface Props {
	target: string;
	slug: string;
}

export const getStaticPaths: GetStaticPaths = async () => ({
	paths: loadShortcuts().map((s) => ({ params: { slug: s.slug } })),
	fallback: false,
});

export const getStaticProps: GetStaticProps<Props, { slug: string }> = async ({ params }) => {
	const slug = params!.slug;
	if (!findShortcut(slug)) {
		throw new Error(`en/go/[slug]: shortcut "${slug}" not found at build time`);
	}
	return { props: { target: `/go/${slug}`, slug } };
};

const EnGoSlugRedirect: NextPage<Props> = ({ target, slug }) => (
	<LocaleNeutralRedirect target={target} label={`/go/${slug}`} />
);

export default EnGoSlugRedirect;