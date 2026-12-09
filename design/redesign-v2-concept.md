# Redesign v2: conceito da home (rascunho)

Pedido do Gabriel: um redesign mais ousado, com elementos novos e um jeito novo de contar o trabalho e o histórico. Usar analogias, puxar criatividade + Platform Engineering + DevEx e mostrar o que ele criou pra comunidade e pras talks, com previews de verdade.

Base já pronta na branch `feat/redesign-v4-foundation`: tokens v4 em `components/Operator/tokens.ts` e Martian Mono em `lib/fonts.ts`. Nada commitado ainda.

## Seções da home

1. **Hero:** título em HTML ("Platform Engineering é pavimentar o caminho que todo mundo usa"). Ao lado, um diagrama isométrico da plataforma, montado com o kit do deck (`iso()`), com os 5 agentes em cima e pacotes circulando.
2. **Em analogias.** Cada cartão tem o título na analogia e o nome técnico como eyebrow:
   - IDP / Backstage = mapa do shopping ("você está aqui"; liga com a talk "Engenharia navegável").
   - Golden path = trilha marcada na montanha (usa a foto `trilha-geleira.jpg`).
   - Time de plataforma = Guarda Costeira, "So others may live" (já está na doctrine).
   - Agentes / MCP = equipe de bastidores (os 5 agentes).
3. **Trajetória:** a carreira como camadas que se empilham (LayerStack/IsoLayers), a partir de `data/timeline.json`.
4. **Palco:**
   - A talk em destaque com preview ao vivo (o deck do SRE Day em `local-iframe`).
   - Uma grade das outras 15 talks com preview em modal (`PresentationPreview` / `PreviewModal`).
   - Uma faixa de fotos de eventos e números: 16 talks e as cidades.
5. **Oficina:** o que ele criou pra comunidade, em cartões no estilo cartucho do DS:
   - repos open source
   - o deck como código
   - o elenco de agentes (3D em `design/agents3d`)
   - o encurtador `/go`
   - awesome-platform-engineering
6. **Ping:** mantém o CTA atual. Os eventos PostHog `cta_clicked` e `contact_link_clicked` têm que continuar disparando.

## Insumos

- **Motor do deck:** reaproveitar os arquivos do DS (`deck/engine.js`, `embed.js`, `kit.js` e os assets) copiando pra `public/deck-engine/`. Hoje eles estão no artifact do DS: https://claude.ai/artifact/WrVYCvpjFwpajiz2Xxwv4s.
- **Fotos:** as 29 curadas estão no grupo Fotos do DS e precisam ir pra `public/photos/`.
- **Dados:** `data/presentations.json` tem 16 talks, com preview em youtube, google-slides, canva, spotify, pdf ou local-iframe.
- **Regras:** copy em PT e EN juntos; `posthog.capture` em todo clique novo (por exemplo `analogy_card_clicked` e `community_item_clicked`).

## Contrato das seções (trabalho em paralelo)

- Cada seção vive em `components/Home/<Nome>.tsx`, exporta `export function <Nome>Section()` sem props obrigatórias e devolve um `<section id="...">` completo.
  - O fundo pode ocupar a largura toda.
  - O conteúdo fica num wrapper com `maxWidth: 1200`, `margin: '0 auto'` e `padding: '0 28px'`.
  - Espaço vertical entre seções: `padding: '144px 0'`.
- **Estilo:** inline styles com `OP` de `~/components/Operator`, como no resto do repo.
  - Mono: `OP.font` (Martian Mono, use `fontStretch` 75–112.5%). Prosa: `OP.sans`.
  - Escala do deck: eyebrow 13–14px com tracking `.14em` em `OP.dim2`; título de seção 56–96px; ênfase = UMA palavra em `OP.amber` dentro do título.
  - Responsivo: abaixo de 760px empilha.
- **Movimento:** `useReveal` de `~/components/Operator` para entrar no scroll. Respeite `prefers-reduced-motion`. Nada de Framer Motion.
- **Copy:** sempre via `useT()`, com chaves `homeV2.<secao>.*`. Arrays usam `homeV2.x.items[0].title`. Cada seção escreve SÓ em `locales/_parts/<secao>.pt.json` e `locales/_parts/<secao>.en.json`, no formato `{ "<secao>": { ... } }`. Não edite `locales/pt.json` nem `en.json`: o merge final é feito por quem monta a home.
- **Analytics:** todo clique novo chama `posthog.capture('<noun>_<verb_past>', { ...props snake_case })`, sem PII.
- **Diagramas do deck:**
  - Cenas em `public/deck-engine/scenes/<nome>.html`, carregando `/deck-engine/deck.css`, `/deck-engine/kit.js`, `/deck-engine/engine.js` e `/deck-engine/embed.js`.
  - Antes do engine: `window.__deckBase = '/talks/sre-day-2026/deck/'`. Opcionais: `window.__deckAuto = 2600` (percorre os beats) e `__deckBeat`.
  - A cena precisa do markup que o engine espera: `<canvas id="stage">`, `#hud`, `#notes`, `#ov`, `#help` e `#loading`.
  - Na página, a cena entra por `<iframe src="/deck-engine/scenes/x.html" loading="lazy">` em 16:9 (o CSP já libera `frame-src 'self'`).
  - API do kit: veja `components/KitDiagrama/preview.html` no DS e o comentário no topo de `public/deck-engine/kit.js`.
- **Assets disponíveis:**
  - 30 fotos em `public/photos/events/`.
  - Sprites dos agentes em `/talks/sre-day-2026/deck/assets/{bugadeiro,vigia,grafos,helm,jeronimo}.png`.
  - Logos em `/talks/sre-day-2026/deck/assets/lg_*.png`.
  - Dados em `data/presentations.json`, `data/timeline.json` e `data/shortcuts.yaml`.
- **Não rode `yarn build` nem `yarn dev`:** o servidor de dev já está rodando na porta 3000 e o build sobrescreve o `.next` dele. Use só `yarn type-check`. Nada de commit.

## Pendências vistas no teste da fundação

- `/links`: o texto dos cartões aparece ilegível. Conferir se é a animação de embaralhar o texto ou a fonte nova.
- `/projects`: os nomes de repo aparecem cortados com "…", mas em produção já é assim.
- PostHog é bloqueado pelo CSP (`script-src` não libera `us-assets.i.posthog.com`). Já acontecia antes; vale um fix separado.
