import { useSound } from 'use-sound';

// O menu antigo gravava { sound: false } em `settings`. O menu saiu, mas quem
// silenciou o clique continua sem ouvir.
function isMuted(): boolean {
	try {
		return JSON.parse(window.localStorage.getItem('settings') || '{}')?.sound === false;
	} catch {
		return false;
	}
}

export function useClick(): () => void {
	const [play] = useSound('/sounds/click.ogg', { volume: 0.05 });
	return () => {
		if (!isMuted()) play();
	};
}
