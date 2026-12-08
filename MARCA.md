# Marca @gustavoelian em interface

Manual completo (com espécimes vivos nos temas Dia e Noite): `public/marca/index.html`, publicado em `/marca/`.
Fonte única dos valores: `public/marca/tokens.css`, publicado em `https://gustavoelian.com/marca/tokens.css`.

## Regras que não mudam

1. **Tokens, não valores.** Importe `tokens.css` antes do CSS do projeto e use os nomes semânticos (`--bg`, `--card`, `--ink`, `--ink-2`, `--ink-3`, `--accent-ink`, `--r-lg`, `--s-5`, `--ease`...). Nada de hexadecimal solto em componente.
2. **60 · 30 · 10.** Dia: branco, cinza/grafite e azul `#2F5FD0` só na ação. Noite (`<html class="dark">`): preto, grafite e lima `#C5DD63`. **O site abre em Noite (vitrine); Studio, propostas e PDFs abrem em Dia (escritório).**
3. **`#6699FF` (`--accent`) nunca em texto** (2,8:1). Texto azul é `--accent-ink` (5,7:1).
4. **Tipografia:** só LT Wave, escala Perfect Fourth com base de 17 px; títulos em peso 300 com `letter-spacing:-.035em`; `text-wrap:balance` em títulos, parágrafos e botões. Alisiya Display só em palavras sem acento.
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

Fonte, escala, grade, raios, neutros, componentes e movimento são herdados. Sem @ no nome nem no ícone. O ícone do app é o orbe de brilhos sobre `#0A0A0B`. O endosso "por @gustavoelian" é obrigatório na entrada/login, no rodapé/Sobre, no título (`Nome · por Gustavo Elian`), em e-mails, PDFs e capas de link.

## Kit e verificação

- **Kit:** `public/marca/kit/` (publicado em `/marca/kit/`). Copie a pasta para o app novo e edite só `sub-marca.css`. `app.css` não tem cor solta.
- **Verificação:** `npm run marca:check -- <pasta ou arquivos do app>`. Reprova (código de saída 1): contraste abaixo de 4,5:1 em qualquer tema, matiz a menos de 30° do azul ou do lima, vaga sem versão Noite, `#6699FF` em texto, HTML sem `tokens.css`, título fora do padrão e falta de endosso. Avisa: hexadecimal solto, `lang` ausente e `outline` removido.
