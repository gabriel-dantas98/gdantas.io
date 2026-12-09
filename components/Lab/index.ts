// Superfície pública do Lab. Os brinquedos são HTML/SVG puro; three só entra
// pelo AgentCameo (next/dynamic, chunk próprio).
export { LabTeaser } from './LabTeaser';
export { LabErrorBudget, budgetMath } from './ErrorBudget';
export { LabLatency, latencyMath } from './Latency';
export { LabCardinality } from './Cardinality';
export { LazyMount } from './LazyMount';
export { AgentCameo } from './AgentCameo';
