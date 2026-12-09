# Redesign v3: todas as páginas

A home v2 já está pronta (`components/Home/*`, `components/pages/HomePage.tsx`). Agora o mesmo nível de cuidado vai para o resto do site. Pedido do Gabriel:

1. O redesign vale para **todas** as páginas, não só a home.
2. **As talks são o carro-chefe.** Entrar numa talk, achar a que interessa e assistir ou passar os slides precisa ser uma experiência ótima.
3. **3D e interações legais sobre o mundo de plataforma, SRE e DevOps.** Coisas para mexer, não só ler.

## Contrato comum

- **Stack:** Next 13.5 Pages Router, static export. Sem `getServerSideProps`, sem App Router. Pages em `pages/*.tsx` são shells; a lógica fica em `components/pages/<Nome>Page.tsx`. Toda rota tem par PT (`pages/x.tsx`) e EN (`pages/en/x.tsx`).
- **Estilo:** inline styles + `<style jsx>` com `OP` de `~/components/Operator`. Mesma linguagem da home v2:
  - Mono `OP.font` (Martian Mono; use `fontStretch`), prosa `OP.sans`.
  - Eyebrow 13–14px com tracking `.14em` em `OP.dim2`. Títulos 56–96px. Ênfase = uma palavra em `OP.amber`.
  - Conteúdo em `maxWidth: 1200`, `padding: '0 28px'`. Abaixo de 760px empilha, sem scroll horizontal.
  - Leia `components/Home/Hero.tsx` e `components/Home/Stage.tsx` como referência viva.
- **Movimento:** `useReveal`/`useGsapReady` de `~/components/Operator`. Respeite `prefers-reduced-motion`. Nada de Framer Motion.
- **Copy:** sempre `useT()`. Chaves novas ficam num namespace NOVO de topo (ex.: `talksV2`, `lab`, `aboutV2`). Escreva SÓ em `locales/_parts/pages/<seu-agente>.pt.json` e `.en.json`, no formato `{ "<namespace>": { ... } }`. Pode LER chaves existentes de `locales/*.json`, mas não edite `locales/pt.json` nem `en.json`; o merge é feito no fim. EN com a mesma voz, não tradução literal.
- **Analytics:** todo clique novo chama `posthog.capture('<noun>_<verb_past>', { props_snake_case })`, sem PII. Não renomeie nem remova eventos existentes (`talk_clicked`, `talk_card_clicked`, `presentation_played`, `presentation_src_opened`, `project_clicked`, `writing_post_opened`, `link_clicked`, `cta_clicked`, `contact_link_clicked`, `cv_link_clicked`). Liste no relatório final os eventos novos.
- **Cenas do deck:** em `public/deck-engine/scenes/<nome>.html`. Copie a estrutura de `public/deck-engine/scenes/hero-platform.html`, inclusive `<div id="notes" hidden><p></p><span></span></div>` (o engine quebra sem isso).
- **Assets:** 30 fotos em `public/photos/events/`, sprites em `/talks/sre-day-2026/deck/assets/{bugadeiro,vigia,grafos,helm,jeronimo}.png`, dados em `data/presentations.json`, `data/timeline.json`, `data/shortcuts.yaml`.
- **Não faça:**
  - `yarn build`, `yarn dev`, `yarn add` (exceto o agente 3D, ver brief), commit ou push.
  - Editar arquivo de outro agente.
  - Mencionar o projeto 3Dantas.
- **Verificação:** o dev server já roda em http://localhost:3000; não reinicie. Rode `yarn type-check`. Para ver a página, use Playwright headless (`npx playwright screenshot` ou script em `/tmp`) em 1440px e 375px.
