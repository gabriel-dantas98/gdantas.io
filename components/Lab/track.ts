import posthog from 'posthog-js';

export type LabExperiment = 'slo' | 'latency' | 'cardinality';

// Eventos do Lab seguem `lab_<algo>_<verbo_passado>`. Sem PII: só nomes de
// experimento, labels e números da simulação.
const started = new Set<LabExperiment>();

// Primeira mexida em cada experimento por carregamento de página.
// `source` diz se foi no /lab ou num experimento embutido em outra página.
export function labStarted(experiment: LabExperiment, source = 'lab') {
	if (started.has(experiment)) return;
	started.add(experiment);
	posthog.capture('lab_interaction_started', { experiment, source });
}

export function labTrack(event: `lab_${string}`, props: Record<string, string | number | boolean>) {
	posthog.capture(event, props);
}
