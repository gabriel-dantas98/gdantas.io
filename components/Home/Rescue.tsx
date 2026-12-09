import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import posthog from 'posthog-js';

import { LazyMount } from '~/components/Lab/LazyMount';

const RescueScene = dynamic(() => import('./three/RescueScene'), { ssr: false });

// Agentes se ajudando do lado do manifesto: o vigia tira o bugadeiro da água.
// Até o three carregar (ou sem WebGL) ficam os sprites do deck lado a lado.
export function Rescue({ label }: { label: string }) {
	const [ready, setReady] = useState(false);
	const sprite = (name: string, left: string) => (
		<span
			key={name}
			aria-hidden
			style={{
				position: 'absolute',
				left,
				bottom: '14%',
				width: '22%',
				aspectRatio: '72 / 74',
				background: `url(/talks/sre-day-2026/deck/assets/${name}.png) 0 0 / 600% 100% no-repeat`,
				imageRendering: 'pixelated',
				opacity: ready ? 0 : 0.9,
				transition: 'opacity .3s',
				pointerEvents: 'none',
			}}
		/>
	);
	const sprites = [sprite('vigia', '14%'), sprite('bugadeiro', '44%')];
	return (
		<div
			role="img"
			aria-label={label}
			onClick={() => posthog.capture('rescue_scene_clicked', { source: 'manifesto' })}
			style={{ position: 'relative', width: '100%', maxWidth: 440, aspectRatio: '16 / 10' }}>
			<LazyMount style={{ position: 'absolute', inset: 0 }} placeholder={<>{sprites}</>} rootMargin="160px">
				{sprites}
				<RescueScene onReady={() => setReady(true)} />
			</LazyMount>
		</div>
	);
}
