import type { ImgHTMLAttributes } from 'react';

const HAS_VARIANTS = /^(\/(?:photos\/events|talks\/thumbs)\/.+)\.jpg$/;

/** Variante WebP de uma foto/capa local. URL de fora volta como veio. */
export function webp(src: string, width: 480 | 960): string {
	return src.replace(HAS_VARIANTS, `$1-${width}.webp`);
}

/** src/srcSet/sizes das variantes geradas por scripts/image-variants.sh.
 *  Só pra <img> na página: og:image e JSON-LD continuam no JPG. */
export function responsive(
	src: string,
	sizes: string,
): Pick<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes'> {
	if (!HAS_VARIANTS.test(src)) return { src };
	return {
		sizes,
		srcSet: `${webp(src, 480)} 480w, ${webp(src, 960)} 960w`,
		src: webp(src, 960),
	};
}
