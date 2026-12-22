import clsx from 'clsx';

import type { WithClassName } from '~/types';

// Cores do status do Discord (ver DISCORD_STATUS_COLOR): [pulso, ponto].
const COLORS: Record<string, [string, string]> = {
	gray: ['#696c71', '#282d34'],
	green: ['#4ade80', '#22c55e'],
	red: ['#f87171', '#ef4444'],
	yellow: ['#facc15', '#eab308'],
};

interface IndicatorProps extends WithClassName {
	color?: string;
	pulse?: boolean;
}

export function Indicator({ className, color = 'gray', pulse = false }: IndicatorProps) {
	return (
		<span
			className={clsx(
				'relative inline-flex justify-center items-center w-5 h-5 mr-3',
				className,
			)}
		>
			<span className="absolute flex h-3 w-3">
				{pulse && (
					<span
						className="absolute inline-flex w-full h-full opacity-75 rounded-full motion-safe:animate-ping"
						style={{ backgroundColor: COLORS[color]?.[0] }}
					/>
				)}
				<span
					className="relative inline-flex w-3 h-3 rounded-full"
					style={{ backgroundColor: COLORS[color]?.[1] }}
				/>
			</span>
		</span>
	);
}
