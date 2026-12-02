// Página do cliente: leitura da proposta e interações (seleção, comentário, aprovação/assinatura, aviso de pagamento).
import type { Config, Context } from "@netlify/functions";
import { entryPctOf, addEvent, nextContractNumber, aliasOf, fail, files, getQuote, getSettings, getState, isAdmin, json, patchState, priceOf, quotes, sha256, uid, formatDoc } from "../lib/core.mts";
import { buildContract, paymentLabel } from "../lib/contract.mts";
import { sendMail, callGoogle, esc, firstName, googleReady, sendContractToDrive } from "../lib/google.mts";
import { mails } from "../lib/mails.mts";
import { prepareGoogleSigning } from "../lib/signing.mts";

function publicView(q: any) {
  return {
    slug: q.slug, title: q.title, intro: q.intro, date: q.date, validDays: q.validDays, category: q.category,
    client: { name: q.client?.name, company: q.client?.company },
    items: q.items, packages: q.packages, defaultInstallments: q.defaultInstallments,
    bonuses: q.bonuses, notes: q.notes, projectIds: q.projectIds,
    scopeOnly: !!q.scopeOnly, switchLabel: q.switchLabel || "", relatedText: q.relatedText || "", bonusTitle: q.bonusTitle || "", bonusEyebrow: q.bonusEyebrow || "",
    extraItems: (q.extraItems || []).map(({ id, title, price, note, options }: any) => ({ id, title, price: Number(price || 0), note: note || "", options: Array.isArray(options) ? options.map(String) : [] })),
    related: (q.related || []).map(({ slug, label }: any) => ({ slug: String(slug || ""), label: String(label || "") })).filter((r: any) => r.slug),
    attachments: (q.attachments || []).filter((a: any) => a.showToClient).map(({ id, name, type, size }: any) => ({ id, name, type, size })),
    contractEnabled: q.contract?.enabled !== false,
    extras: { infinitepay: !!q.extras?.infinitepay, hospedagem: !!q.extras?.hospedagem, dominio: q.extras?.dominio || "", dominioValor: q.extras?.dominioValor || "", ipServico: !!q.extras?.ipServico },
  };
}
const clip = (v: any, n: number) => String(v ?? "").trim().slice(0, n);

/* Demonstração pública (gustavoelian.com/demonstracao): proposta fictícia que funciona de ponta a ponta,
   mas não grava nada, não avisa ninguém e não gera cobrança. */
const DEMO: any = {
  slug: "demonstracao", published: true, title: "Identidade visual e site", date: "", validDays: 15,
  intro: "Esta é uma proposta de demonstração, com cliente fictícia. Navegue, escolha um pacote e aprove: nada é gravado nem cobrado.",
  client: { name: "Marina Costa", company: "Ateliê Flor de Sal" },
  items: [
    { id: "marca", title: "Identidade visual", description: "Logo, paleta, tipografia e manual de uso.", deliverables: ["Logo principal e variações", "Paleta e tipografia", "Manual de marca em PDF"], price: 3200, deadline: "20 dias" },
    { id: "site", title: "Site institucional", description: "Site de 4 páginas, leve no celular, com botão de WhatsApp.", deliverables: ["Início, Sobre, Produtos e Contato", "Domínio e publicação", "Painel para trocar fotos"], price: 4200, deadline: "25 dias" },
    { id: "social", title: "Kit para redes", description: "Modelos editáveis para posts e stories.", deliverables: ["12 modelos de post", "6 modelos de story"], price: 1200, deadline: "10 dias" },
  ],
  packages: [
    { id: "essencial", name: "Essencial", itemIds: ["marca", "social"], cash: 3900, card: 4200, installments: 5, highlight: false, tag: "" },
    { id: "completo", name: "Completo", itemIds: ["marca", "site", "social"], cash: 7600, card: 8100, installments: 10, highlight: true, tag: "Mais escolhido" },
  ],
  defaultInstallments: 1, bonuses: [{ title: "Sessão de fotos de produto", text: "Uma tarde no ateliê para as fotos do site." }],
  notes: "", projectIds: [], attachments: [], contract: { enabled: true, text: "", extra: "" },
};

async function demo(req: Request, action: string | undefined) {
  const settings = await getSettings();
  // ?para=Júlia personaliza a demonstração (nome na página e na prévia do link)
  const para = clip(new URL(req.url).searchParams.get("para"), 40).replace(/[<>]/g, "");
  const q = { ...DEMO, date: new Date().toISOString().slice(0, 10), ...(para ? { client: { name: para, company: "" }, intro: DEMO.intro.replace("com cliente fictícia", `feita para ${para.split(" ")[0]}`) } : {}) };
  if (req.method === "GET" && !action) return json({
    quote: publicView(q), state: { selection: null, approvedAt: null, signer: null, paidAt: null, paymentNotice: null }, issuer: settings.issuer,
    payments: { entryPct: entryPctOf(q, settings), pix: !!settings.pix.key, card: false }, contractPreview: buildContract(q, settings, null, {}), preview: false, demo: true,
  }, 200, { "cache-control": "no-store" });
  if (req.method !== "POST") return fail("Método não permitido", 405);
  if (action === "receipt") return json({ ok: true, demo: true });
  const body: any = await req.json().catch(() => ({}));
  const sel = { packageId: body.packageId ? clip(body.packageId, 30) : null, itemIds: Array.isArray(body.itemIds) ? body.itemIds.map((x: any) => clip(x, 30)) : [], method: body.method === "cartao" ? "cartao" : "avista" };
  if (action === "select") return json({ ok: true, selection: sel, contractPreview: buildContract(q, settings, null, sel) });
  if (action === "comment") return json({ ok: true, demo: true, event: { type: "comment", at: new Date().toISOString() } });
  if (action === "approve") {
    const signer = { name: clip(body.name, 120), doc: formatDoc(clip(body.doc, 30)), email: clip(body.email, 160), address: clip(body.address, 200), addressParts: addrParts(body.addressParts) };
    if (signer.name.length < 5 || signer.name.trim().split(/\s+/).length < 2 || !signer.doc || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(signer.email)) return fail("Preencha nome completo, CPF ou CNPJ e e-mail válidos");
    if (signer.address.length < 10) return fail("Informe o endereço completo, com cidade");
    if (!body.accept) return fail("É preciso aceitar os termos");
    return json({ ok: true, demo: true, approvedAt: new Date().toISOString(), contractHash: await sha256(buildContract(q, settings, signer, sel)) });
  }
  return fail("Ação desconhecida", 404);
}

/** Endereço em partes (CEP, rua, número…), para preencher o checkout da InfinitePay sem o cliente digitar de novo. */
function addrParts(a: any) {
  if (!a || typeof a !== "object") return null;
  const c = (k: string, n: number) => String(a[k] ?? "").trim().slice(0, n);
  const p = { cep: c("cep", 9).replace(/\D/g, ""), street: c("street", 120), number: c("number", 20), complement: c("complement", 60), neighborhood: c("neighborhood", 80), city: c("city", 80), state: c("state", 2).toUpperCase() };
  return p.cep.length === 8 && p.street ? p : null;
}

export default async (req: Request, context: Context) => {
  const { slug, action } = context.params;
  if (slug === "demonstracao") return demo(req, action);
  const q = await getQuote(slug);
  if (!q) { const to = await aliasOf(slug); if (to) return json({ moved: to }, 410); }
  const admin = await isAdmin(context);
  if (!q || (!q.published && !admin)) return fail("Proposta não encontrada", 404);
  // configurações e estado em paralelo (cada leitura no R2 custa uma ida e volta)
  const [settings, state0] = await Promise.all([getSettings(), req.method === "GET" && !action ? getState(slug) : Promise.resolve(null)]);

  // Ficha de cadastro: link pessoal (uso único) enviado por e-mail; ao enviar, o contrato é refeito com os dados completos
  if (action === "ficha") {
    const st: any = await getState(slug), f = st.ficha;
    const same = (a: string, b: string) => !!a && !!b && a.length === b.length && Array.from(a).reduce((x, c, i) => x | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;
    const body: any = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const t = clip(req.method === "POST" ? body.t : new URL(req.url).searchParams.get("t"), 64);
    if (!st.approvedAt || !f?.token || !same(String(f.token), t)) return fail("Este link não é mais válido. Peça um novo ao Gustavo.", 403);
    if (req.method === "GET") {
      const sg = st.signer || {};
      return json({ title: q.title, name: /\s/.test(String(sg.name || "").trim()) ? sg.name : "", doc: sg.doc || "", email: sg.email || "", phone: sg.phone || "", addressParts: sg.addressParts || null }, 200, { "cache-control": "no-store" });
    }
    if (req.method !== "POST") return fail("Método não permitido", 405);
    if (["assinado", "assinada"].includes(String(st.signing?.status))) return fail("O contrato já foi assinado", 409);
    const signer = { ...(st.signer || {}), name: clip(body.name, 120), doc: formatDoc(clip(body.doc, 30)), email: clip(body.email, 160), phone: clip(body.phone, 40), address: clip(body.address, 200), addressParts: addrParts(body.addressParts), fichaAt: new Date().toISOString() };
    if (signer.name.length < 5 || signer.name.trim().split(/\s+/).length < 2 || !signer.doc || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(signer.email)) return fail("Preencha nome completo, CPF ou CNPJ e e-mail válidos");
    if (signer.address.length < 10) return fail("Informe o endereço completo, com cidade");
    const sel = st.selection || { packageId: null, itemIds: (q.items || []).map((i: any) => i.id), method: "avista" };
    const contract = buildContract(q, settings, signer, sel, { numero: st.contractNumber });
    await patchState(slug, {
      signer, contractText: contract, contractHash: await sha256(contract), signatureImage: null,
      signing: { mode: "google", status: "preparando" }, ficha: { ...f, token: null, status: "preenchida", doneAt: new Date().toISOString() },
    });
    await addEvent(slug, { type: "ficha", name: signer.name });
    if (googleReady()) context.waitUntil(prepareGoogleSigning(slug, new URL(req.url).origin).catch(() => {}));
    return json({ ok: true });
  }

  if (req.method === "GET" && !action) {
    let state: any = state0;
    if (!admin) {
      const last = state.lastViewAt ? Date.parse(state.lastViewAt) : 0;
      const patch: any = { lastViewAt: new Date().toISOString(), views: (state.views || 0) + 1 };
      if (!state.firstViewAt) patch.firstViewAt = patch.lastViewAt;
      state = { ...state, ...patch };
      // contagem de visitas sai depois da resposta: o cliente não espera por ela
      const track = (async () => { await patchState(slug, patch); if (Date.now() - last > 30 * 60 * 1000) await addEvent(slug, { type: "view", city: context.geo?.city || "" }); })().catch(() => {});
      if (context.waitUntil) context.waitUntil(track); else await track;
    }
    const contractPreview = q.contract?.enabled !== false ? buildContract(q, settings, null, state.selection || {}) : "";
    return json({
      quote: publicView(q),
      state: { selection: state.selection || null, approvedAt: state.approvedAt || null, signer: state.signer ? { name: state.signer.name } : null, paidAt: state.paidAt || null, paymentNotice: state.paymentNotice || null, signing: state.signing ? { mode: state.signing.mode, status: state.signing.status, signedAt: state.signing.signedAt || null } : null },
      signingMode: settings.signing === "google" ? "google" : "sistema",
      issuer: settings.issuer,
      payments: { entryPct: entryPctOf(q, settings), pix: !!settings.pix.key && !Netlify.env.get("INFINITEPAY_HANDLE"), card: !!Netlify.env.get("INFINITEPAY_HANDLE") || !!Netlify.env.get("STRIPE_SECRET_KEY"), provider: Netlify.env.get("INFINITEPAY_HANDLE") ? "infinitepay" : "stripe" },
      otp: true, // assinatura sempre exige o código enviado ao e-mail de quem assina
      signing: googleReady(),
      contractPreview,
      preview: admin && !q.published,
    });
  }

  if (req.method !== "POST") return fail("Método não permitido", 405);

  // Comprovante de pagamento (multipart)
  if (action === "receipt") {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    if (!file || file.size > 4 * 1024 * 1024) return fail("Envie um arquivo de até 4 MB");
    const id = "rec-" + uid();
    await files().set(`${slug}/${id}`, await file.arrayBuffer());
    const meta = { id, name: file.name, type: file.type, size: file.size, showToClient: false, uploadedAt: new Date().toISOString(), fromClient: true };
    await quotes().setJSON(`quotes/${slug}`, { ...q, attachments: [...(q.attachments || []), meta] });
    const notice = { method: "pix", at: new Date().toISOString(), fileId: id };
    await patchState(slug, { paymentNotice: notice });
    await addEvent(slug, { type: "payment-notice", method: "pix", fileId: id, fileName: file.name });
    return json({ ok: true });
  }

  const body = await req.json().catch(() => null);
  if (!body) return fail("Dados inválidos");

  if (action === "select") {
    const sel = {
      packageId: body.packageId ? clip(body.packageId, 30) : null,
      itemIds: Array.isArray(body.itemIds) ? body.itemIds.map((x: any) => clip(x, 30)).slice(0, 30) : [],
      extraIds: Array.isArray(body.extraIds) ? body.extraIds.map((x: any) => clip(x, 30)).filter((x: string) => (q.extraItems || []).some((e: any) => e.id === x)).slice(0, 10) : [],
      extraOpts: Object.fromEntries((q.extraItems || []).filter((e: any) => Array.isArray(e.options) && e.options.includes(body.extraOpts?.[e.id])).map((e: any) => [e.id, body.extraOpts[e.id]])),
      method: body.method === "cartao" ? "cartao" : "avista",
    };
    const st = await getState(slug);
    if (st.approvedAt) return fail("Proposta já aprovada", 409);
    await patchState(slug, { selection: sel });
    const p = priceOf(q, sel);
    await addEvent(slug, { type: "select", label: p.label, method: sel.method, total: sel.method === "cartao" ? p.card : p.cash });
    return json({ ok: true, selection: sel, contractPreview: buildContract(q, settings, null, sel) });
  }

  if (action === "comment") {
    const message = clip(body.message, 2000);
    if (!message) return fail("Escreva uma mensagem");
    const ev = await addEvent(slug, { type: "comment", name: clip(body.name, 120) || q.client?.name, message });
    return json({ ok: true, event: ev });
  }

  /* Código de confirmação enviado ao e-mail de quem vai assinar: prova que a pessoa controla o e-mail informado
     (reforça o aceite eletrônico, Lei 14.063/2020). É sempre exigido: sem o envio por Gmail ligado, a assinatura fica suspensa. */
  if (action === "otp") {
    const st = await getState(slug);
    if (st.approvedAt) return fail("Esta proposta já foi aprovada", 409);
    if (!googleReady()) return fail("A assinatura está temporariamente indisponível: o envio do código de confirmação não está ligado. Fale comigo pelo WhatsApp.", 503);
    const email = clip(body.email, 160).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Digite um e-mail válido");
    if (st.otp && Date.now() - Date.parse(st.otp.sentAt) < 30_000) return fail("Aguarde meio minuto para pedir outro código", 429);
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    const r = await sendMail(email, mails.codigo({ name: body.name, title: q.title, code }));
    if (!r?.ok) return fail("Não consegui enviar o código agora. Tente de novo em instantes ou fale comigo pelo WhatsApp.", 502);
    await patchState(slug, { otp: { email, hash: await sha256(`${slug}|${email}|${code}`), exp: Date.now() + 10 * 60_000, tries: 0, sentAt: new Date().toISOString() } });
    await addEvent(slug, { type: "otp-sent" });
    return json({ ok: true });
  }

  if (action === "approve") {
    const st = await getState(slug);
    if (st.approvedAt) return fail("Esta proposta já foi aprovada", 409);
    const signer = { name: clip(body.name, 120), doc: formatDoc(clip(body.doc, 30)), email: clip(body.email, 160), phone: clip(body.phone, 40), address: clip(body.address, 200), addressParts: addrParts(body.addressParts) };
    if (signer.name.length < 5 || signer.name.trim().split(/\s+/).length < 2 || !signer.doc || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(signer.email)) return fail("Preencha nome completo, CPF ou CNPJ e e-mail válidos");
    if (q.contract?.enabled !== false && signer.address.length < 10) return fail("Informe o endereço completo, com cidade");
    if (!body.accept) return fail("É preciso aceitar os termos");
    const googleMode = settings.signing === "google" && q.contract?.enabled !== false;
    if (googleMode) {
      // aprovação no site; a assinatura das partes é feita depois, pelo eSignature do Google
      const sel = st.selection || { packageId: null, itemIds: (q.items || []).map((i: any) => i.id), method: "avista" };
      const contractNumber = await nextContractNumber();
      const contract = buildContract(q, settings, signer, sel, { numero: contractNumber });
      const pay = paymentLabel(q, settings, sel);
      await patchState(slug, {
        approvedAt: new Date().toISOString(), contractNumber,
        signer: { ...signer, emailVerifiedAt: null, ip: context.ip, userAgent: clip(req.headers.get("user-agent"), 300), city: context.geo?.city || "" },
        selection: sel, total: pay.total, upfront: pay.upfront || 0, paymentText: pay.text, contractText: contract, contractHash: await sha256(contract),
        signatureImage: null, otp: null, signing: { mode: "google", status: "preparando" },
      });
      await addEvent(slug, { type: "approve", name: signer.name, total: pay.total, method: sel.method, mode: "google" });
      if (googleReady()) context.waitUntil(prepareGoogleSigning(slug, new URL(req.url).origin).catch(() => {}));
      return json({ ok: true, signing: "google" });
    }
    const sig = String(body.signature || "");
    if (sig && (!/^data:image\/(png|jpeg);base64,/.test(sig) || sig.length > 300_000)) return fail("Assinatura inválida");
    let emailVerifiedAt: string | null = null;
    // confirmação do e-mail por código é obrigatória para assinar
    if (!googleReady()) return fail("A assinatura está temporariamente indisponível: o envio do código de confirmação não está ligado. Fale comigo pelo WhatsApp.", 503);
    {
      const o = st.otp, code = clip(body.code, 8).replace(/\D/g, "");
      if (!o || !code) return fail("Digite o código que enviamos para o seu e-mail");
      if (o.tries >= 5 || Date.now() > o.exp) return fail("Esse código expirou. Peça um novo.", 410);
      if (o.email !== signer.email.toLowerCase() || o.hash !== (await sha256(`${slug}|${o.email}|${code}`))) {
        await patchState(slug, { otp: { ...o, tries: o.tries + 1 } });
        return fail("Código incorreto. Confira o e-mail e tente de novo.", 422);
      }
      emailVerifiedAt = new Date().toISOString();
    }
    const sel = st.selection || { packageId: null, itemIds: (q.items || []).map((i: any) => i.id), method: "avista" };
    const contractNumber = q.contract?.enabled !== false ? await nextContractNumber() : "";
    const contract = q.contract?.enabled !== false ? buildContract(q, settings, signer, sel, { numero: contractNumber }) : "";
    const pay = paymentLabel(q, settings, sel);
    const acceptance = {
      approvedAt: new Date().toISOString(), contractNumber,
      signer: { ...signer, emailVerifiedAt, ip: context.ip, userAgent: clip(req.headers.get("user-agent"), 300), city: context.geo?.city || "" },
      selection: sel,
      total: pay.total,
      upfront: pay.upfront || 0,
      paymentText: pay.text,
      contractText: contract,
      contractHash: contract ? await sha256(contract) : "",
      signatureImage: sig || null,
      otp: null,
    };
    await patchState(slug, acceptance);
    await addEvent(slug, { type: "approve", name: signer.name, total: pay.total, method: sel.method });
    // contrato no Drive (pasta do cliente) e cópia por Gmail, sem atrasar a resposta ao cliente
    if (googleReady() && contract) context.waitUntil(sendContractToDrive(slug, q, { ...(await getState(slug)) }, new URL(req.url).origin).catch(() => {}));
    return json({ ok: true, approvedAt: acceptance.approvedAt, contractHash: acceptance.contractHash });
  }

  return fail("Ação desconhecida", 404);
};

export const config: Config = {
  path: ["/api/p/:slug", "/api/p/:slug/:action"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
