import React from 'react';

// Patch bordado no espírito do emblema dos rescue swimmers (não é a insígnia
// deles): a mão saindo da água segurando a boia, o ofício em cima, o lema
// embaixo e um `$_` escondido na água. Gerado com o Codex (image_generation)
// e salvo em public/emblem/.
export function Emblem({ size = 220, label }: { size?: number; label: string }) {
	return (
		// eslint-disable-next-line @next/next/no-img-element
		<img
			src="/emblem/so-others-may-live.webp"
			alt={label}
			width={size}
			height={size}
			loading="lazy"
			decoding="async"
			style={{ display: 'block', width: size, height: size, objectFit: 'contain' }}
		/>
	);
}
