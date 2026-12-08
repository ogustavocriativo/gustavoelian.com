# Marca @gustavoelian em interface

Manual completo (com espécimes vivos nos temas Dia e Noite): `public/marca/index.html`, publicado em `/marca/`.
Fonte única dos valores: `public/marca/tokens.css`, publicado em `https://gustavoelian.com/marca/tokens.css`.

## Regras que não mudam

1. **Tokens, não valores.** Importe `tokens.css` antes do CSS do projeto e use os nomes semânticos (`--bg`, `--card`, `--ink`, `--ink-2`, `--ink-3`, `--accent-ink`, `--r-lg`, `--s-5`, `--ease`...). Nada de cor solta em componente.
2. **60 · 30 · 10.** Dia: branco, cinza/grafite e Azul ação (RGB 47 · 95 · 208 · Pantone 2726 C) só na ação. Noite (`<html class="dark">`): preto, grafite e Lima (RGB 197 · 221 · 99 · Pantone 374 C). **O site abre em Noite (vitrine); Studio, propostas e PDFs abrem em Dia (escritório).**
3. **Azul luz (`--accent`, RGB 102 · 153 · 255) nunca em texto** (2,8:1). Texto azul é `--accent-ink` (5,7:1).
4. **Tipografia:** única e exclusivamente LT Wave (300, 400, 500, 700), inclusive em números, código e documentos; sem fonte auxiliar, monoespaçada ou manuscrita. Onde ela não carrega, use PDF com a fonte embutida ou imagem com texto alternativo. Escala Perfect Fourth com base de 17 px; títulos em peso 300 com `letter-spacing:-.035em`; `text-wrap:balance` em títulos, parágrafos e botões.
5. **Grade de 8 pt**, conteúdo até 1280 px, margem de 16 px no celular, alvos de toque de 44 px.
6. **Componentes do site** (`public/site.css`): pílula preta é o primário (1 por área), azul para a escolha mais ampla e confirmações, cinza para o secundário, contorno para cancelar.
7. **Movimento:** curva `--ease`, 200/350/800 ms, só `transform` e `opacity`, e parada total com `prefers-reduced-motion`.
8. **Logotipo:** máscara do `img/logo_gustavo.png` pintada com `currentColor` (tinta, branco ou osso). Menos de 96 px de largura: use o símbolo @. O @ é exclusivo da marca-mãe.
9. **Voz:** primeira pessoa, "você", frases curtas, botão diz a ação, "·" como separador, sem travessão.

## Apps próprios (manual §11)

| Nível | O que é | Exemplos | Cor |
|---|---|---|---|
| 0 | Marca-mãe | site, propostas, contratos | oficial |
| 1 | Ferramenta da marca | Studio, Prévias, Pagar | oficial; título `Nome · Gustavo Elian` |
| 2 | App com marca própria (endossada) | artig.ia | própria, só pelas variáveis `--sub-*` |
| 3 | Marca-irmã independente | ol@b criativo | fora deste manual |

Um app de nível 2 troca **apenas** `--sub-accent`, `--sub-accent-ink`, `--sub-on-accent` e `--sub-glow`, em `:root` e em `html.dark`. A cor precisa:
- ter 4,5:1 ou mais sobre `--bg` e `--card` nos dois temas;
- ficar a 30° ou mais de matiz do azul oficial (222°) e do lima (72°).

Fonte, escala, grade, raios, neutros, componentes e movimento são herdados. Sem @ no nome nem no ícone. O ícone do app é o orbe de brilhos sobre a Noite (RGB 10 · 10 · 11). Exceção aprovada: a artig.ia, cujo logotipo vetorial (artig.I@) e ícone (I@) usam o próprio @ da assinatura, sem redesenho, e cujas cores oficiais (Menta, Azul luz, Ardósia, Névoa, Chumbo; vetores LOGO-OFC/LOGO-SEC) têm matiz livre no `marca:check`; regras em `marca/artigia/` e no manual `public/marca/MANUAL_artigia_20261208.pdf`. O endosso "por @gustavoelian" é obrigatório na entrada/login, no rodapé/Sobre, no título (`Nome · por Gustavo Elian`), em e-mails, PDFs e capas de link.

## Kit e verificação

- **Kit:** `public/marca/kit/` (publicado em `/marca/kit/`). Copie a pasta para o app novo e edite só `sub-marca.css`. `app.css` não tem cor solta.
- **Verificação:** `npm run marca:check -- <pasta ou arquivos do app>`. Reprova (código de saída 1): contraste abaixo de 4,5:1 em qualquer tema, matiz a menos de 30° do azul ou do lima, vaga sem versão Noite, Azul luz em texto, HTML sem `tokens.css`, título fora do padrão e falta de endosso. Avisa: hexadecimal solto, `lang` ausente e `outline` removido.

## Cor: só RGB e Pantone

Toda cor da marca é especificada em **RGB** (telas e código: `rgb(r g b)` nos tokens) e **Pantone** (impressão, Formula Guide coated). HEX e CMYK não fazem parte da especificação; a gráfica separa a partir do Pantone.
