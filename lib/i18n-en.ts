import enDict from '~/locales/en.json';

import { registerEnglish } from './i18n';

// Import de efeito: `import '~/lib/i18n-en'` numa página põe o EN no chunk dela.
registerEnglish(enDict);
