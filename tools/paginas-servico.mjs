// Gera as páginas de serviço usadas nos anúncios: /site, /sistema, /marca e /reposicionar.
// Edite os textos e o preço "a partir de" aqui e rode:  node tools/paginas-servico.mjs
// (preco vazio = o bloco de investimento não aparece na página)
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const ROOT = new URL("../public/", import.meta.url);
const projects = JSON.parse(readFileSync(new URL("data/projects.json", ROOT), "utf8")).projects;
const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
const WA = "5538984120719";

const PAGINAS = [
  {
    slug: "advogados",
    need: "sistema",
    eyebrow: "Sistema jurídico com IA",
    titulo: "Todas as IAs do escritório dentro do seu sistema.",
    lead: "Pesquisa de jurisprudência, minutas no papel timbrado, intimações do PJe toda manhã e um assistente que conhece a sua carteira. Com a sua marca, sem precisar de outra IA por fora.",
    descricao: "Sistema jurídico com IA para escritórios de advocacia: pesquisa de jurisprudência, minutas no timbrado, intimações do Comunica PJe e assistente integrado. Agende uma demonstração.",
    inclui: ["Pesquisa de leis, súmulas e OJs na fonte oficial, ligada ao processo", "Minutas de peças com a IA, no papel timbrado, em Word e PDF", "Consulta diária das intimações no Comunica PJe pelas OABs do escritório", "Prazos e audiências em agenda, com o fuso de cada tribunal", "Assistente que responde sobre a carteira: o que vence, o que mudou, o próximo passo", "Acesso da equipe por login, no computador e no celular", "Importação das suas planilhas atuais de prazos e audiências"],
    galeria: [
      ["painel", "Painel do dia: intimações novas, prazos e audiências, com atalhos para a IA."],
      ["intimacoes", "Caixa de intimações do Comunica PJe, consultada toda manhã."],
      ["pesquisa", "Pesquisa jurídica com resposta fundamentada e pronta para a peça."],
      ["peca", "Minuta no papel timbrado, com edição e conversa sobre a peça."],
    ],
    cases: [],
    faq: [
      ["Preciso pagar outra IA?", "Não. A IA roda dentro do sistema, na conta do próprio escritório na API do Claude. Você paga só o que usar, direto para a Anthropic, sem assinatura de outras ferramentas."],
      ["Os dados dos clientes ficam seguros?", "O acesso é por login, com permissões por pessoa. Pelas regras comerciais da Anthropic, o conteúdo enviado pela API não é usado para treinar os modelos."],
      ["Funciona para qual área e tribunal?", "A consulta de intimações usa o Comunica PJe pelas OABs do escritório. Os modelos de peça e a base jurídica são ajustados à área de atuação na implantação."],
      ["Como funciona a demonstração?", "Uma conversa online de 30 minutos: eu mostro o sistema funcionando com dados fictícios e entendo a rotina do seu escritório. Depois você recebe a proposta."],
    ],
    msg: "Olá, Gustavo! Vim pelo anúncio e quero agendar uma demonstração do sistema jurídico com IA.",
    cta: "Agendar demonstração",
    risk: "Demonstração online, sem custo e sem compromisso.",
    preco: "",
  },
  {
    slug: "pacote",
    need: "criar-marca",
    eyebrow: "Pacote marca + site",
    titulo: "Comece 2027 com marca e site prontos.",
    lead: "Identidade visual completa e site profissional num projeto só, com a mesma linguagem do logo ao botão de WhatsApp. De R$ 2.700 por R$ 2.200 para quem fechar até 05/01.",
    descricao: "Pacote identidade visual + site: logo, manual de marca e site ligado ao WhatsApp por R$ 2.200 (de R$ 2.700). Condição até 05/01/2027. Proposta em até 24h.",
    inclui: ["Logo com versões para cada uso, cores e tipografia", "Manual de marca para usar certo em tudo", "Site feito primeiro para o celular, com a nova marca", "Domínio, hospedagem e configuração para aparecer no Google", "Botão de WhatsApp, formulário e medição de visitas", "Kit de lançamento: cartão digital, capa e post para as redes"],
    cases: [
      ["fazenda-encantada-loja", "Marca, rótulos e loja online com pedido pelo WhatsApp, tudo na mesma linguagem."],
      ["driftkids", "Marca criada junto com o app: do totem ao triciclo, do QR ao Pix."],
      ["universo-demian", "Rebranding do instituto e um ecossistema de sites com o mesmo caminho até a consulta."],
    ],
    msg: "Olá, Gustavo! Vim pelo anúncio e quero o pacote marca + site.",
    preco: "R$ 2.200",
    oferta: { de: "R$ 2.700", prazo: "05/01/2027" },
  },
  {
    slug: "site",
    need: "site",
    eyebrow: "Sites e landing pages",
    titulo: "Um site que apresenta, convence e leva o cliente até você.",
    lead: "Site rápido, feito primeiro para o celular e ligado ao seu WhatsApp. Você conta o que precisa e recebe a proposta com escopo, prazo e valor em até 24h.",
    descricao: "Criação de sites e landing pages para empresas: rápidos, feitos para o celular e ligados ao WhatsApp. Proposta em até 24h.",
    inclui: ["Estrutura e textos pensados para levar ao contato", "Layout feito primeiro para o celular", "Domínio, hospedagem e configuração para aparecer no Google", "Botão de WhatsApp, formulário e medição de visitas", "Entrega com orientação para usar tudo"],
    cases: [
      ["universo-demian", "Site do instituto e dos médicos, todos com o mesmo caminho até a consulta."],
      ["fazenda-encantada-loja", "Loja online com pedido pelo WhatsApp e painel de pedidos e estoque."],
      ["driftkids", "App web: o cliente lê o QR, paga no Pix e acompanha tudo pelo celular."],
    ],
    msg: "Olá, Gustavo! Vim pelo seu site e preciso de um site.",
    preco: "R$ 1.200",
  },
  {
    slug: "sistema",
    need: "sistema",
    eyebrow: "Sistemas e produtos digitais",
    titulo: "Tire sua rotina da planilha.",
    lead: "Sistema web feito para o seu processo: cadastro, painel, agenda, documentos e pagamentos. Funciona no navegador e no celular, sem instalar nada.",
    descricao: "Desenvolvimento de sistemas web sob medida: painéis, cadastros, agenda e pagamentos, no navegador e no celular. Proposta em até 24h.",
    inclui: ["Desenho do fluxo junto com você, antes de programar", "Painel com acesso protegido por senha", "Funciona no computador e no celular", "Integração com WhatsApp, Pix e planilhas quando fizer sentido", "Acompanhamento online de cada etapa do projeto"],
    cases: [
      ["fernandes-adv", "Clientes, processos, audiências, prazos e documentos num só painel."],
      ["driftkids", "Frota, pontos, preços e caixa acompanhados num painel ao vivo."],
      ["focados", "App de desafios com ranking ao vivo e painel de TV para o escritório."],
    ],
    msg: "Olá, Gustavo! Vim pelo seu site e preciso de um sistema.",
    preco: "R$ 3.000",
  },
  {
    slug: "marca",
    need: "criar-marca",
    eyebrow: "Identidade visual",
    titulo: "Sua marca profissional desde o primeiro dia.",
    lead: "Naming, logo, cores, tipografia e manual de uso, com as aplicações reais do seu negócio: do cartão à fachada, da embalagem ao post.",
    descricao: "Criação de identidade visual: naming, logo, manual de marca e aplicações reais. Mais de 10 anos criando marcas. Proposta em até 24h.",
    inclui: ["Pesquisa do seu público, mercado e concorrência", "Logo com versões para cada uso", "Cores, tipografia e elementos visuais", "Manual de marca para usar certo em tudo", "Aplicações reais: cartão, fachada, embalagem e redes"],
    cases: [
      ["fazenda-encantada-loja", "Marca, rótulos com uma lenda por sabor e ilustrações do território."],
      ["agrofort", "Sistema de marca aplicado a rótulos, embalagens, catálogo, frota e outdoor."],
      ["driftkids", "Marca criada junto com o app, pronta para totem, triciclo e redes."],
    ],
    msg: "Olá, Gustavo! Vim pelo seu site e preciso criar minha marca.",
    preco: "R$ 1.500",
  },
  {
    slug: "reposicionar",
    need: "reposicionar",
    eyebrow: "Rebranding",
    titulo: "Seu negócio cresceu. Sua marca precisa mostrar isso.",
    lead: "Rebranding com estratégia: nova marca, novas peças e um plano de transição para não perder quem já te conhece.",
    descricao: "Rebranding e reposicionamento de marca para empresas que cresceram: estratégia, nova identidade e plano de transição. Proposta em até 24h.",
    inclui: ["Diagnóstico do que a marca atual comunica", "Novo posicionamento e linha criativa", "Nova identidade com manual de marca", "Plano de transição para clientes e equipe", "Peças de lançamento: fachada, redes e campanhas"],
    cases: [
      ["ibi-shopping", "O Shopping Ibituruna virou IBI Shopping, com linha criativa e calendário de campanhas."],
      ["guaicui-turismo", "Nova linha criativa, quatro eixos de negócio, fachada e campanhas de temporada."],
      ["universo-demian", "Rebranding do instituto e um ecossistema digital com a mesma linguagem."],
    ],
    msg: "Olá, Gustavo! Vim pelo seu site e quero reposicionar minha marca.",
    preco: "R$ 1.500",
  },
];

const FAQ = [
  ["Quanto tempo leva?", "O prazo depende do escopo e vem escrito na proposta, com as datas de cada etapa. Você acompanha tudo por um painel online."],
  ["Como funciona o pagamento?", "Pix ou cartão, direto pela página da proposta. A forma e as parcelas ficam combinadas no contrato antes de começar."],
  ["O que eu preciso enviar?", "O que você já tiver: logo, textos, fotos e referências de que gosta. Se não tiver nada, a gente começa pela conversa de diagnóstico."],
  ["Atende fora de Montes Claros?", "Sim. Sites, sistemas e marcas são feitos 100% online, para todo o Brasil. Em Montes Claros e região também dá para conversar pessoalmente."],
];
const MARCAS = ["Afya", "IBI Shopping", "Grupo Fort", "Instituto Demian", "Guaicuí Turismo", "Fazenda Encantada"];
const ETAPAS = [
  ["Conversa", "Você conta o que precisa pelo WhatsApp. Eu faço as perguntas certas."],
  ["Proposta em 24h", "Escopo, prazo e investimento numa página só, para aprovar online."],
  ["Criação", "Design e desenvolvimento com rodadas de ajuste combinadas."],
  ["Entrega", "Arquivos, manual ou site no ar, com orientação para usar tudo."],
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const wa = (msg) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
const thumb = (p) => (existsSync(new URL(`img/thumbs/${p.id}.webp`, ROOT)) ? `/img/thumbs/${p.id}.webp` : `/${p.cover}`);
const icWa = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z"/></svg>';
const icSeta = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const icOk = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
const v = Date.now();

function page(c) {
  const url = `https://gustavoelian.com/${c.slug}`;
  const cases = c.galeria ? c.galeria.map(([img, linha]) => `      <figure class="lp-shot"><img src="/img/advogados/${img}.webp" alt="${esc(linha)}" loading="lazy" decoding="async"><figcaption>${esc(linha)}</figcaption></figure>`).join("\n") : c.cases.map(([id, linha]) => {
    const p = byId[id];
    if (!p) throw new Error(`case não encontrado: ${id}`);
    const href = p.case ? `/projetos/${p.id}` : p.url;
    const ext = !p.case;
    return `      <a class="lp-case" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ""}>
        <span class="lp-case-img"><img src="${thumb(p)}" alt="${esc(p.title)}" loading="lazy" decoding="async"></span>
        <span class="lp-case-txt"><small>${esc(p.kind || "")}</small><b>${esc(p.title)}</b><span>${esc(linha)}</span><em>${ext ? "Ver no ar" : "Ver o case"} ${icSeta}</em></span>
      </a>`;
  }).join("\n");
  const preco = c.preco ? `
<section class="sec lp-preco" aria-labelledby="preco-h">
  <div class="wrap">
    <div class="lp-preco-card">
      <span class="eyebrow">Investimento</span>
${c.oferta ? `      <h2 id="preco-h">Marca + site por <b>${esc(c.preco)}</b></h2>
      <p class="lp-de">Separados, sairiam por <s>${esc(c.oferta.de)}</s>. Condição para contratos fechados até ${esc(c.oferta.prazo)}.</p>
      <p>Pix ou cartão, direto pela página da proposta. Projetos com escopo maior recebem orçamento próprio.</p>` : `      <h2 id="preco-h">Projetos a partir de <b>${esc(c.preco)}</b></h2>
      <p>O valor final depende do escopo e vem detalhado na proposta. Pix ou cartão, direto pela página da proposta.</p>`}
      <a class="btn dark" href="${wa(c.msg)}" target="_blank" rel="noopener" data-wa="${c.slug}-preco">${icWa} Receber proposta em 24h</a>
    </div>
  </div>
</section>` : "";
  const ld = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: c.eyebrow,
    description: c.descricao,
    areaServed: "BR",
    provider: { "@type": "Person", name: "Gustavo Elian", url: "https://gustavoelian.com", telephone: "+55 38 98412-0719", address: { "@type": "PostalAddress", addressLocality: "Montes Claros", addressRegion: "MG", addressCountry: "BR" } },
    url,
  };
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0A0A0B">
<!-- gerado por tools/paginas-servico.mjs: edite lá, não aqui -->
<title>${esc(c.eyebrow)} · Gustavo Elian</title>
<meta name="description" content="${esc(c.descricao)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(c.titulo)}">
<meta property="og:description" content="${esc(c.descricao)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://gustavoelian.com${c.galeria ? `/img/advogados/${c.galeria[0][0]}.webp` : thumb(byId[c.cases[0][0]])}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/LTWave-Light.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/LTWave-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css?v=1795986343">
<link rel="stylesheet" href="/theme.css">
<link rel="stylesheet" href="/site-dark.css">
<link rel="stylesheet" href="/servico.css?v=${v}">
<script>try{var q=location.search,t=localStorage.getItem("ge_tema");if(/[?&]tema=claro/.test(q)){t="claro";localStorage.setItem("ge_tema",t)}else if(/[?&]tema=escuro/.test(q)){t="escuro";localStorage.setItem("ge_tema",t)}if(t!=="claro")document.documentElement.classList.add("dark")}catch(e){document.documentElement.classList.add("dark")}</script>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body class="lp" data-need="${c.need}">
<header class="top" id="top">
  <div class="wrap">
    <a class="logo" href="/" aria-label="Gustavo Elian, início"></a>
    <div class="top-act">
    <button class="theme-sw" type="button" aria-label="Versão escura" aria-pressed="true"><span class="tr"><span class="kn"><svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></span></span></button>
    <a class="btn dark cta" href="${wa(c.msg)}" target="_blank" rel="noopener" data-wa="${c.slug}-topo">${icWa}Vamos conversar</a>
    </div>
  </div>
</header>

<main id="main">
<section class="lp-hero" aria-labelledby="h1">
  <div class="wrap">
    <span class="eyebrow">${esc(c.eyebrow)}</span>${c.oferta ? `
    <p class="lp-selo">${icOk} ${esc(c.preco)} até ${esc(c.oferta.prazo.slice(0, 5))} · economia de R$ 500</p>` : ""}
    <h1 id="h1">${esc(c.titulo)}</h1>
    <p class="lead">${esc(c.lead)}</p>
    <div class="ctas">
      <a class="btn dark" href="${wa(c.msg)}" target="_blank" rel="noopener" data-wa="${c.slug}-hero">${icWa} ${esc(c.cta || "Receber proposta em 24h")}</a>
      <a class="btn" href="#cases">${c.galeria ? "Ver o sistema" : "Ver projetos parecidos"}</a>
    </div>
    <p class="lp-risk">${icOk} ${esc(c.risk || "Sem compromisso: se a proposta não fizer sentido para você, tudo bem.")}</p>
  </div>
</section>

<div class="lp-marcas" aria-label="Marcas que já atendi">
  <div class="wrap"><small>Já trabalhei com</small><ul>${MARCAS.map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>
</div>

<section class="sec" id="cases" aria-labelledby="cases-h">
  <div class="wrap">
    <div class="sec-head"><span class="eyebrow">${c.galeria ? "O sistema" : "Projetos"}</span><h2 id="cases-h">${c.galeria ? "Veja como fica a rotina do escritório" : "Trabalhos parecidos com o que você precisa"}</h2></div>
    <div class="${c.galeria ? "lp-shots" : "lp-cases"}">
${cases}
    </div>
    ${c.galeria ? `<p class="lp-nota">Telas com escritório e dados fictícios. A estrutura é a de um sistema em uso por um escritório de advocacia.</p>` : `<p class="lp-mais"><a href="/?busca=${c.need}">Ver todos os projetos ${icSeta}</a></p>`}
  </div>
</section>

<section class="sec lp-quotes" id="depoimentos" aria-labelledby="dep-h" hidden>
  <div class="wrap">
    <div class="sec-head"><span class="eyebrow">Clientes</span><h2 id="dep-h">Nas palavras de quem contratou</h2></div>
    <div class="lp-quote-list" id="quotes"></div>
  </div>
</section>

<section class="sec" aria-labelledby="inc-h">
  <div class="wrap lp-split">
    <div class="sec-head"><span class="eyebrow">O que está incluso</span><h2 id="inc-h">Pronto para usar, não só bonito.</h2></div>
    <ul class="lp-inclui">${c.inclui.map((i) => `<li>${icOk}<span>${esc(i)}</span></li>`).join("")}</ul>
  </div>
</section>

<section class="sec" aria-labelledby="como-h">
  <div class="wrap">
    <div class="sec-head"><span class="eyebrow">Como funciona</span><h2 id="como-h">Da conversa à entrega</h2></div>
    <ol class="lp-etapas">${ETAPAS.map(([t, d], i) => `<li><b>${String(i + 1).padStart(2, "0")}</b><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join("")}</ol>
  </div>
</section>
${preco}
<section class="sec" aria-labelledby="faq-h">
  <div class="wrap lp-split">
    <div class="sec-head"><span class="eyebrow">Dúvidas</span><h2 id="faq-h">Perguntas frequentes</h2></div>
    <div class="lp-faq">${(c.faq || FAQ).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
  </div>
</section>

<section class="sec" id="contato" aria-labelledby="cta-h">
  <div class="wrap">
    <div class="cta-card">
      <div class="glow" aria-hidden="true"></div>
      <div>
        <span class="eyebrow">Contato</span>
        <h2 id="cta-h" style="margin-top:14px">${c.galeria ? "Veja o sistema funcionando." : "Me conte o que você precisa."}</h2>
        <p class="lead">${c.galeria ? "Em 30 minutos online, com dados fictícios. Depois você recebe a proposta para o seu escritório." : "Em até 24h você recebe a proposta com escopo, prazo e investimento. Sem compromisso."}</p>
        <a class="btn dark" href="${wa(c.msg)}" target="_blank" rel="noopener" data-wa="${c.slug}-final">${icWa} ${c.galeria ? "Agendar demonstração" : "Falar no WhatsApp"}</a>
      </div>
      <div class="channels">
        <a class="ch" href="mailto:contato@gustavoelian.com"><small>E-mail</small><span>contato@gustavoelian.com</span></a>
        <a class="ch" href="${wa(c.msg)}" target="_blank" rel="noopener" data-wa="${c.slug}-canal"><small>WhatsApp</small><span>(38) 98412-0719</span></a>
      </div>
    </div>
  </div>
</section>
</main>

<footer class="foot"><div class="wrap"><span>© 2026 Gustavo Elian · gustavoelian.com · <a href="/privacidade">Privacidade</a></span><i class="olab" role="img" aria-label="ol@b criativo"></i></div></footer>

<nav class="dock" id="dock" aria-label="Atalhos">
  <a href="#cases"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>${c.galeria ? "O sistema" : "Projetos"}</a>
  <a class="wa" href="${wa(c.msg)}" target="_blank" rel="noopener" data-wa="${c.slug}-dock">${icWa}${c.galeria ? "Agendar demonstração" : "Receber proposta"}</a>
</nav>

<script src="/servico.js?v=${v}" defer></script>
<script src="/theme.js" defer></script>
<script src="/rastreio.js" defer></script>
<script src="/hold.js" defer></script>
<script src="/revisao.js" defer></script>
</body>
</html>
`;
}

for (const c of PAGINAS) {
  writeFileSync(new URL(`${c.slug}.html`, ROOT), page(c));
  console.log(`public/${c.slug}.html`);
}

// mapa do site para o Google: home, páginas de serviço, cases com página própria
const hoje = new Date().toISOString().slice(0, 10);
const urls = ["", ...PAGINAS.map((c) => c.slug), "academico", ...projects.filter((p) => p.case && !p.draft).map((p) => `projetos/${p.id}`)];
writeFileSync(new URL("sitemap.xml", ROOT), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>https://gustavoelian.com/${u}</loc><lastmod>${hoje}</lastmod></url>`).join("\n")}
</urlset>
`);
console.log(`public/sitemap.xml (${urls.length} endereços)`);
