// Peças das páginas de trabalho (/projects, /links, /writing, /sidequests,
// /status, /go, 404). Só UI de cliente aqui; `catalog-data.ts` é importado direto
// pelo getStaticProps de quem precisa.

export { PageHero } from './PageHero';
export { ChipGroup, type ChipOption } from './Chips';
export { CatalogRow, EntitySheet, type CatalogLabels } from './Catalog';
export { PodGame } from './PodGame';
export { IncidentHero, usePathLocale } from './Incident';
