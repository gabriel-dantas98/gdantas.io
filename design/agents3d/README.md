# agents3d · o elenco em blocos

Os cinco agentes do deck, o Índice e o Gabriel como modelos 3D low-poly em cubos, com pixel art. A técnica é a dos "monstrinhos de blocos" de mods de Minecraft: poucos cubos, uma textura 64×64 em box UV, cabeça grande e animação por ossos. Os cinco originais vêm dos sprites do grupo **Elenco** e o Índice foi desenhado direto no rig. O avatar do Gabriel usa as referências pessoais e um esqueleto próprio.

```
design/agents3d/
  agents/<nome>.mjs      spec de cada agente: cabeça, adereços, paleta, pintura, quirks
  lib/rig.mjs            corpo humanoide compartilhado, pálpebra, pintura base, idle/sway/blink
  lib/                   writers sem dependência: png, glb, bbmodel, geometria box UV
  build.mjs              spec → out/<nome>.png + .glb + .bbmodel (+ out/agents.json)
  out/                   artefatos gerados (o .glb é o que o three.js carrega)
  stage.js               palco three.js compartilhado: renderer, luzes, pedestal, classe Agent
  preview.html           vitrine: o elenco inteiro ou um agente por vez, com os quirks
  scene.html             cena do GIF: os 4 passando um pacote (loop determinístico)
  tools/gif.py           grava a scene.html quadro a quadro e monta o GIF
  elenco-4.gif           o GIF gravado (Vigia, Grafos, Helm, Jerônimo)
  vendor/                three@0.160.0 (mesma versão do engine.js do deck) + GLTFLoader
  ref/<nome>.gif         sprites 2D originais, só pra comparar
```

## O elenco

| agente | papel | cubos | ossos | .glb | cabeça | adereços |
|---|---|---|---|---|---|---|
| Bugadeiro | `bug-developer` | 24 | 8 | 48 KB | engrenagem laranja, 5 dentes | lupa (dir.), chave inglesa (esq.) |
| Vigia | `plantonista` | 20 | 9 | 45 KB | domo vermelho com sirene (osso `siren`) | caneca de café (dir.), pager no pulso (esq.) |
| Grafos | `sre-observability` | 21 | 8 | 43 KB | capacete laranja com 2 antenas | gráfico na tela do peito, gauge no pulso (esq.) |
| Helm | `sre` | 35 | 9 | 59 KB | leme: aro, 8 raios e 8 manoplas (osso `wheel`), cubo central dourado com o visor | — |
| Jerônimo | `sao-jeronimo` | 19 | 10 | 49 KB | livro aberto em V (ossos `page_l`/`page_r`) | manual na mão (esq.) |
| Índice | `developer-portal` | 21 | 8 | 40 KB | fichário verde com abas | crachá e árvore do catálogo no peito |
| Gabriel | `platform-engineer` | 65 | 9 | 86 KB | óculos redondos de aro fino e barba | credencial de evento, camiseta Backstage, notebook, relógio, tênis brancos |

O Gabriel tem 32 pixels por bloco e atlas de 256×128. A face, a credencial e a camiseta usam `uvSize` para ganhar resolução na textura. O B nas costas é uma versão em pixel art do [ícone do Backstage](https://github.com/cncf/artwork/tree/main/projects/backstage). O exportador aplica a escala na raiz do GLB. Assim o reflexo dos óculos, os dedos e a barba têm mais detalhe e o avatar continua da altura dos bots. O `.bbmodel` conserva as coordenadas originais.

Na home, Gabriel acena ao entrar e confirma o chamado depois que o Índice consulta o catálogo. A primeira meia-volta acontece depois do aceno. A cada 16 a 22 segundos, ele tenta mostrar a estampa de novo e espera se houver um incidente ou um gesto em curso. Use `node design/agents3d/build.mjs` e copie o modelo atualizado e o manifesto de `out/` para `public/models/agents/`.

## Pipeline: modelar → exportar .glb → carregar no three.js

### 1. Modelar

Tem dois caminhos, e eles geram a mesma coisa:

- **Por script** (como o elenco foi feito): edite `agents/<nome>.mjs` e rode `node design/agents3d/build.mjs <nome>` (sem nome, builda todos e regrava `out/agents.json`). Cada cubo tem `from`/`to` em pixels do modelo (16 px = 1 bloco, chão em y=0, frente pra **-Z**) e `uv`, o canto do box UV no atlas. A pintura é código: cada material tem uma rampa de 4 tons e o `Atlas.shade` dá o volume de bloco (topo claro, base escura). O resto são detalhes por face: visor, placa do peito, parafusos.
- **No Blockbench**: abra `out/<nome>.bbmodel` (formato *Generic Model*, box UV). Os ossos, cubos, textura embutida e todos os clipes já vêm prontos. Mexa à vontade.

Escolha **uma** fonte da verdade por agente. Se o Blockbench virar o editor, o `.bbmodel` passa a mandar e o `build.mjs` não roda mais pra ele, porque sobrescreveria o arquivo.

#### O rig compartilhado (`lib/rig.mjs`)

Os bots têm o mesmo corpo. O que muda é a cabeça, os adereços, a paleta e os gestos. O `humanoid({ props: { r, l } })` devolve os ossos do corpo, com os adereços de cada mão:

```
root
├─ leg_r / leg_l      pivô (±3, 5, 0)   perna + bota
└─ body               pivô (0, 5, 0)    cintura + tronco + ombreiras
   ├─ arm_r / arm_l   pivô (±6, 11, 0)  braço + mão + adereços
   └─ head            pivô (0, 14, 0)   cada agente monta a sua
```

E o atlas reserva as mesmas regiões pro corpo em todos, então cabeça e adereços ficam com o resto:

| região | canto UV | material |
|---|---|---|
| cabeça | (0, 0), até 36×18 | livre por agente |
| tronco / cintura | (36, 0) / (36, 11) | `torso` / `waist` |
| ombreiras | (0, 18) | `shoulder` |
| botas | (16, 18) | `boot` |
| mãos | (34, 21) | `hand` |
| pernas | (46, 21) | `leg` |
| braços | (0, 27) | `arm` |

O resto do rig:

- `eyelid(visor, uv)` cria a pálpebra pro visor.
- `paintAgent(tex, cubes, ramps, decor, opts)` sombreia cada pedaço do atlas uma vez e aplica os detalhes base (quina da ombreira, sola, juntas da mão, brilho do visor). Depois chama `decor[material]` do agente. Falta de rampa pra algum material dá erro.
- `baseAnimations({ T, blink, sway })` gera `idle`, `sway` e `blink`.
- `poses(...)` e as poses de braço `ARM` (`raiseR`/`raiseL`, `acrossR`/`acrossL`) já resolvidas pra chibi.

**O build confere o atlas.** O `checkAtlas` falha se dois pedaços diferentes de box UV se sobrepõem ou se algum sai do 64×64. Peças repetidas (dentes, raios do leme, mãos, botas) podem dividir o mesmo pedaço, desde que tenham o mesmo tamanho.

Regras de estilo que fazem funcionar:

- Cabeça é ~40% da altura e mais larga que o tronco.
- Poucos cubos (de 19 a 35) e 1 texel por pixel de modelo. Nada de textura esticada.
- Peças repetidas dividem o mesmo pedaço do atlas.
- Cores vêm da sprite do Elenco: extraia a paleta da GIF e monte rampas de 4 tons.
- Sem contorno preto na textura. O contorno do 2D vira sombra de face no 3D.
- Cada agente tem que lembrar a **sprite dele**, e não um personagem de outra franquia. Na dúvida, puxe mais pro papel (sirene de plantão, leme de SRE, livro do manual).

### 2. Animar: camadas + quirks de personalidade

A animação é montada em camadas. Cada camada é um clipe separado no `.glb`, e o `AnimationMixer` do three.js toca vários clipes ao mesmo tempo:

| clipe | loop | o que faz | quando toca |
|---|---|---|---|
| `idle` | T (2,0 a 3,2 s) | o corpo sobe e desce 1 px e a cabeça acompanha atrasada | sempre |
| `sway` | T | a cabeça balança 2° e os braços balançam em contrafase | sempre, menos durante um quirk |
| `blink` | 2,9 a 4,6 s | a pálpebra salta na frente do visor por ~0,14 s (`step`) | sempre |
| `quirk_*` | uma vez | gesto de personalidade do agente | de vez em quando, por cima do idle |

Cada um tem o seu ritmo: o Vigia (plantonista) respira rápido (T 2,0 s) e o Helm respira devagar, com balanço menor (T 3,0 s, `sway: 0.7`). Com períodos diferentes, o elenco quase nunca pisca em sincronia.

**Por que `idle` e `blink` têm períodos diferentes:** no Bugadeiro, 2,4 s e 3,4 s só voltam a coincidir a cada 40,8 s, então o loop combinado não parece repetido.

**Por que a pálpebra fica escondida:** ela mora *dentro* da cabeça e só aparece quando salta pra frente. Assim a pose de repouso já é a de olho aberto, e fica certa em qualquer visualizador, sem truque de escala.

#### Quirks: os braços contam quem é o agente

Um quirk é um clipe curto (2 a 3 s, `loop: false`) que mostra o que o agente *faz*. O preview sorteia um a cada 5 a 9 s, e os botões tracejados disparam na hora.

| agente | quirk | botão | gesto |
|---|---|---|---|
| Bugadeiro | `quirk_inspect` | inspecionar | o ombro avança, a lupa sobe na frente do peito, a cabeça desce até ela e varre procurando o bug |
| Bugadeiro | `quirk_fix` | consertar | a chave vai pra frente do peito, dá três apertos de catraca e termina com um pulinho de "pronto" |
| Vigia | `quirk_pager` | olhar o pager | a sirene pulsa 3×, ele leva um susto (pulinho no `root`), ergue o pulso e lê o pager |
| Vigia | `quirk_coffee` | tomar café | leva a caneca até a frente do visor, dá um gole demorado e suspira |
| Grafos | `quirk_point` | apontar o gráfico | cruza o braço até a tela do peito, olha pra baixo e dá dois toques no gráfico |
| Grafos | `quirk_gauge` | checar o gauge | ergue o pulso, confere o mostrador e faz que sim |
| Helm | `quirk_steer` | girar o leme | as duas mãos seguram um leme imaginário e a cabeça (o osso `wheel`) dá uma volta inteira, mas o visor não gira |
| Helm | `quirk_wave` | acenar | braço direito aberto pro lado, três balanços e a cabeça inclina junto |
| Jerônimo | `quirk_read` | ler | ergue o manual, inclina a cabeça e a página direita vira duas vezes |
| Jerônimo | `quirk_eureka` | eureka | as páginas batem como asas, os braços abrem e ele dá dois pulinhos |
| Índice | `quirk_register` | registrar o serviço | carimba o registro quando o Helm termina o deploy |
| Índice | `quirk_lookup` | consultar o catálogo | ergue o crachá e procura o time quando o pager toca |
| Gabriel | `quirk_wave` | acenar | levanta o braço livre e acena com o antebraço |
| Gabriel | `quirk_ack` | confirmar o chamado | olha pro Índice e faz que sim com a cabeça |
| Gabriel | `quirk_backstage` | mostrar a camiseta | vira de costas, segura a pose por 1,14 s e volta |

**Como o quirk entra sem brigar com o idle** (`stage.js`, `Agent.play`):

1. O quirk usa os mesmos ossos do `sway` (cabeça e braços). Por isso, ao entrar, o `sway` sai em crossfade: `sway.crossFadeTo(quirk, 0.3)`.
2. O quirk toca uma vez (`LoopOnce` + `clampWhenFinished`) e termina na pose de repouso.
3. No evento `finished` do mixer, o `sway` volta em crossfade: `quirk.crossFadeTo(sway, 0.35)`.
4. O `idle` e o `blink` nunca param: o corpo continua respirando durante o gesto.

**Regras pra escrever um quirk que não quebra:**

- **Um canal, uma camada.** Dois clipes animando o mesmo canal do mesmo osso (por exemplo, `body.position` no `idle` e no quirk) viram *média* no mixer, e os dois saem pela metade. Se o quirk precisa mexer num canal que o `idle` usa, coloque o movimento em outro osso. Os pulinhos (`quirk_fix`, `quirk_pager`, `quirk_eureka`) vão no `root` por isso.
- **Partes que se mexem sozinhas ganham osso próprio.** A sirene do Vigia, o leme do Helm e as páginas do Jerônimo são ossos filhos da cabeça. Assim o quirk anima só eles, sem tirar o visor do lugar.
- **Braço de chibi é curto.** Ele não alcança o rosto nem a frente do peito só girando. Anime também a `position` do osso do braço (o ombro avança 2–3 px) e deixe a cabeça ir até a ferramenta. As poses `ARM.*` do rig já vêm resolvidas.
- **Não esconda o gesto atrás da cabeça.** Cabeça grande tapa braço levantado de frente. O aceno do Helm abre o braço pro lado (z ≈ 100–128°), e não pra cima, porque pra cima a mão some atrás do leme.
- **Comece e termine em `REST`.** Assim a troca com o `sway` não dá tranco.
- **Calcule a pose, não chute o sinal.** O preview expõe `window.__agent` (`agents`, `turntable`, `stage`). Congele um agente num instante com `agent.poseAt({ idle: [0, 1], quirk_x: [t, 1] })` e meça a ferramenta com `bone.localToWorld`. Rotação é Euler XYZ do three.js, em graus. Com o modelo olhando pra -Z, girar o braço em +X leva a mão pra frente.

#### Como escrever as tracks

Os dois jeitos vivem em `agents/<nome>.mjs`:

- **Função contínua** pra loops: `fn: (t) => [x, y, z]`, com senos. O build amostra a 24 fps no `.glb` e em 8 keyframes catmull-rom no `.bbmodel`.
- **Poses-chave** pra gestos: `...poses([[t, [x, y, z]], ...])`. No `.glb` vira uma curva suavizada (smoothstep entre as poses). No `.bbmodel` cada pose vira um keyframe, que é o que se edita no Blockbench.

Canais: `position` em pixels do modelo (relativo ao repouso), `rotation` em graus, `scale` como multiplicador. Use `interp: 'step'` pra cortes secos, como o piscar.

No Blockbench, os quirks aparecem como animações *Play Once*, e o resto como *Loop*.

> Ainda não testado no Blockbench: o `.bbmodel` é gerado por script e ninguém o abriu lá. Fique de olho nos sinais de `position` X e de `rotation` X/Y das animações: alguns formatos do Blockbench invertem esses eixos na exibição. Se o gesto aparecer espelhado lá, mas certo no `.glb`, é isso.

### 3. Exportar .glb

- **Script**: o `build.mjs` já escreve `out/<nome>.glb`. São um nó por osso e uma malha por osso, textura `NEAREST` embutida e os clipes de animação. Cada agente fica entre 43 e 59 KB. Builds sem nome também regravam `out/agents.json`, o manifesto que o preview lê (`name`, `order`, `label`, `role`, `blurb`, `cubes`, `bones` e `quirks` com o rótulo do botão).
- **Blockbench**: *File → Export → Export glTF Model*, com *Export Animations* ligado e o formato `.glb`. Ele sai na mesma convenção (frente pra -Z, 1 bloco = 1 unidade).

### 4. Carregar no three.js do deck

O `engine.js` do deck usa three **r160**. Use a mesma versão e o `GLTFLoader` dela (em `vendor/`). O jeito curto é reaproveitar o `stage.js`:

```js
import { createStage, loadAgent } from './stage.js';

const { renderer, scene, camera } = createStage(el); // ACES, sRGB, sombras, luzes do preview
const vigia = await loadAgent('vigia'); // vem virado pra câmera, com idle + sway + blink tocando
scene.add(vigia.root);
vigia.setAuto(true); // quirk sorteado a cada 5–9 s
vigia.play('quirk_pager'); // ou na hora certa
// no loop: vigia.update(dt); renderer.render(scene, camera);
```

Sem o `stage.js`, o essencial é isto:

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

new GLTFLoader().load('out/bugadeiro.glb', (gltf) => {
	const agent = gltf.scene;
	agent.rotation.y = Math.PI; // modelos em blocos olham pra -Z; vire pra câmera
	agent.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
	scene.add(agent);

	const mixer = new THREE.AnimationMixer(agent);
	const actions = {};
	for (const clip of gltf.animations) {
		const a = (actions[clip.name] = mixer.clipAction(clip));
		if (clip.name.startsWith('quirk_')) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
		else a.play(); // idle + sway + blink juntos
	}
	// quirk: actions.sway.crossFadeTo(actions.quirk_fix.reset().play(), 0.3) e o inverso no 'finished'
	// (a versão completa está em stage.js, em Agent.play)
	// no loop: mixer.update(dt)
});
```

Ideia pro deck (ainda não implementada): um quirk pode virar ação de beat, por exemplo um slide que dispara `quirk_inspect` quando o beat entra.

O renderer do deck já tem `ACESFilmicToneMapping`, sRGB e sombras. O palco usa o mesmo setup, com exposição 1.25 pra o laranja não escurecer. O `GLTFLoader` respeita o sampler `NEAREST`, então a pixel art chega nítida.

## Rodar o preview

O `.glb` é carregado via `fetch`, então precisa de servidor (não abre por `file://`):

```bash
python3 -m http.server 4173 --directory design/agents3d
```

Depois abra `http://127.0.0.1:4173/preview.html`. A aba **Todos** põe o elenco no pedestal largo (arrastar gira o pedestal, "agitar o elenco" dispara um quirk em cada um). Cada aba de agente mostra ele girando, a sprite 2D no canto, os botões de quirk e o atlas. A câmera calcula a distância pelo que precisa caber, então o elenco não corta em tela estreita.

### A cópia publicada como Artifact

O Artifact não serve `.glb` nem carrega scripts de CDN fora da lista dele. Por isso a cópia publicada:

- leva cada `.glb` como `out/<nome>.glb.txt` em base64 (`base64 -i out/vigia.glb -o …`);
- usa um `stage.js` em que só a `fetchGLB` muda: ela lê o `.txt` e decodifica com `atob`;
- serve o three de `vendor/` pelo mesmo importmap.

O resto (`preview.html`, `out/agents.json`, `out/*.png`, `ref/*.gif`) vai igual.

## O GIF do elenco (`scene.html` + `tools/gif.py`)

`elenco-4.gif` (600×340, 4,8 s em loop, 20 fps, ~1,8 MB) mostra Vigia, Grafos, Helm e Jerônimo passando um pacote âmbar. Cada um vira pro vizinho que vai jogar, pega o pacote com um pulinho, reage com o seu quirk (pager, gráfico, leme, eureka) e vira pro próximo antes de jogar. O Jerônimo devolve o pacote pro Vigia num arco alto, e o loop fecha.

A cena é **determinística**: nada acumula `dt`. Pra cada `t` do loop, `Agent.poseAt({ clipe: [tempo, peso] })` fixa tempo e peso de cada clipe. Os loops (`idle`, `sway`, `blink`) tocam um número inteiro de vezes em 4,8 s, com fase diferente por agente, então o último quadro emenda no primeiro.

Pra gravar de novo:

```bash
python3 design/agents3d/tools/gif.py
```

Abra `http://127.0.0.1:4174/scene.html?record`. A página renderiza os 96 quadros e manda cada um por POST pro `gif.py`. No fim, o script monta `elenco-4.gif` com paleta global de 255 cores e sem dither, pra pixel art ficar limpa. A página mostra o tamanho final. Sem `?record`, a cena só toca em loop. Precisa de Pillow (`pip install pillow`).

## Agente novo

1. Copie o `agents/<nome>.mjs` mais parecido.
2. Troque a cabeça, os adereços (`humanoid({ props })`), as rampas e o `decor`.
3. Escreva dois quirks a partir do papel do agente.
4. Dê `order`, `label`, `role` e `blurb`.
5. Rode `node design/agents3d/build.mjs`. O atlas é conferido, e o preview pega o novo agente pelo `agents.json` sem mexer em HTML.
