import React, { useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import posthog from 'posthog-js';

import { LazyMount } from './LazyMount';
import type { AgentName } from './three/stage';

const CameoScene = dynamic(() => import('./three/CameoScene'), { ssr: false });

// Participação especial de um agente 3D fora do /lab. O chunk de three + .glb
// só baixa quando o bloco chega perto da tela; até lá (e sem WebGL) fica o
// sprite 2D do deck no lugar.
export function AgentCameo({
	name,
	source,
	size = 160,
	label,
	style,
}: {
	name: AgentName;
	/** Onde ele aparece (prop do evento). */
	source: string;
	size?: number;
	/** Nome acessível. Sem label, é decorativo. */
	label?: string;
	style?: React.CSSProperties;
}) {
	const [ready, setReady] = useState(false);
	const onPoke = useCallback(
		(quirk: string) => posthog.capture('agent_cameo_clicked', { agent: name, quirk, source }),
		[name, source],
	);
	const sprite = (
		<span
			aria-hidden
			style={{
				position: 'absolute',
				left: '50%',
				bottom: '12%',
				width: '46%',
				aspectRatio: '72 / 74',
				transform: 'translateX(-50%)',
				// Sprite do deck: folha de 6 quadros, mostra o primeiro.
				background: `url(/talks/sre-day-2026/deck/assets/${name}.png) 0 0 / 600% 100% no-repeat`,
				imageRendering: 'pixelated',
				opacity: ready ? 0 : 0.9,
				transition: 'opacity .3s',
				pointerEvents: 'none',
			}}
		/>
	);
	return (
		<div
			role={label ? 'img' : undefined}
			aria-label={label}
			aria-hidden={label ? undefined : true}
			style={{ position: 'relative', width: size, height: size, flexShrink: 0, ...style }}
		>
			<LazyMount
				style={{ position: 'absolute', inset: 0 }}
				placeholder={sprite}
				rootMargin="120px"
			>
				{sprite}
				<CameoScene name={name} onPoke={onPoke} onReady={() => setReady(true)} />
			</LazyMount>
		</div>
	);
}
