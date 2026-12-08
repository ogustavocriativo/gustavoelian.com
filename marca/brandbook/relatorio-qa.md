# Relatório de QA · Brand book @gustavoelian v1.0

Data: 8 de dezembro de 2026 · 40 páginas · 1920 × 1080 px · PDF com fontes embutidas

## Checagem automática (render)

**0 erros**, 746 avisos.

**Revisão 2 (regra do dono da marca):** família única LT Wave e cor só em RGB + Pantone. O PDF embute só LT Wave (Light, Regular, Medium, Bold); os glifos ▸ ✕ → ✓ ✗, que a LT Wave não tem, viraram ícones de linha. Paletas e versões mostram só RGB e Pantone.

| Aviso | Qtde | Decisão |
|---|---|---|
| Fonte abaixo de 24 px | ~725 | **Aceito.** O limite de 24 px é de cartaz. Num manual de 1920 px lido em tela ou impresso em A4 deitado, o corpo vai de 17 a 22 px (9 a 12 pt). Única exceção: um rótulo de 13 px dentro do mockup do site (p. 17), que reproduz a interface real em escala. |
| Contraste "Foto" e "mono branco sobre véu de 60%" (p. 9) | 2 | **Falso positivo.** O texto está sobre foto com véu, e o detector mede contra o fundo da página. Conferido no PNG. |
| Contraste 2,8:1 "Aa" (p. 15) | 1 | **Intencional.** É a amostra do Azul luz, mostrada justamente como "só decorativo". |

Corrigido nesta rodada:
- **Colisão de classe** `.ct`: a tabela de contraste herdava o posicionamento do cartão de visita e caía em cima dos tints (1.12).
- **Data do cabeçalho:** subiu de 2,7:1 para 4,5:1 nas páginas claras e para 5,6:1 nas escuras.
- **Texto dos tints:** a cor (preto ou branco) passou a ser escolhida pelo contraste calculado.
- **Arquitetura (3.08):** o título do nível 2 não quebra mais em três linhas, e o "3" subiu de 1,9:1 para 4,9:1.
- **Exclusões da checagem:** os usos incorretos (1.07) e os mockups (1.19, 3.04, 3.05) cortam e sobrepõem de propósito e ficaram marcados como `data-livre`.

## Portões

| Portão | Status | Evidência |
|---|---|---|
| A · Especificação | ✅ | As 12 cores têm RGB, Pantone e token (HEX e CMYK fora por decisão da marca) (1.10, 1.11, `marca.json`). Reduções em px e mm (1.04). Reserva de 0,5 X (1.03). |
| B · Normatização | ✅ | 9 usos incorretos com o erro visível e o porquê (1.07). Coassinatura de 1, 2, 3 e mais de 3 marcas (1.09). Sobre fundos: claro, cor, Noite e foto com véu (1.06). |
| C · Aplicação | ✅ | Cada mockup tem ficha de formato, suporte, impressão, acabamento e uso (3.01–3.07). |
| D · Acabamento | ✅ | Sem lorem nem marcador. Numeração do índice igual à das páginas. Nada encosta na margem de 112 px. Fontes embutidas: só LT Wave. |

## Pendências declaradas

1. **Pantone é aproximação** calculada a partir do RGB. Valide no Formula Guide (coated) antes de imprimir; a gráfica separa a partir do Pantone.
2. **Aplicações não cobertas nesta versão:** papelaria completa (papel timbrado, envelope), caderno, sinalização, banners, fundo de palco e vídeo (vinheta, lower third). Entram na v1.1 quando houver demanda real.
3. **Formulário de fotos não gerado:** o manual usa 17 fotos reais do acervo, já recortadas. Ele só será necessário se um fornecedor precisar produzir fotos novas.
4. **Decisões a confirmar com o dono da marca:** mínimo de 96 px / 25 mm; reserva de 0,5 X; cores do artig.ia (substituídas pelas oficiais LOGO-OFC/LOGO-SEC em 08/12/2026); artig.ia como nível 2 (endossado).
