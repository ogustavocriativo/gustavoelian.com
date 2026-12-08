"""Gera marca/artigia/brand-assets a partir do vetor final e de artigia.json.

Uso: python3 assets.py   (depois: node raster.mjs brand-assets/logo/svg brand-assets/logo/png)
Cores só em RGB + Pantone (sem HEX, sem CMYK), como no manual.
"""
import csv, json, re, shutil, struct
from pathlib import Path

AQUI = Path(__file__).parent
OUT = AQUI / "brand-assets"
MAE = AQUI.parent / "brandbook" / "brand-assets"
A = json.loads((AQUI / "artigia.json").read_text())

TINTA, OSSO, PRETO, BRANCO = "rgb(14 14 16)", "rgb(241 241 236)", "rgb(0 0 0)", "rgb(255 255 255)"
TERRA, TERRA_C = "rgb(168 70 31)", "rgb(240 160 126)"

# versão: (sufixo, cor das letras, cor do acento)
VERSOES = [("positivo", TINTA, TERRA), ("negativo", OSSO, TERRA_C), ("preto", PRETO, PRETO), ("branco", BRANCO, BRANCO)]


def fixa(svg, letras, acento):
    """Troca currentColor / var(--acento) por cores fixas: arquivo pronto para qualquer programa."""
    svg = svg.replace('style="fill:var(--acento,currentColor)"', f'fill="{acento}"')
    return svg.replace('fill="currentColor"', f'fill="{letras}"')


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    svgd = OUT / "logo" / "svg"
    for d in (svgd, OUT / "logo" / "png", OUT / "cor", OUT / "codigo", OUT / "original"):
        d.mkdir(parents=True)

    for nome in ("artigia-logotipo", "artigia-simbolo"):
        base = (AQUI / "assets" / f"{nome}.svg").read_text()
        for suf, l, a in VERSOES:
            (svgd / f"{nome}-{suf}.svg").write_text(fixa(base, l, a))
    shutil.copy(AQUI / "assets" / "artigia-icone.svg", svgd / "artigia-icone.svg")
    shutil.copy(AQUI / "assets" / "artigia-logotipo.svg", OUT / "codigo" / "artigia-logotipo-tema.svg")
    shutil.copy(AQUI / "assets" / "original" / "VETOR-FINAL.svg", OUT / "original" / "VETOR-FINAL.svg")

    # paleta: cores próprias + neutros herdados da marca-mãe
    mae = {r["nome"]: r for r in csv.DictReader(open(MAE / "cor" / "gustavoelian-paleta.csv"), delimiter=";")}
    linhas = [{"nome": c["nome"], "rgb": " ".join(map(str, c["rgb"])), "pantone": c["pantone"],
               "token": c["token"], "papel": c["papel"]} for c in A["cores"]["proprias"]]
    linhas += [dict(mae[n], papel="herdada da marca-mãe · " + mae[n]["papel"]) for n in A["cores"]["herdadas"]]
    with open(OUT / "cor" / "artigia-paleta.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["nome", "rgb", "pantone", "token", "papel"], delimiter=";")
        w.writeheader(); w.writerows(linhas)
    ase(OUT / "cor" / "artigia-paleta.ase", [(l["nome"], [int(x) for x in l["rgb"].split()]) for l in linhas])

    shutil.copy(AQUI / "artigia.json", OUT / "codigo" / "artigia.json")
    shutil.copy(AQUI.parent.parent / "public" / "marca" / "kit" / "sub-marca.css", OUT / "codigo" / "sub-marca.css")


def ase(caminho, cores):
    """Adobe Swatch Exchange (RGB, cor global)."""
    blocos = b""
    for nome, (r, g, b) in cores:
        n = (nome + "\0").encode("utf-16-be")
        corpo = struct.pack(">H", len(n) // 2) + n + b"RGB " + struct.pack(">fff", r / 255, g / 255, b / 255) + struct.pack(">H", 0)
        blocos += struct.pack(">HI", 0x0001, len(corpo)) + corpo
    caminho.write_bytes(b"ASEF" + struct.pack(">HHI", 1, 0, len(cores)) + blocos)


if __name__ == "__main__":
    main()
    print("brand-assets ok")
