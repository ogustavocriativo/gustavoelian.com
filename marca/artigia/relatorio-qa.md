# Relatório de QA · manual artig.ia · 08/12/2026

**Resultado: 0 erros.** 32 páginas 1920 × 1080, PDF com fontes embutidas: só LT Wave (Light, Regular, Medium).

## Corrigido nesta rodada
- 1.01: fluxo de 7 etapas vazava da margem direita; virou grade 4 + 3, com a conferência humana em destaque (2 colunas).
- 1.03 e 1.01: negritos que quebravam linha geravam sobreposição; texto reescrito.
- 1.06: versões passavam da margem inferior; logotipo reduzido para 420 px.
- 1.07: cartão Negativo vazava à direita; grade com `minmax(0,1fr)` e endosso recalculado (0,75 X / 0,5 X).
- 1.09: o erro "Trocar o @" usava fonte serifada do sistema; agora usa o @ digitado em LT Wave.
- Kit (`public/marca/kit`): texto "artig.ia" e orbe trocados pelo vetor final (logotipo via `<symbol>`, ícone SVG). `npm run marca:check`: aprovado, 0 erros.

## Avisos mantidos (justificados)
- p15 (2.02): "Aa" em 3,4 : 1 e 2,1 : 1 são as combinações proibidas para texto, mostradas de propósito.
- p28 (4.05): "Nova aba" em 4,3 : 1 é a reprodução da aba do navegador.
- p30 (4.07): "APROVADO" em 3,3 : 1 é a saída do terminal reproduzida.
- p9 e demais: "fonte pequena" são legendas de 17 a 22 px numa página de 1920 px.

## Observações
- O @ do vetor tem o corte vertical à direita do desenho original (igual ao @ da assinatura). Não é erro de recorte.
- Pantone 1675 C e 1555 C são aproximações por conversão.
