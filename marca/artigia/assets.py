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
MENTA, AZUL = "rgb(204 255 204)", "rgb(102 153 255)"

# versão: (sufixo, cor das letras, cor do acento)
# versões sólidas (oficial e secundária, em degradê, vêm prontas de vetor.py)
VERSOES = [("positiva", TINTA, AZUL), ("solida", BRANCO, MENTA), ("preto", PRETO, PRETO), ("branco", BRANCO, BRANCO)]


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
    for f in ("artigia-logotipo-oficial.svg", "artigia-logotipo-secundaria.svg", "artigia-simbolo-oficial.svg", "artigia-simbolo-secundaria.svg", "artigia-icone.svg"):
        shutil.copy(AQUI / "assets" / f, svgd / f)
    (OUT / "aura").mkdir()
    for f in ("aura-oficial.png", "aura-secundaria.png"):
        shutil.copy(AQUI / "assets" / f, OUT / "aura" / f)
    shutil.copy(AQUI / "assets" / "artigia-logotipo.svg", OUT / "codigo" / "artigia-logotipo-tema.svg")
    shutil.copytree(AQUI / "favicon", OUT / "favicon")  # gerados por favicons.mjs + favicons.py
    for f in (AQUI / "assets" / "original").iterdir():
        shutil.copy(f, OUT / "original" / f.name)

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


LEIA_ME = """# Brand assets · artig.ia (v2 · cores oficiais)

| Pasta | Conteúdo |
|---|---|
| `logo/svg/` | Logotipo **artig.I@** e símbolo **I@**. **Oficial**: letras Branco, acento em degradê branco → Menta (de LOGO-OFC). **Secundária**: acento branco → Azul luz (de LOGO-SEC). **Sólida**: Branco + Menta, sobre Ardósia. **Positiva**: Tinta + Azul luz, sobre fundo claro. **Preto** e **branco**: uma tinta. Ícone: I@ oficial sobre a aura. |
| `logo/png/` | Os mesmos em PNG transparente: logotipo em 150 e 600 px de altura; símbolo em 32, 192 e 512 px; ícone em 16, 32, 180, 192, 512 e 1024 px. |
| `favicon/oficial/` · `favicon/secundaria/` | Favicons PNG das artes aprovadas. `favicon-16/32/48.png` e `favicon.ico`: símbolo **I@** sobre o núcleo da aura, cantos arredondados (o logotipo completo fica ilegível abaixo de ~120 px). `apple-touch-icon.png` (180), `artigia-192.png`, `artigia-512.png` e `artigia-1024.png`: logotipo **artig.I@** completo sobre a aura, quadrado cheio (o sistema arredonda). Use a **oficial** no site e no navegador; a secundária só onde a peça já usa a aura secundária. |
| `aura/` | Aura oficial (Ardósia, Névoa, Azul luz) e secundária (Ardósia, Chumbo, Menta) em PNG transparente, extraídas das aplicações aprovadas. Use sobre o Papel (RGB 255 · 252 · 247). |
| `cor/` | Paleta `.ase` (RGB) e `.csv` com RGB, Pantone, token e papel. Sem HEX e sem CMYK. |
| `codigo/` | `artigia.json`, `sub-marca.css` (vaga do kit) e `artigia-logotipo-tema.svg` (letras `currentColor`, acento `var(--acento)`). |
| `original/` | LOGO-OFC.svg, LOGO-SEC.svg, VETOR-FINAL.svg, aplicacoes-aura.pdf e as artes-base dos favicons (favicon-oficial.png, favicon-secundaria.png), intactos. |

Regras no manual `public/marca/MANUAL_artigia_20261208.pdf`.

- Logotipo: 4940 : 1498 (3,3 : 1). X = altura de x. Reserva de 1 X. Mínimo 80 px / 20 mm.
- Na aura, o logotipo branco fica sobre o núcleo escuro; o acento é a luz que a aura não tem (aura azul → Menta; aura com Menta → Azul luz).
- Interface: ação em Ardósia no Dia (5,4 : 1) e Menta no Noite (17,7 : 1). Menta e Azul luz nunca fazem texto sobre fundo claro.
- Fonte: única e exclusivamente LT Wave. Pantone 9520 C, 431 C, 7544 C e Cool Gray 9 C são aproximações: valide no Formula Guide (coated).
"""


if __name__ == "__main__":
    main()
    (OUT / "LEIA-ME.md").write_text(LEIA_ME)
    print("brand-assets ok")
