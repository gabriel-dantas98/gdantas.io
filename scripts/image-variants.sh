#!/bin/bash
# Gera as variantes WebP (480 e 960 px de largura, sem ampliar) das fotos e capas.
# O JPG continua sendo a fonte e a imagem social. Rode depois de adicionar foto:
#   yarn images:webp      (precisa do cwebp: brew install webp)
set -euo pipefail
cd "$(dirname "$0")/.."

one() {
	local jpg="$1" width="$2" out="${1%.jpg}-$2.webp" actual
	[ -f "$out" ] && [ "$out" -nt "$jpg" ] && return
	actual=$(file "$jpg" | grep -oE '[0-9]+ ?x ?[0-9]+' | tail -1 | tr -d ' ' | cut -dx -f1)
	[ "$actual" -lt "$width" ] && width="$actual"
	cwebp -quiet -q 78 -m 6 -resize "$width" 0 "$jpg" -o "$out"
}
export -f one
for jpg in public/photos/events/*.jpg public/talks/thumbs/*.jpg; do
	printf '%s\n%s\n' "$jpg" 480 "$jpg" 960
done | xargs -P 4 -n 2 bash -c 'one "$0" "$1"'
