# artig.ia · manual de aplicação e uso

Fonte do manual da marca artig.ia (nível 2, endossada por @gustavoelian), construído sobre os vetores oficiais LOGO-OFC e LOGO-SEC (v2, cores oficiais).

| Arquivo | Papel |
|---|---|
| `assets/original/VETOR-FINAL.svg` | vetor aprovado, intacto |
| `vetor.py` | gera `assets/artigia-logotipo.svg`, `artigia-simbolo.svg` e `artigia-icone.svg` do vetor final |
| `artigia.json` | especificação (posicionamento, logotipo, cores RGB + Pantone, contraste, voz) |
| `build.py` + `artigia.css` | geram `manual.html` (33 páginas 1920 × 1080), usando `../brandbook/brandbook.css` |
| `telas/` | capturas do kit (`public/marca/kit/`) em Dia e Noite |
| `assets.py` + `raster.mjs` | geram `brand-assets/` |

Gerar:

```
python3 vetor.py && python3 build.py && python3 assets.py
node raster.mjs brand-assets/logo/svg brand-assets/logo/png
python3 <design-marcas>/scripts/render.py manual.html --largura 1920 --altura 1080 --fontes-extra ../../public/fonts --saida saida/MANUAL_artigia_20261208
```

PDF publicado em `public/marca/MANUAL_artigia_20261208.pdf`. Relatório em `relatorio-qa.md`.
