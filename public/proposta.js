// Página da proposta do cliente: gustavoelian.com/<nome-codigo>
const app = document.getElementById("app");
const slug = location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
const toastEl = document.getElementById("toast");
const brl = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* Contrato na página: o fecho com local e data fica à direita, como no PDF. */
const DATE_LINE = /^[A-Za-zÀ-ÿ' .-]{2,60}, (\d{2}\/\d{2}\/\d{4}|\d{1,2}º? de [a-zç]+ de \d{4})\.?$/;
function fillContract(el, text) {
  const t = String(text || "").replace(/\s+$/, ""), i = t.lastIndexOf("\n"), last = t.slice(i + 1).trim();
  if (DATE_LINE.test(last)) el.replaceChildren(t.slice(0, i + 1), h("span", { class: "contract-date" }, last));
  else el.textContent = t;
  return el;
}

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
  return el;
}
function toast(m) { toastEl.textContent = m; toastEl.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (toastEl.hidden = true), 3000); }
async function post(action, body) {
  const r = await fetch(`/api/p/${slug}/${action}${location.search}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Não foi possível enviar. Tente de novo.");
  return d;
}
const dateLong = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

let D, catalog, sel;

function price(selection) {
  const b = basePrice(selection), q = D.quote;
  const exIds = Array.isArray(selection.extraIds) ? selection.extraIds : (q.extraItems || []).map((x) => x.id);
  const ex = (q.extraItems || []).filter((x) => exIds.includes(x.id)).map((x) => x.options?.length ? { ...x, title: `${x.title} · ${(selection.extraOpts || {})[x.id] || x.options[0]}` } : x);
  const sum = ex.reduce((s, x) => s + Number(x.price || 0), 0);
  if (!sum) return { ...b, extras: 0 };
  const ratio = b.cash > 0 ? b.card / b.cash : 1;
  return { ...b, label: [b.label, ...ex.map((x) => x.title)].join(" + "), full: b.full + sum, cash: b.cash + sum, card: Math.round((b.card + sum * ratio) * 100) / 100, extras: sum };
}

/** Entrada à vista: % sobre os serviços + extras (domínio, hospedagem) inteiros. */
const entryOf = (p, pct) => Math.round((((p.cash - (p.extras || 0)) * pct) / 100 + (p.extras || 0)) * 100) / 100;

function basePrice(selection) {
  const q = D.quote;
  if (selection.packageId) {
    const p = q.packages.find((x) => x.id === selection.packageId);
    if (p) {
      const full = q.items.filter((i) => p.itemIds.includes(i.id)).reduce((s, i) => s + Number(i.price || 0), 0);
      return { label: p.name, full, cash: p.cash || full, card: p.card || p.cash || full, n: p.installments || 1 };
    }
  }
  const ids = selection.itemIds?.length ? selection.itemIds : q.items.map((i) => i.id);
  const full = q.items.filter((i) => ids.includes(i.id)).reduce((s, i) => s + Number(i.price || 0), 0);
  return { label: "Serviços escolhidos", full, cash: full, card: full, n: q.defaultInstallments || 1 };
}

function waLink(text) {
  return `https://wa.me/${D.issuer.whatsapp}?text=${encodeURIComponent(text)}`;
}

/* ---------- blocos ---------- */
/* Próxima etapa: cartão com botão para abrir cada proposta ligada (ex.: escopo do sistema) */
function relatedBlock() {
  const rel = (D.quote.related || []).filter((r) => r.slug !== slug);
  if (!rel.length || D.quote.scopeOnly) return null;
  return h("section", { class: "blk", id: "proxima-etapa" }, h("span", { class: "eyebrow" }, "Próxima etapa"), h("h2", {}, rel.length > 1 ? "As próximas etapas" : rel[0].label.replace(/^Etapa \d+ · /, "")),
    D.quote.relatedText ? h("p", { class: "lead" }, D.quote.relatedText) : null,
    h("div", { class: "ctas" }, ...rel.map((r, i) => h("a", { class: i ? "btn ghost" : "btn primary", href: `/${r.slug}${location.search}` }, rel.length > 1 ? r.label : "Ver o escopo do sistema"))));
}

/* Menu suspenso para alternar entre propostas ligadas (ex.: etapa 1 e sistema) — uma por vez, com o PDF de cada uma */
function switcher() {
  const rel = D.quote.related || [];
  if (!rel.length) return null;
  const opts = [{ slug, label: D.quote.switchLabel || D.quote.title }, ...rel.filter((r) => r.slug !== slug)];
  const s = h("select", { id: "propSwitch", "aria-label": "Escolher a proposta", onchange: (e) => { location.href = `/${e.target.value}${location.search}`; } },
    ...opts.map((o) => h("option", { value: o.slug, selected: o.slug === slug }, o.label)));
  return h("label", { class: "switch-prop", for: "propSwitch" }, h("span", {}, "Ver proposta"), s);
}
function hero() {
  const q = D.quote, s = D.state;
  const valid = new Date(new Date(q.date + "T12:00:00").getTime() + (q.validDays || 15) * 864e5);
  return h("section", { class: "blk hero" },
    D.preview ? h("p", { class: "notice" }, "Pré-visualização: o link está desativado para o cliente.") : null,
    switcher(),
    h("span", { class: "eyebrow" }, `${q.scopeOnly ? "Escopo" : "Proposta"} · ${dateLong(q.date)}`),
    h("h1", {}, h("small", {}, "Para"), q.client.name),
    q.title ? h("p", { class: "lead", style: "color:var(--fg);font-weight:500" }, q.title) : null,
    q.intro ? h("p", { class: "lead" }, q.intro) : null,
    h("div", { class: "meta" },
      q.scopeOnly ? h("span", { class: "pill" }, "Valor a definir depois da sua avaliação") : s.approvedAt ? h("span", { class: "pill ok" }, "Proposta aprovada") : h("span", { class: "pill" }, `Válida até ${valid.toLocaleDateString("pt-BR")}`),
      h("span", { class: "pill" }, `${q.items.length} ${q.scopeOnly ? "módulos" : q.items.length > 1 ? "serviços" : "serviço"}`)),
    q.scopeOnly
      ? h("div", { class: "ctas" },
        h("a", { class: "btn primary", href: "#servicos" }, "Ver o escopo"),
        h("a", { class: "btn ghost", href: "#duvidas" }, "Mandar o que você precisa"))
      : h("div", { class: "ctas" },
        h("a", { class: "btn primary", href: s.approvedAt ? "#pagamento" : "#escolha" }, s.approvedAt ? "Ir para o pagamento" : "Escolher e aprovar"),
        h("a", { class: "btn ghost", href: `/api/pdf/${slug}/orcamento?download` }, "Baixar PDF")));
}

function services() {
  const q = D.quote;
  return h("section", { class: "blk", id: "servicos" }, h("span", { class: "eyebrow" }, q.scopeOnly ? "Módulos" : "Serviços"), h("h2", {}, q.scopeOnly ? "O que o sistema faz" : "O que está incluso"),
    h("div", { class: "items" }, ...q.items.map((it, i) => h("article", { class: "item" },
      h("div", {}, h("span", { class: "n" }, String(i + 1).padStart(2, "0")), h("h3", {}, it.title)),
      h("div", {}, h("div", { class: "price" }, q.scopeOnly ? (it.addon ? "Opcional" : "Base") : (it.addon ? "+ " : "") + brl(it.price)), it.deadline ? h("div", { class: "dl" }, `Prazo: ${it.deadline}`) : null),
      it.description ? h("p", {}, it.description) : null,
      it.deliverables?.length ? h("ul", {}, ...it.deliverables.map((d) => h("li", {}, d))) : null))));
}

function chooser() {
  const q = D.quote, locked = !!D.state.approvedAt;
  if ((q.extraItems || []).length && !Array.isArray(sel.extraIds)) sel.extraIds = q.extraItems.map((x) => x.id);
  const summary = h("div", { class: "summary", "aria-live": "polite" });
  const methodBtns = {};
  const drawSummary = () => {
    const p = price(sel);
    const pct = D.payments.entryPct;
    summary.replaceChildren(...[
      h("small", {}, `${p.label} · ${sel.method === "cartao" ? "cartão de crédito" : "à vista"}`),
      sel.method === "cartao"
        ? [h("div", { class: "big" }, `${p.n}x de ${brl(p.card / p.n)}`), h("small", {}, `Total ${brl(p.card)} no cartão`)]
        : [h("div", { class: "big" }, brl(p.cash)), pct >= 100 ? h("small", {}, "Pagamento único no Pix, na aprovação") : h("small", {}, `Entrada de ${brl(entryOf(p, pct))}${p.extras ? ` (${pct}% dos serviços + ${brl(p.extras)} de extras)` : ` (${pct}%)`} e ${brl(p.cash - entryOf(p, pct))} na entrega`)],
      p.full > (sel.method === "cartao" ? p.card : p.cash) ? h("small", {}, `Você economiza ${brl(p.full - (sel.method === "cartao" ? p.card : p.cash))} em relação aos valores avulsos`) : null].flat().filter(Boolean));
    Object.entries(methodBtns).forEach(([k, b]) => b.setAttribute("aria-pressed", String(sel.method === k)));
  };
  let saveT;
  const persist = () => { drawSummary(); clearTimeout(saveT); saveT = setTimeout(async () => { try { const r = await post("select", sel); D.contractPreview = r.contractPreview; const c = document.getElementById("contractText"); if (c) fillContract(c, r.contractPreview); } catch (x) { toast(x.message); } }, 500); };

  const opts = h("div", { class: "opts", role: "radiogroup", "aria-label": "Opções" });
  const itemChecks = h("div", { class: "subitems" }, ...q.items.map((it) => h("label", {}, h("input", { type: "checkbox", value: it.id, disabled: locked, checked: !sel.packageId && (sel.itemIds?.length ? sel.itemIds.includes(it.id) : true), onchange: () => {
    sel.itemIds = [...itemChecks.querySelectorAll("input:checked")].map((x) => x.value);
    if (!sel.itemIds.length) { toast("Escolha pelo menos um serviço"); sel.itemIds = [it.id]; itemChecks.querySelector(`input[value="${it.id}"]`).checked = true; }
    persist();
  } }), h("span", { class: "t" }, it.title), h("span", { class: "p" }, `${it.addon ? "+ " : ""}${brl(it.price)}`))));
  const radio = (id, content) => h("label", { class: "opt" }, h("input", { type: "radio", name: "opt", value: id, disabled: locked, checked: (sel.packageId || "avulso") === id, onchange: () => {
    sel.packageId = id === "avulso" ? null : id;
    if (!sel.packageId && !sel.itemIds?.length) sel.itemIds = q.items.map((i) => i.id);
    itemChecks.querySelectorAll("input").forEach((x) => (x.disabled = locked || !!sel.packageId));
    persist();
  } }), ...content);
  for (const p of q.packages) {
    const pr = price({ packageId: p.id, extraIds: [] });
    opts.append(radio(p.id, [h("div", {}, h("strong", {}, p.name), p.highlight ? h("div", { class: "tags" }, h("span", { class: "tag" }, p.tag || "Maior economia"), pr.full > pr.cash ? h("span", { class: "tag off" }, `Desconto de ${brl(pr.full - pr.cash)}`) : null) : null),
      h("div", { class: "v" }, pr.full > pr.cash ? h("s", {}, brl(pr.full)) : null, brl(pr.cash)),
      h("small", {}, `${q.items.filter((i) => p.itemIds.includes(i.id)).map((i) => i.title).join(" + ")} · ou ${pr.n}x de ${brl(pr.card / pr.n)} no cartão`)]));
  }
  opts.append(radio("avulso", [h("div", {}, h("strong", {}, q.packages.length ? "Escolher serviços avulsos" : "Serviços")), h("div", { class: "v" }), itemChecks]));
  itemChecks.querySelectorAll("input").forEach((x) => (x.disabled = locked || !!sel.packageId));

  const seg = h("div", { class: "seg", role: "group", "aria-label": "Forma de pagamento" },
    (methodBtns.avista = h("button", { type: "button", disabled: locked, onclick: () => { sel.method = "avista"; persist(); } }, "À vista")),
    (methodBtns.cartao = h("button", { type: "button", disabled: locked, onclick: () => { sel.method = "cartao"; persist(); } }, "Cartão de crédito")));
  drawSummary();
  return h("section", { class: "blk", id: "escolha" }, h("span", { class: "eyebrow" }, "Sua escolha"), h("h2", {}, locked ? "Condição aprovada" : "Monte a sua proposta"),
    locked ? null : h("p", { class: "lead" }, "Escolha um pacote ou os serviços avulsos e a forma de pagamento. O valor atualiza na hora."),
    opts, extrasBox(), seg, summary);

  function extrasBox() {
    const list = q.extraItems || [];
    if (!list.length) return null;
    sel.extraIds = Array.isArray(sel.extraIds) ? sel.extraIds : list.map((x) => x.id);
    return h("div", { class: "extras" }, h("strong", {}, "Some ao pagamento"),
      h("div", { class: "subitems" }, ...list.map((x) => h("div", { class: "ex-row" }, h("label", {}, h("input", { type: "checkbox", value: x.id, disabled: locked, checked: sel.extraIds.includes(x.id), onchange: (e) => {
        sel.extraIds = e.target.checked ? [...new Set([...sel.extraIds, x.id])] : sel.extraIds.filter((v) => v !== x.id);
        persist();
      } }), h("span", { class: "t" }, x.title, x.note ? h("small", {}, x.note) : null), h("span", { class: "p" }, brl(x.price))), x.options?.length ? optPicker(x) : null))));
  }
  function optPicker(x) {
    sel.extraOpts = sel.extraOpts || {};
    if (!x.options.includes(sel.extraOpts[x.id])) sel.extraOpts[x.id] = x.options[0];
    return h("span", { class: "dom-opts", role: "radiogroup", "aria-label": `Escolha: ${x.title}` }, ...x.options.map((o) => h("label", { class: "dom" },
      h("input", { type: "radio", name: `opt-${x.id}`, value: o, disabled: locked, checked: sel.extraOpts[x.id] === o, onchange: () => { sel.extraOpts = { ...sel.extraOpts, [x.id]: o }; persist(); } }),
      h("span", {}, o))));
  }
}

function bonuses() {
  if (!D.quote.bonuses?.length) return null;
  return h("section", { class: "blk" }, h("span", { class: "eyebrow" }, D.quote.bonusEyebrow || "Bônus"), h("h2", {}, D.quote.bonusTitle || "Incluído ao fechar"),
    h("div", { class: "bonus" }, ...D.quote.bonuses.map((b) => h("div", {}, h("strong", {}, b.title), b.text ? h("p", {}, b.text) : null))),
    D.quote.notes ? h("p", { class: "lead", style: "font-size:1rem" }, D.quote.notes) : null);
}

/* Pagamento seguro com InfinitePay (ligado por proposta no Studio) */
const CONVITE_IP = "https://infinitepay.onelink.me/IGWD/ogustavoelian";
function infinitepay() {
  if (!D.quote.extras?.infinitepay) return null;
  const para = encodeURIComponent(D.quote.client?.company || D.quote.client?.name || "");
  const IMG = "/img/infinitepay/";
  const card = (img, alt, big, t, txt) => h("article", { class: "ip-card" },
    img.endsWith(".webp") ? h("img", { src: IMG + img, alt, width: 500, height: 500, loading: "lazy", decoding: "async" }) : h("span", { class: "ip-ico", "aria-hidden": "true" }, img),
    h("div", {}, h("strong", {}, big), h("p", {}, h("b", {}, t), " ", txt)));
  const step = (n, t, txt) => h("li", {}, h("span", { class: "n" }, n), h("div", {}, h("b", {}, t), h("p", {}, txt)));
  return h("section", { class: "blk ip", id: "pagamento-seguro" },
    h("div", { class: "ip-top" }, h("span", { class: "eyebrow" }, "Pagamento integrado"), h("span", { class: "ip-logo" }, h("img", { src: IMG + "logo.svg", alt: "InfinitePay", width: 939, height: 210 }))),
    h("h2", {}, (D.quote.scopeOnly || D.quote.extras?.ipServico) ? "A proposta cobra e confirma o pagamento sozinha" : "Seu site vende, cobra e confirma o pedido sozinho"),
    h("div", { class: "ip-hero" },
      h("div", {},
        h("p", { class: "lead" }, "O checkout da InfinitePay entra no site: o cliente paga com Pix ou cartão, o dinheiro cai na sua conta e o pedido aparece pago no painel, sem conferir comprovante."),
        h("ol", { class: "ip-steps" },
          step("1", "O cliente escolhe", (D.quote.scopeOnly || D.quote.extras?.ipServico) ? "Escolhe a opção na proposta que você mandou." : "Monta o pedido no cardápio do site."),
          step("2", "Paga no checkout", "Pix ou cartão, na página segura da InfinitePay."),
          step("3", "Pedido confirmado", "Você recebe o aviso e o cliente, o comprovante no e-mail."))),
      h("figure", { class: "ip-fig" }, h("img", { src: IMG + "aprovado.webp", alt: "Celular mostrando a tela “Pagamento aprovado”", width: 1000, height: 1001, loading: "lazy", decoding: "async" }))),
    h("div", { class: "ip-grid" },
      card("0%", "", "Pix 0%", "Taxa zero.", "Com desconto automático no Pix, o cliente prefere e o dinheiro cai na hora."),
      card("12x", "", "Até 12x", "Cartão parcelado.", "A taxa vai embutida no preço do site: você recebe o mesmo valor nos dois casos."),
      card("tap.webp", "Cartão aproximado de um celular com InfiniteTap", "InfiniteTap", "Celular vira maquininha.", "Uma conta só para o site e para as vendas presenciais."),
      card("infinitetap.webp", "Celular com o símbolo de pagamento por aproximação", "Automático", "Gestão integrada.", "Pagou, o pedido se confirma, você recebe a notificação e o cliente recebe o comprovante na hora, no e-mail.")),
    h("div", { class: "ip-price" },
      h("div", {}, h("span", { class: "eyebrow" }, "Estratégia de preço"), h("p", {}, "Preço no site com a taxa do cartão embutida e desconto automático no Pix: você recebe o mesmo valor nos dois casos.")),
      h("div", { class: "ip-ex" }, h("div", {}, h("small", {}, "No Pix"), h("strong", {}, "R$ 50,00")), h("div", {}, h("small", {}, "No cartão"), h("strong", {}, "R$ 52,19")), h("div", {}, h("small", {}, "Você recebe"), h("strong", {}, "R$ 50,00")))),
    h("div", { class: "ctas" },
      h("a", { class: "btn primary", href: `/pagamento-seguro?para=${para}`, target: "_blank" }, "Ver como funciona e as taxas"),
      h("a", { class: "btn ghost", href: CONVITE_IP, target: "_blank", rel: "noopener" }, "Abrir conta InfinitePay")));
}

function hospedagem() {
  const x = D.quote.extras || {};
  if (!x.hospedagem) return null;
  const hasPro = (D.quote.items || []).some((i) => i.id === "pro");
  return h("section", { class: "blk", id: "hospedagem" }, h("span", { class: "eyebrow" }, "Hospedagem e domínio"), h("h2", {}, "Onde o site mora e o endereço que as pessoas digitam"),
    h("div", { class: "bonus" },
      h("div", {}, h("strong", {}, "Hospedagem segura · US$ 5 por mês"), h("p", {}, `O servidor onde o site fica no ar. Garante o cadeado de segurança (HTTPS), proteção contra invasões, o site funcionando 24 horas e os dados protegidos. Cobrada à parte, todo mês.${hasPro ? " No plano Pro, 12 meses ficam por nossa conta." : ""}`)),
      h("div", {}, h("strong", {}, `Domínio próprio${x.dominio ? " · " + x.dominio : ""}${x.dominioValor ? " · " + x.dominioValor + "/ano" : ""}`), h("p", {}, `O endereço do site, registrado no seu nome e renovado uma vez por ano. Passa confiança, protege a marca, aparece no Google e permite e-mail profissional. Cobrado à parte.${hasPro ? " No plano Pro, 50% de desconto na compra." : ""}`))));
}

function works() {
  const ids = D.quote.projectIds || [];
  const list = catalog.projects.filter((p) => ids.includes(p.id));
  if (!list.length) return null;
  return h("section", { class: "blk", id: "trabalhos" }, h("span", { class: "eyebrow" }, "Trabalhos parecidos"), h("h2", {}, "O que já entregamos"),
    h("p", { class: "lead" }, "Projetos próximos ao que vamos fazer juntos. Toque para abrir."),
    h("div", { class: "works" }, ...list.map((p) => h(p.case || p.url ? "a" : "div", { class: "work", ...(p.case ? { href: `/projetos/${p.id}`, target: "_blank" } : p.url ? { href: p.url, target: "_blank", rel: "noopener" } : {}) },
      p.cover ? h("img", { src: "/" + p.cover, alt: `${p.title}: ${p.kind}`, loading: "lazy" }) : null,
      h("div", {}, h("small", {}, p.kind), h("strong", {}, p.title), h("p", {}, p.summary))))),
    h("a", { class: "btn ghost", href: "/#projetos", style: "align-self:flex-start" }, "Ver portfólio completo"));
}

function attachments() {
  const a = D.quote.attachments || [];
  if (!a.length) return null;
  return h("section", { class: "blk" }, h("span", { class: "eyebrow" }, "Arquivos"), h("h2", {}, "Materiais desta proposta"),
    h("div", { class: "files" }, ...a.map((f) => h("a", { href: `/api/quotes/${slug}/files/${f.id}`, target: "_blank" }, h("span", {}, f.name), h("span", {}, "Abrir")))));
}

function signaturePad() {
  const wrap = h("div", { class: "sig" });
  const c = h("canvas", { "aria-label": "Área para assinar com o dedo ou o mouse" });
  const hint = h("span", {}, "Assine aqui (opcional)");
  let drawing = false, has = false, ctx;
  const fit = () => { const r = c.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1; c.width = r.width * dpr; c.height = r.height * dpr; ctx = c.getContext("2d"); ctx.scale(dpr, dpr); ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#1d1e22"; };
  const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener("pointerdown", (e) => { drawing = true; c.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); hint.hidden = true; });
  c.addEventListener("pointermove", (e) => { if (!drawing) return; ctx.lineTo(...pos(e)); ctx.stroke(); has = true; });
  c.addEventListener("pointerup", () => (drawing = false));
  const clear = h("button", { type: "button", class: "btn ghost small", onclick: () => { fit(); has = false; hint.hidden = false; } }, "Limpar");
  wrap.append(c, hint, clear);
  requestAnimationFrame(fit);
  wrap.getData = () => {
    if (!has) return "";
    // exporta em fundo branco e tamanho reduzido
    const out = document.createElement("canvas"); out.width = 600; out.height = Math.round((600 * c.height) / c.width);
    const o = out.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height); o.drawImage(c, 0, 0, out.width, out.height);
    return out.toDataURL("image/jpeg", 0.92); // JPEG opaco: o PDF do contrato fica sem transparência
  };
  return wrap;
}

/* Confirmação do e-mail por código (só aparece quando o envio por Gmail está ligado) */
function otpField(getForm, err) {
  const code = h("input", { id: "code", name: "code", type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", required: true, placeholder: "000000" });
  const msg = h("small", { class: "hint" }, "Enviamos um código de 6 números para o seu e-mail para confirmar que é você quem assina.");
  const btn = h("button", { class: "btn", type: "button", onclick: async () => {
    const fd = getForm(); err.textContent = "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(fd.get("email") || ""))) { err.textContent = "Preencha o e-mail antes de pedir o código."; return; }
    btn.disabled = true; btn.textContent = "Enviando…";
    try { await post("otp", { email: fd.get("email"), name: fd.get("name") }); msg.textContent = "Código enviado. Confira a caixa de entrada e o spam."; btn.textContent = "Reenviar código"; setTimeout(() => { btn.disabled = false; }, 30000); }
    catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = "Enviar código para o meu e-mail"; }
  } }, "Enviar código para o meu e-mail");
  return h("div", { class: "stack" }, h("label", { class: "f", for: "code" }, "Código recebido por e-mail *", code), btn, msg);
}

/* CPF/CNPJ com pontuação enquanto digita: 000.000.000-00 ou 00.000.000/0000-00 */
function maskDoc(v) {
  const d = String(v || "").replace(/\D/g, "").slice(0, 14);
  if (d.length <= 11) return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}
const validDoc = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length === 11 || d.length === 14; };

/* Endereço completo com busca por CEP (ViaCEP): preenche rua, bairro, cidade e UF; o cliente completa número e complemento. */
function addressFields() {
  const f = (id, label, attrs = {}, req = true) => h("label", { class: "f", for: id }, label, h("input", { id, name: id, type: "text", ...(req ? { required: true } : {}), ...attrs }));
  const cep = f("cep", "CEP *", { inputmode: "numeric", autocomplete: "postal-code", placeholder: "00000-000", maxlength: "9" });
  const msg = h("small", { class: "hint" }, "Digite o CEP para preencher o endereço.");
  const box = h("div", { class: "stack" },
    cep, msg,
    f("rua", "Rua / avenida *", { autocomplete: "address-line1" }),
    h("div", { class: "grid2" }, f("numero", "Número *", { inputmode: "numeric", autocomplete: "off" }), f("complemento", "Complemento", { autocomplete: "address-line2" }, false)),
    h("div", { class: "grid2" }, f("bairro", "Bairro *", {}), f("cidade", "Cidade *", { autocomplete: "address-level2" })),
    h("div", { class: "grid2" }, f("uf", "UF *", { maxlength: "2", autocomplete: "address-level1", style: "text-transform:uppercase" }), h("span", {})));
  const input = cep.querySelector("input"), q = (n) => box.querySelector(`[name=${n}]`);
  input.addEventListener("input", async () => {
    const d = input.value.replace(/\D/g, "").slice(0, 8);
    input.value = d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d;
    if (d.length !== 8) return;
    msg.textContent = "Buscando o endereço…";
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`); const a = await r.json();
      if (a.erro) { msg.textContent = "CEP não encontrado. Preencha o endereço abaixo."; return; }
      q("rua").value = a.logradouro || ""; q("bairro").value = a.bairro || ""; q("cidade").value = a.localidade || ""; q("uf").value = a.uf || "";
      msg.textContent = "Endereço encontrado. Confira e informe o número.";
      (a.logradouro ? q("numero") : q("rua")).focus();
    } catch { msg.textContent = "Não consegui buscar o CEP agora. Preencha o endereço abaixo."; }
  });
  return box;
}
const partsFrom = (fd) => { const g = (k) => String(fd.get(k) || "").trim(); return { cep: g("cep").replace(/\D/g, ""), street: g("rua"), number: g("numero"), complement: g("complemento"), neighborhood: g("bairro"), city: g("cidade"), state: g("uf").toUpperCase() }; };
const addressFrom = (fd) => {
  const g = (k) => String(fd.get(k) || "").trim();
  return [g("rua") && `${g("rua")}, ${g("numero")}${g("complemento") ? " - " + g("complemento") : ""}`, g("bairro"), g("cidade") && `${g("cidade")}/${g("uf").toUpperCase()}`, g("cep") && `CEP ${g("cep")}`].filter(Boolean).join(", ");
};

function approve() {
  const s = D.state;
  const G = D.signingMode === "google" && D.quote.contractEnabled; // assinatura pelo Google depois da aprovação
  if (s.approvedAt) {
    const waiting = s.signing?.mode === "google" && s.signing.status !== "assinado";
    return h("section", { class: "blk", id: "aprovar" }, h("div", { class: "done" },
      h("strong", {}, `Proposta aprovada por ${s.signer?.name} em ${new Date(s.approvedAt).toLocaleString("pt-BR")}.`),
      waiting ? h("p", {}, "Próximo passo: você recebe por e-mail, do Google, o contrato para assinar eletronicamente. Depois da assinatura, o pagamento da entrada aparece aqui.") : null,
      D.quote.contractEnabled ? h("a", { href: `/api/pdf/${slug}/contrato?download` }, waiting ? "Baixar contrato (PDF)" : "Baixar contrato assinado (PDF)") : null,
      h("a", { href: `/api/pdf/${slug}/orcamento?download` }, "Baixar proposta (PDF)")));
  }
  const err = h("p", { class: "err", role: "alert" });
  const pad = G ? null : signaturePad();
  const inp = (id, label, type = "text", attrs = {}) => h("label", { class: "f", for: id }, label, h("input", { id, name: id, type, required: true, ...attrs }));
  const form = h("form", { class: "stack", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = "";
    const fd = new FormData(form);
    if (!validDoc(fd.get("doc"))) { err.textContent = "Confira o CPF (11 números) ou o CNPJ (14 números)."; return; }
    if (D.quote.contractEnabled && !["cep", "rua", "numero", "bairro", "cidade", "uf"].every((k) => String(fd.get(k) || "").trim())) { err.textContent = "Complete o endereço: CEP, rua, número, bairro, cidade e UF."; return; }
    if (!fd.get("accept")) { err.textContent = "Para aprovar, marque que leu e aceita os termos."; return; }
    if (!G && D.otp && !String(fd.get("code") || "").trim()) { err.textContent = "Confirme o seu e-mail: peça o código e digite-o antes de assinar."; return; }
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Registrando…";
    try {
      await post("approve", { name: fd.get("name"), doc: fd.get("doc"), email: fd.get("email"), phone: fd.get("phone"), address: addressFrom(fd), addressParts: partsFrom(fd), accept: true, signature: pad ? pad.getData() : "", code: fd.get("code") });
      if (D.demo) { try { sessionStorage.setItem("ge_demo", JSON.stringify({ selection: sel, approvedAt: new Date().toISOString(), signer: { name: fd.get("name") } })); } catch {} }
      await load(); toast("Proposta aprovada. Obrigado!"); location.hash = "#pagamento";
    } catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = "Aprovar proposta"; }
  } },
    h("div", { class: "grid2" }, inp("name", "Nome completo *", "text", { autocomplete: "name", value: /\s/.test((D.quote.client.name || "").trim()) ? D.quote.client.name : "", placeholder: "Nome e sobrenome, como no documento" }), inp("doc", "CPF ou CNPJ *", "text", { inputmode: "numeric", autocomplete: "off", placeholder: "000.000.000-00", maxlength: "18", oninput: (e) => { e.target.value = maskDoc(e.target.value); } })),
    h("div", { class: "grid2" }, inp("email", "E-mail *", "email", { autocomplete: "email" }), h("label", { class: "f", for: "phone" }, "WhatsApp", h("input", { id: "phone", name: "phone", type: "tel", autocomplete: "tel" }))),
    D.quote.contractEnabled ? addressFields() : null,
    // com assinatura pelo Google o cliente não vê esboço aqui: lê o contrato completo no e-mail do Google, antes de assinar
    D.quote.contractEnabled && !G ? [h("p", { style: "font-weight:500" }, "Termos de contratação"), fillContract(h("div", { class: "contract", id: "contractText", tabindex: "0" }), D.contractPreview)] : null,
    G ? h("p", { class: "note" }, "Depois da aprovação, o contrato completo chega no seu e-mail, enviado pelo Google, para você ler com calma e assinar eletronicamente.") : null,
    D.quote.contractEnabled && pad ? pad : null,
    !G && D.otp ? otpField(() => new FormData(form), err) : null,
    h("label", { class: "accept" }, h("input", { type: "checkbox", name: "accept", value: "1" }), G ? "Li e aprovo a proposta nas condições escolhidas acima. Ciente de que receberei o contrato por e-mail, do Google, para ler e assinar eletronicamente." : D.quote.contractEnabled ? "Li e aceito os termos de contratação. Entendo que este aceite eletrônico tem validade de assinatura e fica registrado com data, hora e endereço IP." : "Aprovo esta proposta nas condições escolhidas acima."),
    !G && D.signing === false ? h("p", { class: "err" }, "A assinatura está temporariamente indisponível. Fale comigo pelo WhatsApp que resolvo na hora.") : null,
    err, h("button", { class: "btn primary", type: "submit", ...(!G && D.signing === false ? { disabled: "" } : {}) }, "Aprovar proposta"));
  return h("section", { class: "blk", id: "aprovar" }, h("span", { class: "eyebrow" }, "Aprovação"), h("h2", {}, G ? "Aprovar proposta" : D.quote.contractEnabled ? "Aprovar e assinar" : "Aprovar proposta"),
    h("p", { class: "lead" }, G ? "Confira a condição escolhida, preencha seus dados e aprove. Em seguida você recebe, do Google, o contrato para assinar." : "Confira a condição escolhida, preencha seus dados e aprove. Você recebe o contrato em PDF na hora."), form);
}

async function payment() {
  const s = D.state;
  if (!s.approvedAt) return null;
  // com assinatura pelo Google, o pagamento só abre depois do contrato assinado
  if (s.signing?.mode === "google" && s.signing.status !== "assinado" && !s.paidAt) return h("section", { class: "blk", id: "pagamento" }, h("span", { class: "eyebrow" }, "Pagamento"), h("h2", {}, "Assine o contrato para pagar"),
    h("p", { class: "lead" }, "O contrato chega no seu e-mail, enviado pelo Google. Assim que as duas partes assinarem, o pagamento da entrada abre aqui."));
  const sec = h("section", { class: "blk", id: "pagamento" }, h("span", { class: "eyebrow" }, "Pagamento"), h("h2", {}, s.paidAt ? "Pagamento confirmado" : "Pagar e começar"));
  const params = new URLSearchParams(location.search);
  if (s.paidAt || params.get("pagamento") === "ok") { sec.append(h("div", { class: "done" }, h("strong", {}, "Recebemos o seu pagamento. Obrigado! Em breve entro em contato para começarmos."))); return sec; }
  if (s.paymentNotice) sec.append(h("div", { class: "done" }, h("strong", {}, "Comprovante recebido. Assim que o valor for confirmado, começamos.")));
  const method = s.selection?.method || "avista";
  if (D.demo) {
    sec.append(h("p", { class: "lead" }, method === "cartao" ? "Aqui a cliente pagaria com cartão, Apple Pay ou Google Pay, em ambiente seguro do Stripe." : `Aqui aparece o QR Code do Pix com a entrada de ${D.payments.entryPct}%, o código copia e cola e o botão para enviar o comprovante.`),
      h("div", { class: "done" }, h("strong", {}, "Na demonstração nenhum pagamento é gerado.")), h("p", {}, "Assim que o pagamento cai, você recebe o aviso no Studio e a cliente acompanha tudo em gustavoelian.com/acompanhar."));
    return sec;
  }
  // InfinitePay: todo pagamento (Pix ou cartão) passa por ela, e a baixa, o recibo e o certificado saem sozinhos
  if (D.payments.provider === "infinitepay" && D.payments.card) {
    try {
      const r = await fetch(`/api/pay/${slug}/saldo`); const d = await r.json();
      if (r.ok && d.options?.length) {
        const brl = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const go = (opcao) => async (e) => { const b = e.currentTarget; b.disabled = true; const t = b.textContent; b.textContent = "Abrindo pagamento seguro…";
          try { const x = await fetch(`/api/pay/${slug}/saldo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ opcao }) }); const j = await x.json(); if (!x.ok) throw new Error(j.error); location.href = j.url; }
          catch (er) { toast(er.message); b.disabled = false; b.textContent = t; } };
        const next = d.options.find((o) => o.id === "proxima"), all = d.options.find((o) => o.id === "total");
        sec.append(h("p", { class: "lead" }, `Em aberto: ${brl(d.rest)}. Pague com Pix ou cartão de crédito em até 12x, na página segura da InfinitePay. A confirmação chega no seu e-mail na hora.`),
          h("div", { class: "pay-opts" },
            next ? h("button", { class: "btn dark", type: "button", onclick: go("proxima") }, `Pagar ${next.label.replace(/^Pagar a próxima parcela · /, "")} · ${brl(next.amount)}`) : null,
            all ? h("button", { class: next ? "btn" : "btn dark", type: "button", onclick: go("total") }, next ? `Pagar tudo à vista · ${brl(all.amount)}` : `Pagar ${brl(all.amount)}`) : null));
      }
    } catch {}
    return sec;
  }
  if (method === "cartao" && D.payments.card) {
    sec.append(h("p", { class: "lead" }, "Pague com cartão de crédito, em até 12x, no ambiente seguro da InfinitePay."),
      h("button", { class: "btn dark", type: "button", onclick: async (e) => {
        e.currentTarget.disabled = true;
        try { const r = await fetch(`/api/pay/${slug}/checkout`, { method: "POST" }); const d = await r.json(); if (!r.ok) throw new Error(d.error); location.href = d.url; }
        catch (x) { toast(x.message); e.currentTarget.disabled = false; }
      } }, "Pagar com cartão de crédito"));
  }
  if (D.payments.pix) {
    try {
      const r = await fetch(`/api/pay/${slug}/pix`); const pix = await r.json();
      if (r.ok) {
        const code = h("code", {}, pix.payload);
        sec.append(h("p", { class: "lead" }, method === "cartao" && D.payments.card ? "Prefere Pix? Pague aqui mesmo, sem sair da página:" : (D.payments.entryPct >= 100 ? "Pague à vista por Pix." : `Pague a entrada de ${D.payments.entryPct}% por Pix. O restante fica para a entrega.`)),
          h("div", { class: "pix" }, h("div", { class: "qr", html: pix.svg, role: "img", "aria-label": "QR Code Pix" }),
            h("div", { class: "stack" }, h("strong", { style: "font-size:1.75rem" }, pix.amountLabel), h("small", {}, pix.label), code,
              h("button", { class: "btn primary", type: "button", onclick: async () => { try { await navigator.clipboard.writeText(pix.payload); toast("Código Pix copiado"); } catch { const r2 = document.createRange(); r2.selectNodeContents(code); getSelection().removeAllRanges(); getSelection().addRange(r2); toast("Código selecionado: copie e cole no app do banco"); } } }, "Copiar código Pix"))));
        const fileIn = h("input", { type: "file", accept: "image/*,application/pdf", style: "display:none", onchange: async (e) => {
          const f = e.target.files[0]; if (!f) return;
          const fd = new FormData(); fd.append("file", f);
          const r3 = await fetch(`/api/p/${slug}/receipt`, { method: "POST", body: fd }); const d3 = await r3.json().catch(() => ({}));
          if (!r3.ok) return toast(d3.error || "Não foi possível enviar");
          toast("Comprovante enviado. Obrigado!"); await load();
        } });
        sec.append(h("button", { class: "btn ghost", type: "button", onclick: () => fileIn.click() }, "Enviar comprovante do Pix"), fileIn);
      }
    } catch {}
  }
  if (!D.payments.pix && !(method === "cartao" && D.payments.card)) {
    sec.append(h("p", { class: "lead" }, "Vou te enviar os dados de pagamento pelo WhatsApp."),
      h("a", { class: "btn primary", href: waLink(`Olá, Gustavo! Aprovei a proposta (${slug}). Pode me enviar os dados para pagamento?`), target: "_blank", rel: "noopener" }, "Combinar pagamento no WhatsApp"));
  }
  return sec;
}

function questions() {
  const err = h("p", { class: "err", role: "alert" });
  const ta = h("textarea", { id: "msg", name: "msg", required: true, placeholder: "Escreva sua dúvida ou pedido de ajuste" });
  const nm = h("input", { id: "cname", type: "text", autocomplete: "name", value: D.quote.client.name || "" });
  const form = h("form", { class: "stack", onsubmit: async (e) => {
    e.preventDefault(); err.textContent = "";
    try { await post("comment", { name: nm.value, message: ta.value }); ta.value = ""; toast("Mensagem enviada. Respondo em breve."); }
    catch (x) { err.textContent = x.message; }
  } }, h("label", { class: "f", for: "cname" }, "Seu nome", nm), h("label", { class: "f", for: "msg" }, "Mensagem", ta), err,
    h("div", { class: "ctas" }, h("button", { class: "btn dark", type: "submit" }, "Enviar mensagem"),
      h("a", { class: "btn ghost", href: waLink(`Olá, Gustavo! Estou vendo a proposta (${location.href}) e tenho uma dúvida.`), target: "_blank", rel: "noopener" }, "Falar no WhatsApp")));
  return h("section", { class: "blk", id: "duvidas" }, h("span", { class: "eyebrow" }, "Dúvidas"), h("h2", {}, "Ficou alguma pergunta?"), form);
}

async function load() {
  const r = await fetch(`/api/p/${slug}${location.search}`);
  if (r.status === 410) { const m = await r.json().catch(() => ({})); if (m.moved) { location.replace(`/${m.moved}${location.search}${location.hash}`); return; } }
  if (!r.ok) {
    document.title = "Proposta não encontrada · Gustavo Elian";
    app.replaceChildren(h("section", { class: "blk hero" }, h("h1", {}, "Proposta não encontrada"), h("p", { class: "lead" }, "Confira o link recebido ou fale comigo."),
      h("div", { class: "ctas" }, h("a", { class: "btn primary", href: "https://wa.me/5538984120719", target: "_blank", rel: "noopener" }, "Falar no WhatsApp"), h("a", { class: "btn ghost", href: "/" }, "Ver portfólio"))));
    document.getElementById("topPdf").hidden = true;
    return;
  }
  D = await r.json();
  // demonstração: nada vai para o servidor; o andamento fica só nesta aba
  if (D.demo) { try { Object.assign(D.state, JSON.parse(sessionStorage.getItem("ge_demo") || "{}")); } catch {} }
  catalog = catalog || (await fetch("/data/projects.json").then((x) => x.json()));
  sel = D.state.selection || { packageId: (D.quote.packages.find((p) => p.highlight) || D.quote.packages[0])?.id || null, itemIds: D.quote.items.map((i) => i.id), method: "avista" };
  document.title = `Proposta · ${D.quote.client.name} · Gustavo Elian`;
  document.getElementById("topPdf").href = `/api/pdf/${slug}/orcamento?download`;
  if (D.demo) document.getElementById("topPdf").hidden = true;
  const pay = await payment();
  const demoBar = D.demo ? h("div", { class: "demo-bar", role: "note" }, h("strong", {}, "Demonstração"), " Proposta fictícia para você ver como funciona. Nada é gravado nem cobrado. ",
    h("button", { type: "button", onclick: () => { try { sessionStorage.removeItem("ge_demo"); } catch {} location.hash = ""; load(); scrollTo(0, 0); } }, "Recomeçar")) : null;
  const scope = !!D.quote.scopeOnly;
  if (scope) document.getElementById("topPdf").style.display = "none";
  app.replaceChildren(...(scope
    ? [hero(), services(), bonuses(), infinitepay(), attachments(), questions()]
    : [demoBar, hero(), services(), chooser(), bonuses(), infinitepay(), hospedagem(), works(), relatedBlock(), attachments(), approve(), pay, questions()]).filter(Boolean));
  document.getElementById("foot").replaceChildren(h("span", {}, [D.issuer.name, D.issuer.doc].filter(Boolean).join(" · ")), h("span", {}, D.issuer.email), h("a", { href: "/" }, D.issuer.site));
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

load().catch(() => { app.replaceChildren(h("p", { class: "loading" }, "Não foi possível carregar a proposta. Atualize a página.")); });
