#!/usr/bin/env python3
"""Gera os arquivos da marca artig.ia a partir dos vetores oficiais aprovados (assets/original/).

LOGO-OFC.svg  letras brancas + acento (ponto e @) em degradê radial branco → Menta (rgb 204 255 204)
LOGO-SEC.svg  letras brancas + acento em degradê radial branco → Azul luz (rgb 102 153 255)
Os degradês são copiados dos originais, no mesmo sistema de coordenadas (sem redesenho).

Saídas em assets/:
  artigia-logotipo-oficial.svg · artigia-logotipo-secundaria.svg   (degradê, para fundos escuros e auras)
  artigia-logotipo.svg                                             (tema: letras currentColor, acento var(--acento))
  artigia-simbolo-oficial.svg · artigia-simbolo.svg                (I@)
  artigia-icone.svg                                                (I@ oficial sobre a aura em vetor)
"""
import re
from pathlib import Path
from svgpathtools import parse_path

AQUI = Path(__file__).parent
ORIG = AQUI / "assets/original"
MENTA, AZUL_LUZ, ARDOSIA, NEVOA, BRANCO = "rgb(204 255 204)", "rgb(102 153 255)", "rgb(94 108 115)", "rgb(108 129 158)", "rgb(255 255 255)"


def ler(nome):
    """Devolve (letras, ponto, arroba, defs) do arquivo CorelDRAW."""
    src = (ORIG / nome).read_text()
    estilos = dict(re.findall(r"\.(fil\d)\s*\{([^}]*)\}", src))
    letras, acento = [], []
    for cls, d in re.findall(r'<path class="(fil\d)" d="([^"]+)"', src):
        (acento if "url(" in estilos[cls] else letras).append((cls, parse_path(d)))
    defs = re.search(r"<defs>(.*?)</defs>", src, re.S).group(1)
    grads = re.findall(r"<radialGradient\b[^>]*?/>|<radialGradient\b.*?</radialGradient>", defs, re.S)
    return letras, acento, estilos, grads, src


def bbox(ps):
    bs = [p.bbox() for p in ps]
    return min(b[0] for b in bs), max(b[1] for b in bs), min(b[2] for b in bs), max(b[3] for b in bs)


def d_of(ps):
    return " ".join(p.d() for p in ps)


def defs_renomeados(grads, estilos, pref):
    """Copia os degradês com ids únicos (ai-of-* / ai-se-*), para conviver inline na mesma página."""
    txt = "\n".join(grads)
    for i in ("id0", "id1"):
        txt = txt.replace(f'id="{i}"', f'id="{pref}-{i}"').replace(f'href="#{i}"', f'href="#{pref}-{i}"')
    txt = txt.replace("xlink:href", "href").replace("stop-color:white", "stop-color:rgb(255 255 255)")
    txt = txt.replace("#CCFFCC", "rgb(204 255 204)").replace("#6699FF", "rgb(102 153 255)")  # só RGB
    fill = {c: re.search(r"url\(#(id\d)\)", e).group(1) for c, e in estilos.items() if "url(" in e}
    return txt, {c: f"url(#{pref}-{g})" for c, g in fill.items()}


L_OF, A_OF, E_OF, G_OF, _ = ler("LOGO-OFC.svg")
L_SE, A_SE, E_SE, G_SE, _ = ler("LOGO-SEC.svg")
letras = [p for _, p in L_OF]
x0, x1, y0, y1 = bbox(letras + [p for _, p in A_OF])
W, H = x1 - x0, y1 - y0
VB = f"{x0:.0f} {y0:.0f} {W:.0f} {H:.0f}"


def cab(vb, w, h, rotulo="artig.ia"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w:.0f}" height="{h:.0f}" role="img" aria-label="{rotulo}">'


def logo_degrade(acento, estilos, grads, pref, nome):
    defs, fills = defs_renomeados(grads, estilos, pref)
    corpo = "\n".join(f'<path fill="{fills[c]}" d="{p.d()}"/>' for c, p in acento)
    (AQUI / "assets" / nome).write_text(
        f'{cab(VB, W / 10, H / 10)}\n<defs>{defs}</defs>\n<path fill="{BRANCO}" d="{d_of(letras)}"/>\n{corpo}\n</svg>\n')


logo_degrade(A_OF, E_OF, G_OF, "ai-of", "artigia-logotipo-oficial.svg")
logo_degrade(A_SE, E_SE, G_SE, "ai-se", "artigia-logotipo-secundaria.svg")

# versão de tema (UI, documentos): acento sólido controlado por CSS
(AQUI / "assets/artigia-logotipo.svg").write_text(
    f'{cab(VB, W / 10, H / 10)}\n<path fill="currentColor" d="{d_of(letras)}"/>\n'
    f'<path class="acento" style="fill:var(--acento,currentColor)" d="{d_of([p for _, p in A_OF])}"/>\n</svg>\n')

# símbolo I@: o I (subcaminho das letras com x > 5800) + o @ (acento com x > 6000)
I = [sp for p in letras for sp in p.continuous_subpaths() if sp.bbox()[0] > 5800]
AT_OF = [(c, p) for c, p in A_OF if p.bbox()[0] > 6000]
sx0, sx1, sy0, sy1 = bbox(I + [p for _, p in AT_OF])
sw, sh = sx1 - sx0, sy1 - sy0
SVB = f"{sx0:.0f} {sy0:.0f} {sw:.0f} {sh:.0f}"
defs_of, fills_of = defs_renomeados(G_OF, E_OF, "ai-of")
(AQUI / "assets/artigia-simbolo.svg").write_text(
    f'{cab(SVB, sw / 10, sh / 10)}\n<path fill="currentColor" d="{d_of(I)}"/>\n'
    f'<path class="acento" style="fill:var(--acento,currentColor)" d="{d_of([p for _, p in AT_OF])}"/>\n</svg>\n')
(AQUI / "assets/artigia-simbolo-oficial.svg").write_text(
    f'{cab(SVB, sw / 10, sh / 10)}\n<defs>{defs_of}</defs>\n<path fill="{BRANCO}" d="{d_of(I)}"/>\n'
    + "".join(f'<path fill="{fills_of[c]}" d="{p.d()}"/>' for c, p in AT_OF) + "\n</svg>\n")

defs_se, fills_se = defs_renomeados(G_SE, E_SE, "ai-se")
AT_SE = [(c, p) for c, p in A_SE if p.bbox()[0] > 6000]
(AQUI / "assets/artigia-simbolo-secundaria.svg").write_text(
    f'{cab(SVB, sw / 10, sh / 10)}\n<defs>{defs_se}</defs>\n<path fill="{BRANCO}" d="{d_of(I)}"/>\n'
    + "".join(f'<path fill="{fills_se[c]}" d="{p.d()}"/>' for c, p in AT_SE) + "\n</svg>\n")

# ícone: aura oficial em vetor (núcleo Ardósia, Azul luz no alto à direita, Névoa embaixo) + I@ oficial
S = 1024; k = S * .54 / sw; tx = (S - sw * k) / 2 - sx0 * k; ty = (S - sh * k) / 2 - sy0 * k + S * .01
aura = f'''<radialGradient id="ic-az" cx="78%" cy="20%" r="62%"><stop offset="0" stop-color="{AZUL_LUZ}"/><stop offset="1" stop-color="{AZUL_LUZ}" stop-opacity="0"/></radialGradient>
<radialGradient id="ic-nv" cx="50%" cy="92%" r="60%"><stop offset="0" stop-color="{NEVOA}"/><stop offset="1" stop-color="{NEVOA}" stop-opacity="0"/></radialGradient>
<clipPath id="ic-q"><rect width="{S}" height="{S}" rx="232"/></clipPath>'''
(AQUI / "assets/artigia-icone.svg").write_text(
f'''{cab(f"0 0 {S} {S}", S, S)}
<defs>{aura}
{defs_of}</defs>
<g clip-path="url(#ic-q)"><rect width="{S}" height="{S}" fill="{ARDOSIA}"/><rect width="{S}" height="{S}" fill="url(#ic-az)"/><rect width="{S}" height="{S}" fill="url(#ic-nv)"/></g>
<g transform="translate({tx:.2f} {ty:.2f}) scale({k:.5f})">
<path fill="{BRANCO}" d="{d_of(I)}"/>
{"".join(f'<path fill="{fills_of[c]}" d="{p.d()}"/>' for c, p in AT_OF)}</g>
</svg>
''')
print(f"logotipo {W:.0f}×{H:.0f} (razão {W/H:.2f}) · símbolo {sw:.0f}×{sh:.0f} · origem {x0:.0f},{y0:.0f}")
