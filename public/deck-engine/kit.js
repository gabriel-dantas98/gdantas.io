/* Operator Deck Kit — monta slides novos com o motor do deck SRE Day (deck/engine.js).
 * Tudo é desenhado pelos helpers originais do deck (window.__kit), então o traço é o mesmo:
 * caixa isométrica (it), cilindro (Aa), pílula (GA), conector com pacotes (Ro),
 * janela de código (Oi), fundo papel com grid isométrico (ai), sprites do elenco (De).
 *
 * Uso (antes de carregar engine.js):
 *   OperatorDeck.mount([ OperatorDeck.iso({...}), OperatorDeck.code({...}) ]);
 */
(function () {
  var PAL = { cream: '#f4ebe0', paper: '#fbf6ee', amber: '#f5c96b', amberD: '#dea627', blue: '#a9c4ea', lilac: '#cdbcf0', mint: '#bfe3c4', pink: '#f3b6d9', peach: '#f6c9a6', slate: '#c9c4bb', green: '#7fb886', red: '#e2553d', teal: '#9fd8cf', violet: '#a78bfa', k8s: '#326ce5' };
  var INK = '#1d1b19';
  function col(c, d) { return !c ? d : PAL[c] || c; }

  // Caixa tracejada de Pod (a mesma do slide "Suspende e retoma").
  function podBox(K, ctx, t, P, node, y) {
    if (y <= 0) return;
    var M = node.x - 0.5, O = node.y - 0.5, L = node.x + node.w + 0.5, Y = node.y + node.d + 0.5, H = node.h || 3.1;
    var g = [[M, O], [L, O], [L, Y], [M, Y]].map(function (p) { return [P(p[0], p[1], 0), P(p[0], p[1], H)]; });
    var line = col(node.color, PAL.k8s);
    ctx.save(); ctx.globalAlpha *= y;
    ctx.fillStyle = 'rgba(50,108,229,.07)'; ctx.beginPath();
    [g[1][1], g[2][1], g[3][1], g[3][0], g[2][0], g[1][0]].forEach(function (q, i) { i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = 2.5; ctx.setLineDash([10, 8]); ctx.beginPath();
    for (var z = 0; z < 4; z++) { var k = (z + 1) % 4; ctx.moveTo(g[z][1][0], g[z][1][1]); ctx.lineTo(g[k][1][0], g[k][1][1]); if (z !== 0) { ctx.moveTo(g[z][0][0], g[z][0][1]); ctx.lineTo(g[z][1][0], g[z][1][1]); } }
    ctx.moveTo(g[1][0][0], g[1][0][1]); ctx.lineTo(g[2][0][0], g[2][0][1]); ctx.lineTo(g[3][0][0], g[3][0][1]); ctx.stroke(); ctx.setLineDash([]);
    var G = g[0][1][0], I = g[0][1][1], label = node.label || 'Pod', wl = t.width(label, 'monoB', 17) + 60;
    ctx.fillStyle = '#fbf6ee'; ctx.strokeStyle = line; ctx.lineWidth = 2.5; K.jo(ctx, G - 10, I - 46, wl, 38, 19); ctx.fill(); ctx.stroke(); ctx.restore();
    if (node.icon !== false) K.Ae(ctx, node.icon || 'lg_k8s', G + 4, I - 27, 26, { alpha: y });
    t(label, G + 38, I - 20, { f: 'monoB', s: 17, c: INK, p: y, st: 'none' });
  }

  // Desenha uma cena isométrica descrita por dados. Devolve o mapa id → ponto de tela do topo.
  function drawScene(K, ctx, t, st, P, sc) {
    var at = {}, beat = st.beat;
    var nodes = (sc.nodes || []).slice();
    nodes.forEach(function (n) { n.w = n.w || 2; n.d = n.d || n.w; n.h = n.h == null ? 1 : n.h; at[n.id] = [n.x + (n.kind === 'cyl' ? 0 : n.w / 2), n.y + (n.kind === 'cyl' ? 0 : n.d / 2)]; });
    function shown(b) { return (b || 0) <= beat; }
    function prog(b, a, z) { return st.k(b || 0, a, z); }
    if (sc.platform) {
      var pf = sc.platform;
      K.it(ctx, P, pf.x, pf.y, pf.w, pf.d, pf.h || 0.35, col(pf.color, '#d9d1c3'), { k: st.k(0, 0.2, 1), z: -0.4, lw: 3 });
      if (pf.label) { var pl = P(pf.x, pf.y, 0); K.GA(ctx, t, pl[0], pl[1] - 30, pf.label, { s: 16, bg: col(pf.labelBg, col(pf.color, '#d9d1c3')), p: st.k(0, 1.1, 1.8) }); }
    }
    nodes.filter(function (n) { return n.kind === 'pod'; }).forEach(function (n) { podBox(K, ctx, t, P, n, prog(n.beat, 0.9, 1.6)); });
    (sc.links || []).forEach(function (l) {
      if (!shown(l.beat)) return;
      var a = at[l.from], b = at[l.to]; if (!a || !b) return;
      var pts = [P(a[0], a[1], 0.3)].concat((l.via || []).map(function (v) { return P(v[0], v[1], 0.3); }), [P(b[0], b[1], 0.3)]);
      K.Ro(ctx, pts, prog(l.beat, 0.3, 1.2), { noHead: !l.arrow, lw: l.lw || 4, dash: l.dash ? [8, 8] : undefined, packets: l.packets || 0, pc: l.packetColor ? col(l.packetColor) : undefined, c: l.color ? col(l.color) : undefined });
    });
    var solids = nodes.filter(function (n) { return n.kind !== 'pod'; }).sort(function (a, b) { return (at[a.id][0] + at[a.id][1]) - (at[b.id][0] + at[b.id][1]); });
    var tops = {};
    solids.forEach(function (n) {
      var k = prog(n.beat, n.delay || 0, (n.delay || 0) + 1);
      tops[n.id] = n.kind === 'cyl'
        ? K.Aa(ctx, P, n.x, n.y, n.r || 0.9, n.h, col(n.color, PAL.slate), { k: k })
        : K.it(ctx, P, n.x, n.y, n.w, n.d, n.h, col(n.color, PAL.paper), { k: k });
    });
    nodes.forEach(function (n) {
      if (!n.label || n.kind === 'pod' || !tops[n.id] || !shown(n.beat)) return;
      var p = tops[n.id], s = n.labelSize || 20;
      K.GA(ctx, t, p[0] + (n.labelDx || 0), p[1] - (n.labelDy || 38), n.label, { s: s, bg: col(n.labelBg, PAL.paper), p: prog(n.beat, 0, 1) });
    });
    (sc.pills || []).forEach(function (q) {
      if (!shown(q.beat)) return;
      var p = q.node ? tops[q.node] : P(q.at[0], q.at[1], q.at[2] || 0); if (!p) return;
      K.GA(ctx, t, p[0] + (q.dx || 0), p[1] + (q.dy || 0), q.text, { s: q.size || 18, bg: col(q.bg, PAL.paper), dot: q.dot ? INK : undefined, a: q.align, p: prog(q.beat, 0.4, 1.2) });
    });
    (sc.sprites || []).forEach(function (q) {
      if (!shown(q.beat)) return;
      var p = q.node ? tops[q.node] : P(q.at[0], q.at[1], q.at[2] || 0); if (!p) return;
      K.De(ctx, q.name, p[0] + (q.dx || 0), p[1] + (q.dy || 0), q.size || 150, st.now, { flip: q.flip });
    });
    return tops;
  }

  function footer(t, left, right) {
    if (left) t(left, 90, 1030, { f: 'mono', s: 16, c: '#8a8276', st: 'none' });
    if (right) t(right, 1840, 1030, { f: 'mono', s: 16, c: '#8a8276', st: 'none', a: 'right' });
  }

  // Trilha de estados no topo (a do "Suspende e retoma"): o beat atual acende em lilás.
  function trail(K, ctx, t, st, items, x, y) {
    var cur = Math.min(st.beat, items.length - 1);
    items.forEach(function (label, i) {
      var on = i === cur, past = i < cur, w = t.width(label, 'monoB', 15) + 24, p = st.k(0, 0.3 + i * 0.1, 1 + i * 0.1);
      ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = on ? PAL.lilac : past ? '#dcd6ea' : PAL.paper; ctx.strokeStyle = INK; ctx.lineWidth = on ? 3 : 2;
      ctx.beginPath(); ctx.roundRect(x, y, w, 34, 17); ctx.fill(); ctx.stroke(); ctx.restore();
      t(label, x + w / 2, y + 23, { f: 'monoB', s: 15, c: INK, a: 'center', p: p, st: 'none' });
      x += w + (i < items.length - 1 ? 26 : 0);
      if (i < items.length - 1) t('→', x - 19, y + 23, { f: 'mono', s: 18, c: '#7a7590', p: p, st: 'none' });
    });
  }

  // Slide de diagrama: título Anton à esquerda, cena isométrica, legenda por beat embaixo.
  function iso(cfg) {
    return function (K) {
      var steps = cfg.steps || [''];
      return {
        title: cfg.name || cfg.title, bg: cfg.bg || '#efe6d8', trans: cfg.trans || 'flaps', beats: steps.length, noLogo: true, notes: cfg.notes,
        draw: function (t, ctx, st) {
          K.ai(ctx, cfg.bg || '#efe6d8');
          if (cfg.kicker) K.Ut(t, 90, 120, cfg.kicker, INK, st.k(0, 0, 1));
          t(cfg.title, 86, 226, { f: 'anton', s: cfg.titleSize || 86, c: INK, p: st.k(0, 0.1, 1.2), lh: cfg.titleLh || 1 });
          if (cfg.trail) trail(K, ctx, t, st, cfg.trail, cfg.trailX || 760, 78);
          var o = cfg.origin || [1300, 600];
          drawScene(K, ctx, t, st, K.Dr(o[0], o[1], cfg.scale || 46), cfg);
          var s = steps[Math.min(st.beat, steps.length - 1)];
          if (s && typeof s === 'object') {
            t(s.h, 90, 560, { f: 'sansB', s: 44, c: INK, p: st.k(st.beat, 0.3, 1.2) });
            t(K.xt(t, s.body, 520, 'news', 31), 90, 620, { f: 'news', s: 31, c: '#4a4560', p: st.k(st.beat, 0.5, 1.4), st: 'blur', lh: 1.3 });
          } else if (s) t(s, 90, 955, { f: 'sansB', s: 34, c: INK, p: st.k(st.beat, 0.3, 1.2) });
          footer(t, cfg.footerLeft, cfg.footerRight);
        }
      };
    };
  }

  // Slide de código: título + frase à esquerda, diagrama pequeno embaixo, terminal à direita
  // que se digita sozinho; cada step destaca linhas e põe uma pílula na margem (o template dos CRDs).
  function code(cfg) {
    return function (K) {
      var steps = cfg.steps || [], X = 980, W = 860, py = cfg.py || 150;
      return {
        title: cfg.name, bg: cfg.bg, trans: cfg.trans || 'fold', beats: 1 + steps.length, noLogo: true, notes: cfg.notes,
        draw: function (t, ctx, st) {
          K.ai(ctx, cfg.bg || '#f4ebe0');
          var n = st.k(0, 0, 1.2);
          K.Ut(t, 90, 96, cfg.kicker || '', INK, n);
          t(cfg.name, 86, 250, { f: 'anton', s: cfg.nameSize || 120, c: INK, p: n });
          if (cfg.line) t(K.xt(t, cfg.line, 820, 'news', 40), 90, 318, { f: 'news', s: 40, c: '#3d3833', p: st.k(0, 0.4, 1.6), st: 'blur', lh: 1.2 });
          if (cfg.nodes) drawScene(K, ctx, t, st, K.Dr(cfg.cx || 470, cfg.cy || 700, cfg.s || 56), cfg);
          var hl = {}, cur = null, U = st.beat - 1;
          if (U >= 0) { cur = steps[U]; var p = st.k(st.beat, 0, 0.7); cur.lines.forEach(function (l) { hl[l] = [col(cur.color, PAL.amberD), p]; }); }
          var typed = st.k(0, 0.6, 2.6, K.RA.lin) * cfg.yaml.split('\n').length;
          K.Oi(ctx, t, X, py, W, cfg.yaml, { file: cfg.file, hl: hl, dim: U >= 0, typed: typed, s: cfg.ys || 23, lh: cfg.lh || 37 });
          if (cur) {
            var R = cfg.lh || 33, y = py + 80 + cur.lines[0] * R - 9;
            K.GA(ctx, t, X + W - 24, y, cur.cap, { a: 'right', bg: col(cur.color, PAL.amber), s: 18, f: 'sansB', p: st.k(st.beat, 0.2, 0.9) });
            if (cur.say) { var w = K.xt(t, cur.say, 820, 'sansM', 30); t(w, 90, 955 - 40 * (w.split('\n').length - 1), { f: 'sansM', s: 30, c: INK, p: st.k(st.beat, 0.3, 1.2) }); }
          }
          footer(t, cfg.footerLeft, cfg.footerRight);
        }
      };
    };
  }

  window.OperatorDeck = {
    palette: PAL, ink: INK, iso: iso, code: code, drawScene: drawScene,
    // Registra os slides (funções que recebem o kit) antes do engine.js subir.
    mount: function (slides, opts) {
      opts = opts || {};
      window.__deckBase = opts.base || window.__deckBase || '../../deck/';
      window.__deckCustom = function (K) { return slides.map(function (f) { return f(K); }); };
      if (opts.beat) window.__deckBeat = opts.beat;
    }
  };
})();
