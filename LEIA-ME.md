# gustavoelian.com: portfólio, app de orçamentos e propostas interativas

Site publicado no Netlify. Nada vai ao ar sem o comando explícito de deploy.

## O que tem aqui

| Endereço | O que é |
|---|---|
| `/` | Portfólio. Projetos vêm de `public/data/projects.json` e são filtrados em Web, Sites, Eventos e Ativação. |
| `/app` | App de orçamentos para o celular. Pode ser adicionado à tela de início do iPhone e é protegido por senha. |
| `/<nome-codigo>` | Proposta do cliente, ex.: `gustavoelian.com/ana-beatriz-rocha-jw4`. |
| `/api/...` | Funções do servidor: orçamentos, arquivos, PDFs, pagamentos e interações. |

## Fluxo

1. No app você cria o orçamento com cliente, serviços, preços, prazos, pacotes, bônus, arquivos e trabalhos relacionados.
2. Ao salvar, o sistema gera o link `nome-do-cliente-código`. Você ativa o link e envia pelo WhatsApp, ou baixa o PDF.
3. O cliente abre o link e pode:
   - escolher o pacote ou os serviços avulsos;
   - escolher entre à vista e cartão (o valor recalcula na hora);
   - ver os trabalhos parecidos;
   - baixar o PDF;
   - comentar;
   - aprovar e assinar (nome, CPF/CNPJ, e-mail, aceite dos termos e assinatura com o dedo);
   - pagar a entrada por Pix;
   - enviar o comprovante.
4. Tudo aparece na aba **Atividade** do app: visualizações, escolhas, comentários, aprovação, comprovante e pagamento.
5. Depois da aprovação, o contrato em PDF fica disponível com o registro do aceite: data e hora, IP, navegador e hash SHA-256 do texto.

## PDF do orçamento
Formato vertical 9:16 (810 × 1440 pt), com 7 seções: capa, apresentação, serviços (pagina sozinho), trabalhos que comprovam a entrega (até 4, com link), condições (pacotes e avulsos), bônus e próximos passos (QR Code da proposta interativa + contato).
O arquivo não tem transparências nem fontes Type 3: pode ser salvo de novo em qualquer leitor sem gerar sobras.

## Variáveis de ambiente (configurar no Netlify na hora da integração)

| Nome | Para quê | Obrigatória |
|---|---|---|
| `ADMIN_PASSWORD` | Senha do app `/app` | Sim |
| `SESSION_SECRET` | Texto aleatório longo que assina o login | Sim |
| `STRIPE_SECRET_KEY` | Liga cartão de crédito, Apple Pay e Google Pay | Não |
| `STRIPE_WEBHOOK_SECRET` | Confirma automaticamente o pagamento com cartão (webhook em `/api/stripe-webhook`) | Junto com a anterior |

A chave Pix, os dados do emissor, a entrada à vista (%) e o modelo de contrato ficam em **Ajustes**, dentro do app.

## Pendências para a integração
- Revisar o modelo de contrato com um advogado.
- Decidir o provedor de cartão. O Stripe já está pronto no código; Mercado Pago ou Asaas exigem adaptação.
- Ligar o domínio gustavoelian.com.
- Definir a estética final da proposta e do PDF. Até aqui, a prioridade foi a funcionalidade.

## Rodar localmente
```
npm install
npm i -g netlify-cli
netlify dev
```
Crie um arquivo `.env` com `ADMIN_PASSWORD` e `SESSION_SECRET`.


## Novidades (nov/2026)

**Capa do link no WhatsApp (prévias e propostas).** Todo link de prévia (`/v/...`) e de proposta sai com uma capa 1200×630: "<Cliente>, sua prévia está pronta para aprovação" / "sua proposta está pronta", com a logo do cliente num quadro branco.
- Prévia: ao publicar o .zip, o Studio procura um `logo.png`/`logo.svg` (ou `apple-touch-icon`) e envia sozinho. Para uma capa totalmente sua, ponha `capa.png` (ou `og.jpg`) na raiz do .zip; ela vale no lugar da automática.
- Prévia ou proposta já existente: botão "Capa do link" (mostra como aparece e deixa trocar a logo / enviar capa pronta / voltar ao automático).
- Se não houver logo, a capa sai só com o nome do cliente. O WhatsApp guarda a imagem em cache: link já enviado antes pode continuar com a imagem antiga.

- **Condição de pagamento após o aceite**: no contrato, "Alterar forma, valor ou parcelas" gera um aditivo (data, canal, motivo, De/Para e código SHA-256 encadeado). O contrato original nunca é alterado; o PDF do contrato ganha a seção "Aditivos".
- **Recebimentos**: lançar, editar e excluir (com registro), anexar comprovante recebido por WhatsApp (guardado também no Drive, subpasta Comprovantes).
- **Assinatura**: quando o Apps Script está ligado, o cliente confirma o e-mail com um código de 6 dígitos antes de assinar (entra no registro de auditoria).
- **Prévias** (`#/previas` no Studio): sobe um .zip do projeto, gera o link `/v/<código>/` e o cliente vê e aprova ou pede ajustes por uma barra no rodapé. Sem deploy. Limites: 4,4 MB por arquivo, 80 MB por pacote. Cada envio vira uma nova versão.
- **Apps Script**: reimplante uma nova versão (Implantar > Gerenciar implantações > Editar > Nova versão) para ativar as ações `amendment` e `file`.

## Campanha de tráfego (dez/2026)

- **Páginas de serviço para anúncios:** `/site`, `/sistema`, `/marca`, `/reposicionar`. São geradas por `node tools/paginas-servico.mjs`; textos, cases e o preço "a partir de" ficam nesse arquivo (preço vazio = bloco escondido).
- **Rastreamento:** `public/rastreio.js`, carregado em todas as páginas públicas. Preencha os IDs no topo do arquivo (pixel do Meta, GA4, Google Ads e o rótulo da conversão). Eventos: PageView, ViewContent (cases e páginas de serviço), Lead (seletor "O que você está buscando?") e Contact (qualquer botão de WhatsApp). Quem chega por anúncio leva um código de origem no fim da mensagem do WhatsApp, ex.: `(ref: g-site)`.
- **Link filtrado:** `gustavoelian.com/?busca=site` (ou `sistema`, `marca`, `reposicionar`) abre os projetos já filtrados, sem o pop-up.
- **Privacidade:** `/privacidade`, com botão para recusar a medição. O aviso de cookies só aparece quando algum ID estiver preenchido.
