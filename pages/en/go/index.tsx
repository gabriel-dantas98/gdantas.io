import '~/lib/i18n-en';

import { LocaleNeutralRedirect } from '~/lib/locale-neutral-redirect';

export default function EnGoIndexRedirect() {
	return <LocaleNeutralRedirect target="/go" label="/go" />;
}