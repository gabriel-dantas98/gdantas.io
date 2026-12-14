import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import posthog from 'posthog-js';

import { LazyMount } from '~/components/Lab/LazyMount';

const RescueScene = dynamic(() => import('./three/RescueScene'), { ssr: false });

// O mesmo resgate em um quadro estático até o Three carregar ou sem WebGL.
export function Rescue({ label }: { label: string }) {
	const [ready, setReady] = useState(false);
	const still = (
		<div
			aria-hidden
			style={{
				position: 'absolute',
				inset: 0,
				background: 'url(/models/agents/rescue.webp) center / contain no-repeat',
				opacity: ready ? 0 : 1,
				transition: 'opacity .3s',
				pointerEvents: 'none',
			}}
		/>
	);
	return (
		<div
			role="img"
			aria-label={label}
			onClick={() => posthog.capture('rescue_scene_clicked', { source: 'manifesto' })}
			style={{ position: 'relative', width: '100%', maxWidth: 440, aspectRatio: '16 / 10' }}>
			<LazyMount style={{ position: 'absolute', inset: 0 }} placeholder={still} rootMargin="160px">
				{still}
				<RescueScene onReady={() => setReady(true)} />
			</LazyMount>
		</div>
	);
}
