#!/usr/bin/env python3
"""Gera os arquivos da marca artig.ia a partir do vetor final aprovado (assets/original/VETOR-FINAL.svg).
O vetor tem duas camadas: letras (fil0) e acento (fil1: o ponto e o @).
Saídas: artigia-logotipo.svg, artigia-simbolo.svg (I@) e artigia-icone.svg (símbolo sobre a Noite)."""
import re
from pathlib import Path
from svgpathtools import parse_path, Path as SP

AQUI = Path(__file__).parent
src = (AQUI / "assets/original/VETOR-FINAL.svg").read_text()
letras, acento = [], []
for cls, d in re.findall(r'<path class="(fil\d)" d="([^"]+)"', src):
    (letras if cls == "fil0" else acento).append(parse_path(d))

def bbox(ps):
    bs = [p.bbox() for p in ps]
    return min(b[0] for b in bs), max(b[1] for b in bs), min(b[2] for b in bs), max(b[3] for b in bs)
def d_of(ps): return " ".join(p.d() for p in ps)

x0, x1, y0, y1 = bbox(letras + acento)
W, H = x1 - x0, y1 - y0
(AQUI / "assets/artigia-logotipo.svg").write_text(
f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.0f} {y0:.0f} {W:.0f} {H:.0f}" width="{W/10:.0f}" height="{H/10:.0f}" role="img" aria-label="artig.ia">
<path fill="currentColor" fill-rule="nonzero" d="{d_of(letras)}"/>
<path class="acento" style="fill:var(--acento,currentColor)" d="{d_of(acento)}"/>
</svg>''')

# símbolo I@: o I (subcaminho de letras com x > 5800) + o @ (acento com x > 6000)
I = [sp for p in letras for sp in p.continuous_subpaths() if sp.bbox()[0] > 5800]
AT = [sp for p in acento for sp in p.continuous_subpaths() if sp.bbox()[0] > 6000]
sx0, sx1, sy0, sy1 = bbox(I + AT)
sw, sh = sx1 - sx0, sy1 - sy0
(AQUI / "assets/artigia-simbolo.svg").write_text(
f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{sx0:.0f} {sy0:.0f} {sw:.0f} {sh:.0f}" width="{sw/10:.0f}" height="{sh/10:.0f}" role="img" aria-label="artig.ia">
<path fill="currentColor" d="{d_of(I)}"/>
<path class="acento" style="fill:var(--acento,currentColor)" fill-rule="evenodd" d="{d_of(AT)}"/>
</svg>''')

# ícone: símbolo com 56% da largura do quadrado, centrado opticamente, sobre a Noite
S = 1024; k = S * .56 / sw; tx = (S - sw * k) / 2 - sx0 * k; ty = (S - sh * k) / 2 - sy0 * k + S * .01
(AQUI / "assets/artigia-icone.svg").write_text(
f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}" role="img" aria-label="artig.ia">
<rect width="{S}" height="{S}" rx="232" fill="rgb(10 10 11)"/>
<g transform="translate({tx:.2f} {ty:.2f}) scale({k:.5f})">
<path fill="rgb(241 241 236)" d="{d_of(I)}"/>
<path fill="rgb(240 160 126)" fill-rule="evenodd" d="{d_of(AT)}"/></g>
</svg>''')
print(f"logotipo {W:.0f}×{H:.0f} (razão {W/H:.2f}) · símbolo {sw:.0f}×{sh:.0f} · origem {x0:.0f},{y0:.0f}")
