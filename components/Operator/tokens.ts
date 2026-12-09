// Tokens do DS "gdantas · Operator" v4. Fonte da verdade: o artifact do DS
// (tokens.json). Cor só com significado: amber é a marca, ok é healthy,
// pager é incidente, violet é decoração. Verde não vira violet.
export const OP = {
	bg: '#09080d',
	bg2: '#111018',
	bg3: '#18161f',
	bg4: '#201d29',
	fg: '#f4f2f8',
	dim: '#a39fb0',
	dim2: '#8a8597',
	amber: '#dea627',
	amber2: '#d1a32e',
	amberHi: '#f0c35a',
	amberSoft: 'rgba(222,166,39,0.12)',
	amberWash: 'rgba(222,166,39,0.08)',
	amberLine: 'rgba(222,166,39,0.45)',
	violet: '#9650c0',
	violet2: '#7a409b',
	violetText: '#b07ad6',
	pager: '#c83ea7',
	pagerText: '#e05cbf',
	pagerWash: 'rgba(224,92,191,0.08)',
	ok: '#7fb886',
	okWash: 'rgba(127,184,134,0.08)',
	recede: '#2c2936',
	codeFg: '#d9d5e2',
	codeDim: '#5d586a',
	rule: 'rgba(244,242,248,0.08)',
	rule2: 'rgba(244,242,248,0.14)',
	dotGrid: 'rgba(244,242,248,0.10)',
	headerGlass: 'rgba(9,8,13,0.72)',
	// CSS vars setadas em <body> pelo lib/fonts.ts via next/font/google.
	// Fallback inline cobre o caso de a var não estar definida (build-time).
	font: 'var(--font-mono), ui-monospace, Menlo, monospace',
	sans: 'var(--font-sans), system-ui, sans-serif',
	// Escala de título. A hierarquia vem de peso e cor, não de tamanho gritando:
	// h1 = título de página, h2 = título de seção, display = o lema (uma vez).
	h1: 'clamp(34px, 4.2vw, 56px)',
	h2: 'clamp(28px, 3vw, 40px)',
	display: 'clamp(44px, 6vw, 84px)',
} as const;

export type OperatorTokens = typeof OP;
