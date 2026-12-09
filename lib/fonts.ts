import { IBM_Plex_Sans, Martian_Mono } from 'next/font/google';

// Self-hosted via next/font/google — sem render-blocking nem requests pro
// gstatic. As CSS vars `--font-mono` e `--font-sans` ficam expostas via
// className aplicado no <body> pelo _app.tsx, e o OP token usa elas.
//
// Martian Mono é a voz da marca (DS v4). Variável: peso 100–800 e largura
// 75–112.5 — use `font-stretch` (larga em título, condensada em legenda).
export const martianMono = Martian_Mono({
	subsets: ['latin'],
	axes: ['wdth'],
	display: 'swap',
	variable: '--font-mono',
	fallback: ['ui-monospace', 'Menlo', 'monospace'],
	adjustFontFallback: false,
});

// Plex Sans fica só pra prosa.
export const plexSans = IBM_Plex_Sans({
	subsets: ['latin'],
	weight: ['400', '500', '700'],
	display: 'swap',
	variable: '--font-sans',
	fallback: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
});

export const fontVars = `${martianMono.variable} ${plexSans.variable}`;
