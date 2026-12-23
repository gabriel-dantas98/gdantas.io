import { LocaleNeutralRedirect } from '~/lib/locale-neutral-redirect';

export default function EnErrorRedirect() {
	return <LocaleNeutralRedirect target="/error" label="/error" />;
}