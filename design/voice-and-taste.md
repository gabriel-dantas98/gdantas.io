# Voz e gosto: correção de rumo do redesign

O Gabriel viu a v2 e não gostou do resultado. O que ele disse:

- **As referências legais caíram.** O site antigo tinha `cat ~/.about`, `kubectl get topology`, `MANIFESTO.md`, `CHALLENGES.txt`, `$ ping gd`, cluster `sa-east-1` e o lema **"So Others May Live"**. A v2 trocou isso por cartão genérico.
- **Ficou engessado no design system.** Grade de cartões iguais, todos com a mesma moldura.
- **Card de talk sem imagem de preview não é aceito.** Todas as 16 talks agora têm capa real em `data/presentations.json` → `thumbnail` (`/talks/thumbs/<slug>.jpg`: primeiro slide, thumbnail do vídeo ou capa do episódio). Toda visualização de talk mostra a capa.
- **Copy com cara de IA ("slop") não serve.** Use a voz dele, tirada dos materiais reais abaixo.

## A voz do Gabriel (fontes reais)

Leia, além disto, `git show HEAD:locales/pt.json` (copy do site em produção) e as notas do deck em `public/talks/sre-day-2026/deck/index.html`.

- Primeira pessoa, informal, PT de conversa: "trocar figurinha", "o que funciona, o que dói", "me chama pra desenhar junto", "a inbox tá aberta".
- Humor seco de quem está de plantão: "pra que o time de produto consiga fazer o trabalho deles sem tropeçar em yaml", "Quando dev e ops compartilham o mesmo pager, o código sai diferente", "Plantão é uma excelente forma de aprender como os sistemas funcionam".
- Opinião clara, sem hedge: "DevOps pra mim é cultura, não ferramenta nem cargo". "Métrica preferida: tempo que outros ganharam sem perceber. Quanto mais invisível, melhor."
- O manifesto, que precisa voltar: "Plataforma é um trabalho de bastidores… O primeiro time de plataforma em que trabalhei tinha o lema **"So Others May Live"**: fazemos coisas complexas pra que outros não precisem, vamos onde outros não iriam, pra fazer aquilo que não fariam, sem ninguém notar que a gente existe."
- Prefira exemplos das talks públicas, como o catálogo de serviços do Backstage e os templates criados pelos times. Só cite métricas com fonte pública.
- Pessoa de verdade: pós em ML Eng, MBA em AI Eng + multi-agents, teologia pastoral, mangá, podcast na CPTM, ARAM na sexta.
- Terminal como linguagem: títulos como comandos (`cat ~/.doctrine`, `ls ~/talks`, `kubectl get pods --watch`). É referência dele, não decoração. Use com intenção, misturado a títulos humanos grandes.
- `:)` e `—` aparecem no texto dele. Emoji decorativo, não.

Palavras proibidas (slop): "elevar", "potencializar", "jornada transformadora", "seamless", "next-gen", "desbloquear", "no mundo de hoje", "vale ressaltar", título com três adjetivos. Também nada de frase de efeito vazia do tipo "Mais que X, Y".

## Gosto visual (design-taste-frontend, adaptado a este repo)

- **Variância 8, movimento 6, densidade 4.** Layout assimétrico: grade com frações (2fr 1fr), sobreposição, proporções de imagem misturadas (4:3 ao lado de 16:9). No celular, tudo vira coluna única.
- **Sem a fileira de 3 cartões iguais.** Use bento assimétrico, zig-zag, scroll horizontal ou lista com divisórias. O DS (`OP`) é paleta e tipografia, não um molde.
- **Mídia de verdade em todo lugar.** Capas das talks, fotos de evento (`public/photos/events/`), sprites e modelos 3D dos agentes, o deck rodando. Card só com texto é o último recurso.
- **Interações com física.** Tilt 3D que segue o mouse na capa da talk, borda com spotlight sob o cursor, marquee que reage ao scroll, coverflow/carrossel das talks, text-scramble só onde for terminal. Anime só `transform`/`opacity`. Respeite `prefers-reduced-motion`.
- **Estados completos.** Busca sem resultado com empty state bonito, skeleton nos embeds, erro de embed com fallback para a capa e o link.
- **Uma cor de acento:** `OP.amber`. Violeta e pager só como sinal (status), não como decoração. Sem glow neon, sem texto em gradiente.
