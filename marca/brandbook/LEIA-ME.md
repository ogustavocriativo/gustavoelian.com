# Brand book @gustavoelian · fonte

Gera `public/marca/MANUAL_gustavoelian_<data>.pdf` (40 páginas, 1920 × 1080).

| Arquivo | Papel |
|---|---|
| `marca.json` | Fonte única da verdade: cores (HEX, RGB, CMYK, Pantone, token), tipografia, grade, temas, voz, arquitetura. |
| `build.py` | Lê `marca.json` e escreve `brandbook.html` (gerado, fora do git). |
| `brandbook.css` | Grade do manual: margem 112, texto 112–848, demonstração 1024–1808. |
| `assets/` | Assinatura e símbolo vetorizados (`vetorizar.py`, a partir de `public/img/logo_gustavo.png`). |
| `telas/` | Capturas do site e do kit usadas nas páginas de aplicação. |
| `brand-assets/` | Pacote de entrega: logos SVG/PNG, paleta .ase/.csv, tokens. |
| `relatorio-qa.md` | Resultado dos portões de qualidade. |

## Gerar de novo

```bash
cd marca/brandbook
python3 build.py
# render.py é o motor da skill design-marcas; pw_wrap.py aponta o Playwright para o Chromium instalado
python3 pw_wrap.py <caminho>/design-marcas/scripts/render.py brandbook.html \
  --largura 1920 --altura 1080 --fontes-extra ../../public/fonts \
  --saida /tmp/bb/MANUAL_gustavoelian_AAAAMMDD
cp /tmp/bb/MANUAL_gustavoelian_AAAAMMDD.pdf ../../public/marca/
```
