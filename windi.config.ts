import defaultTheme from 'windicss/defaultTheme';
import { defineConfig } from 'windicss/helpers';

const colors = {
	gray: {
		50: '#f9fafb',
		100: '#eaeaeb',
		200: '#cacbcd',
		300: '#a7a9ac',
		400: '#696c71',
		500: '#282d34',
		600: '#232424',
		700: '#181b20',
		800: '#121518',
		900: '#0c0e10',
	},
	primary: {
		50: '#2196F3',
		100: '#2196F3',
		200: '#2196F3',
		300: '#2196F3',
		400: '#2196F3',
		500: '#2196F3',
		600: '#2196F3',
		700: '#2196F3',
		800: '#2196F3',
		900: '#2196F3',
	},
	secondary: {
		50: '#EC749C',
		100: '#EC749C',
		200: '#EC749C',
		300: '#EC749C',
		400: '#EC749C',
		500: '#EC749C',
		600: '#EC749C',
		700: '#F26191',
		800: '#F4558A',
		900: '#EC407A',
	},
};

export default defineConfig({
	darkMode: 'class',
	extract: {
		include: ['**/*.{jsx,tsx,css}'],
		exclude: ['node_modules', '.git', '.next'],
	},
	// O preflight só cobre tags que o scanner acha no JSX. canvas vem do three e
	// h4 do MDX dos READMEs, então precisam entrar na mão.
	preflight: { safelist: ['h4', 'canvas'] },
	plugins: [require('windicss/plugin/line-clamp'), require('windicss/plugin/typography')],
	shortcuts: {
		'default-focus':
			'focus:(outline-none ring-4 ring-offset-4 dark:ring-offset-gray-900 ring-primary-500)',
		'default-transition': 'transition ease-in-out duration-300',
	},
	theme: {
		extend: {
			animation: {
				wave: 'wave 2.25s ease-in-out infinite',
			},
			backgroundOpacity: {
				15: '0.15',
			},
			colors,
			fontFamily: {
				sans: ['var(--font-sans)', ...defaultTheme.fontFamily.sans],
			},
			keyframes: {
				wave: {
					'0%': { transform: 'rotate(0deg)' },
					'10%': { transform: 'rotate(14deg)' },
					'20%': { transform: 'rotate(-8deg)' },
					'30%': { transform: 'rotate(14deg)' },
					'40%': { transform: 'rotate(-4deg)' },
					'50%': { transform: 'rotate(10deg)' },
					'60%': { transform: 'rotate(0deg)' },
					'100%': { transform: 'rotate(0deg)' },
				},
			},
			saturate: {
				DEFAULT: {
					200: 'saturate(2)',
				},
			},
			transformOrigin: {
				70: '70% 70%',
			},
			typography: {
				DEFAULT: {
					css: {
						img: {
							maxWidth: '100%',
						},
					},
				},
			},
		},
		typography: {
			DEFAULT: {
				css: {
					pre: {
						marginTop: '0 !important',
						borderTopLeftRadius: '0 !important',
						borderTopRightRadius: '0 !important',
					},
				},
			},
		},
	},
});
