// Liga um card do DS ao motor do deck: espera window.__deck e posiciona no beat pedido.
// window.__deckBeat = n  → abre no beat n (clique/→ avança, ← volta)
// window.__deckAuto = ms → percorre os beats em loop
(function(){
  var n = 0;
  (function wait(){
    var d = window.__deck;
    if (!d) { if (++n < 300) setTimeout(wait, 50); return; }
    var beats = d.slides[0].beats || 1, b = window.__deckBeat || 0;
    if (b) d.go(0, b);
    if (window.__deckAuto && beats > 1) setInterval(function(){ b = (b + 1) % beats; d.go(0, b); }, window.__deckAuto);
  })();
})();
