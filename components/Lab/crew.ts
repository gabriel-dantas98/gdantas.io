// Mesma fila no notebook e na chamada do Lab, sem carregar Three.js para exibir os sprites.
export const CREW = ['jeronimo', 'gabriel', 'indice', 'bugadeiro', 'vigia', 'grafos', 'helm'] as const;
export type AgentName = (typeof CREW)[number];

export function agentSprite(name: AgentName) {
	return `url(/models/agents/${name}.webp)`;
}
