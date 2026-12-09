"""Gravador de GIF da cena (scene.html).

Serve a pasta design/agents3d e recebe os quadros que a cena manda por POST.
No fim, monta o GIF com uma paleta global e sem dither (pixel art fica limpa).

    python3 design/agents3d/tools/gif.py            # http://127.0.0.1:4174/scene.html?record
    python3 design/agents3d/tools/gif.py 4175 out.gif

Precisa de Pillow (pip install pillow).
"""
import io
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 4174
OUT = ROOT / (sys.argv[2] if len(sys.argv) > 2 else 'elenco-4.gif')
frames: dict[int, Image.Image] = {}


def build_gif(fps: int) -> str:
    seq = [frames[i] for i in sorted(frames)]
    # Paleta global: quantiza uma tira com um quadro a cada 4 e aplica a mesma paleta em todos.
    sample = seq[::4]
    w, h = seq[0].size
    strip = Image.new('RGB', (w, h * len(sample)))
    for k, f in enumerate(sample):
        strip.paste(f, (0, h * k))
    pal = strip.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in seq]
    out[0].save(OUT, save_all=True, append_images=out[1:], duration=round(1000 / fps), loop=0, optimize=False, disposal=1)
    frames.clear()
    return f'{OUT.name}: {len(out)} quadros, {OUT.stat().st_size / 1e6:.2f} MB'


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def do_POST(self):
        url = urlparse(self.path)
        q = parse_qs(url.query)
        body = self.rfile.read(int(self.headers.get('Content-Length', 0)))
        if url.path == '/frame':
            frames[int(q['i'][0])] = Image.open(io.BytesIO(body)).convert('RGB')
            msg = 'ok'
        elif url.path == '/done':
            msg = build_gif(int(q.get('fps', ['20'])[0]))
            print(msg, flush=True)
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.end_headers()
        self.wfile.write(msg.encode())

    def log_message(self, *a):
        pass


if __name__ == '__main__':
    print(f'http://127.0.0.1:{PORT}/scene.html?record', flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
