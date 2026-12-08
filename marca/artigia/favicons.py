"""Reduz a matriz do símbolo (256 px) para 48, 32 e 16 px e monta favicon.ico (16/32/48). Rodar depois de favicons.mjs."""
from pathlib import Path
from PIL import Image

for d in sorted((Path(__file__).parent / "favicon").iterdir()):
    m = Image.open(d / "matriz-simbolo.png").convert("RGBA")
    for n in (48, 32, 16):
        m.resize((n, n), Image.LANCZOS).save(d / f"favicon-{n}.png", optimize=True)
    m.save(d / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
    (d / "matriz-simbolo.png").unlink()
    print(d.name, sorted(f.name for f in d.iterdir()))
