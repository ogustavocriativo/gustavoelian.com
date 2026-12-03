// Cobranças avulsas por link (gustavoelian.com/pagar/<id>): o admin define valor e cliente no Studio,
// envia o link pelo WhatsApp e o cliente escolhe Pix ou cartão na página pública.
import type { Config, Context } from "@netlify/functions";
import QRCode from "qrcode";
import { brl, fail, getSettings, isAdmin, json, shortCode } from "../lib/core.mts";
import { amountOf, cardAmountOf, charges, markChargePaid, optionOf, round2 } from "../lib/charges.mts";
import { pixPayload } from "./pay.mts";
import { ipCreateLink, ipReady } from "../lib/infinitepay.mts";
import { sendReminder, TITLES } from "../lib/charge-reminders.mts";
import { CARD_V, renderCard, sniff } from "../lib/og-card.mts";
import { store } from "../lib/core.mts";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ID_RE = /^[a-z0-9]{6,12}$/;
const str = (v: any, max: number) => String(v ?? "").trim().slice(0, max);

// versão pública: só o necessário para pagar
const pub = (c: any, s: any) => ({
  id: c.id, amount: c.amount, amountLabel: brl(c.amount), cardAmount: cardAmountOf(c), cardAmountLabel: brl(cardAmountOf(c)), cardFeePct: Number(c.cardFeePct || 0),
  installments: c.installments || 1, desc: c.desc, name: c.name, status: c.status, paidAt: c.paidAt || null, noticeAt: c.noticeAt || null,
  options: Array.isArray(c.options) && c.options.length ? c.options.map((o: any) => ({ id: o.id, label: o.label, note: o.note || "", amount: o.amount, amountLabel: brl(o.amount), cardAmount: cardAmountOf(c, o.amount), cardAmountLabel: brl(cardAmountOf(c, o.amount)) })) : null,
  dueDate: c.dueDate || null,
  choice: c.choice?.op || null, paidLabel: c.payment?.amount ? brl(c.payment.amount) : null,
  paidOption: c.status === "paga" && optionOf(c, c.choice?.op) ? { label: optionOf(c, c.choice?.op).label, note: optionOf(c, c.choice?.op).note || "" } : null,
  issuer: s.issuer?.name || "Gustavo Elian", pix: !!s.pix?.key, card: ipReady() || !!Netlify.env.get("STRIPE_SECRET_KEY"), provider: ipReady() ? "infinitepay" : "stripe",
});

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const id = context.params.id || "";
  const action = context.params.action || "";
  const isPublic = url.pathname.startsWith("/api/pagar/");

  /* ---------- cartão (1200×630) da prévia do link e do e-mail de lembrete ---------- */
  if (url.pathname.startsWith("/api/cobranca/")) {
    if (!ID_RE.test(id)) return fail("Cobrança não encontrada", 404);
    const c: any = await charges().get(id, { type: "json" });
    if (!c) return fail("Cobrança não encontrada", 404);
    const t = (["oi", "antes", "hoje", "atraso"].includes(url.searchParams.get("t") || "") ? url.searchParams.get("t") : "oi") as keyof typeof TITLES;
    const headline = t === "oi" && c.ogTitle ? c.ogTitle : TITLES[t];
    // logo do cliente: a enviada nesta cobrança ou a da proposta ligada a ela (sempre em branco no cartão)
    const P = store("previews");
    const logo: any = (await P.get(`charge-logo/${id}`, { type: "arrayBuffer" }).catch(() => null)) || (c.slug ? await P.get(`quote-logo/${c.slug}`, { type: "arrayBuffer" }).catch(() => null) : null);
    const key = `cobranca-${id}-${t}-${CARD_V}-${(c.ogTitle || "").length}-${String(c.desc || "").length}-${logo ? logo.byteLength : 0}.png`;
    const og = store("og-images");
    let png: any = await og.get(key, { type: "arrayBuffer" }).catch(() => null);
    if (!png) { png = renderCard({ kicker: String(c.name || "").split(" ")[0], headline: headline + ".", sub: c.desc || "", cta: "Pagar agora", logo, inset: t === "oi" ? 150 : 80 }); await og.set(key, png).catch(() => {}); }
    return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=3600" } });
  }

  /* ---------- público ---------- */
  if (isPublic) {
    if (!ID_RE.test(id)) return fail("Cobrança não encontrada", 404);
    const c: any = await charges().get(id, { type: "json" });
    if (!c || c.status === "cancelada") return fail("Cobrança não encontrada", 404);
    const s = await getSettings();
    if (!action && req.method === "GET") {
      if (!c.openedAt) await charges().setJSON(id, { ...c, openedAt: new Date().toISOString() });
      return json(pub(c, s));
    }
    if (c.status === "paga") return fail("Esta cobrança já foi paga", 409);
    const op = url.searchParams.get("op") || "";
    if (c.options?.length && (action === "pix" || action === "checkout") && !optionOf(c, op)) return fail("Escolha uma das opções de pagamento");
    const opt = optionOf(c, op);
    const remember = async (method: string) => { if (opt) await charges().setJSON(id, { ...c, choice: { op: opt.id, label: opt.label, method, at: new Date().toISOString() } }); };
    if (action === "pix") {
      if (!s.pix?.key) return fail("Pix ainda não configurado", 404);
      const amt = amountOf(c, op);
      const payload = pixPayload(s.pix.key, s.pix.merchantName, s.pix.merchantCity, amt, `GE${id}`);
      const svg = await QRCode.toString(payload, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
      await remember("pix");
      return json({ payload, svg, amountLabel: brl(amt) });
    }
    if (action === "aviso" && req.method === "POST") {
      await charges().setJSON(id, { ...c, noticeAt: new Date().toISOString() });
      return json({ ok: true });
    }
    if (action === "checkout" && req.method === "POST") {
      const how = url.searchParams.get("metodo") === "pix" ? "pix" : "cartao";
      if (ipReady()) {
        try {
          // cartão: valor com a taxa repassada (cardFeePct) e só cartão; Pix (quando não há QR próprio): valor cheio e só Pix
          const base = amountOf(c, op);
          const amount = how === "cartao" && Number(c.cardFeePct) > 0 ? cardAmountOf(c, base) : base;
          const label = [c.desc || `Pagamento para ${s.issuer?.name || "Gustavo Elian"}`, opt?.label].filter(Boolean).join(" · ");
          const strict = Number(c.cardFeePct) > 0 || !!opt;
          const r = await ipCreateLink({ kind: "charge", id, amount, label, origin: url.origin, back: `/pagar/${id}`, customer: { name: c.name, phone: c.phone }, cardOnly: strict && how === "cartao", pixOnly: strict && how === "pix" });
          await charges().setJSON(id, { ...c, ...(opt ? { choice: { op: opt.id, label: opt.label, method: how, at: new Date().toISOString() } } : {}), checkoutAt: new Date().toISOString(), provider: "infinitepay" });
          return json({ url: r.url });
        } catch (x: any) { return fail(x.message || "Não foi possível iniciar o pagamento", 502); }
      }
      const key = Netlify.env.get("STRIPE_SECRET_KEY");
      if (!key) return fail("Pagamento com cartão ainda não configurado", 404);
      const amount = cardAmountOf(c, amountOf(c, op));
      await remember("cartao");
      const form = new URLSearchParams({
        mode: "payment",
        "line_items[0][quantity]": "1",
        "line_items[0][price_data][currency]": "brl",
        "line_items[0][price_data][unit_amount]": String(Math.round(amount * 100)),
        "line_items[0][price_data][product_data][name]": (c.desc || `Pagamento para ${s.issuer?.name || "Gustavo Elian"}`).slice(0, 250),
        success_url: `${url.origin}/pagar/${id}?pagamento=ok`,
        cancel_url: `${url.origin}/pagar/${id}?pagamento=cancelado`,
        "metadata[charge]": id,
        locale: "pt-BR",
      });
      if ((c.installments || 1) > 1) form.set("payment_method_options[card][installments][enabled]", "true");
      const r = await fetch("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" }, body: form });
      const data = await r.json();
      if (!r.ok) return fail(data?.error?.message || "Não foi possível iniciar o pagamento", 502);
      return json({ url: data.url });
    }
    return fail("Ação desconhecida", 404);
  }

  /* ---------- admin ---------- */
  if (!(await isAdmin(context))) return fail("Faça login", 401);
  if (!id) {
    if (req.method === "GET") {
      const { blobs } = await charges().list();
      const list = (await Promise.all(blobs.map((b) => charges().get(b.key, { type: "json" })))).filter(Boolean) as any[];
      return json(list.filter((c) => c.status !== "cancelada").sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)));
    }
    if (req.method === "POST") {
      const b = await req.json().catch(() => null);
      const amount = round2(Number(b?.amount));
      if (!(amount >= 1 && amount <= 500000)) return fail("Informe um valor entre R$ 1 e R$ 500 mil");
      const name = str(b?.name, 120);
      if (!name) return fail("Informe para quem é a cobrança");
      let nid = "";
      for (let i = 0; i < 5; i++) { const cand = shortCode(7); if (!(await charges().getMetadata(cand))) { nid = cand; break; } }
      const c = {
        id: nid, amount, name, phone: str(b?.phone, 30).replace(/\D/g, ""), desc: str(b?.desc, 160),
        slug: /^[a-z0-9-]{3,60}$/.test(b?.slug || "") ? b.slug : "",
        cardFeePct: Math.max(0, Math.min(15, Number(b?.cardFeePct) || 0)), installments: Math.max(1, Math.min(12, Number(b?.installments) || 1)),
        ogTitle: str(b?.ogTitle, 120),
        email: EMAIL_RE.test(str(b?.email, 160)) ? str(b?.email, 160).toLowerCase() : "",
        dueDate: DATE_RE.test(b?.dueDate || "") ? b.dueDate : "",
        reminders: b?.reminders !== false,
        reminderMode: b?.reminderMode === "vespera" ? "vespera" : "padrao",
        status: "aberta", createdAt: new Date().toISOString(),
        // opções de valor que o cliente escolhe na página (ex.: parcela × à vista); a primeira vira o valor de referência
        ...(Array.isArray(b?.options) && b.options.length ? { options: b.options.slice(0, 4).map((o: any, i: number) => ({ id: `o${i + 1}`, label: str(o?.label, 80), note: str(o?.note, 200), amount: round2(Number(o?.amount)), ...(Number(o?.next?.amount) >= 1 ? { next: { amount: round2(Number(o.next.amount)), desc: str(o.next.desc, 160) } } : {}) })).filter((o: any) => o.label && o.amount >= 1) } : {}),
      };
      await charges().setJSON(nid, c);
      return json(c, 201);
    }
    return fail("Método não permitido", 405);
  }
  if (!ID_RE.test(id)) return fail("Cobrança não encontrada", 404);
  const c: any = await charges().get(id, { type: "json" });
  if (!c) return fail("Cobrança não encontrada", 404);
  if (req.method === "GET") return json(c);
  if (url.pathname.endsWith("/logo")) {
    const P = store("previews"), k = `charge-logo/${id}`;
    if (req.method === "DELETE") { await P.delete(k); await charges().setJSON(id, { ...c, logoAt: null, updatedAt: new Date().toISOString() }); return json({ has: false }); }
    if (req.method !== "PUT") return json({ has: !!(await P.getMetadata(k)) });
    const buf = await req.arrayBuffer();
    if (!buf.byteLength || buf.byteLength > 1.5 * 1024 * 1024) return fail("Imagem vazia ou acima de 1,5 MB");
    if (!sniff(new Uint8Array(buf))) return fail("Use uma imagem PNG, JPG ou WebP");
    await P.set(k, buf);
    const at = new Date().toISOString();
    await charges().setJSON(id, { ...c, logoAt: at, updatedAt: at });
    return json({ has: true });
  }
  if (req.method === "POST" && url.pathname.endsWith("/lembrete")) {
    const b = await req.json().catch(() => ({}));
    const kind = ["antes", "hoje", "atraso"].includes(b?.kind) ? b.kind : undefined;
    const r = await sendReminder(id, kind, url.origin, b?.teste ? (await getSettings()).issuer?.email : undefined);
    return r.ok ? json(r) : fail(r.error || "Falha ao enviar", 502);
  }
  if (req.method === "PATCH") {
    const b = await req.json().catch(() => ({}));
    if (b.status == null) {
      // dados do lembrete: e-mail, vencimento e liga/desliga
      const next: any = { ...c, updatedAt: new Date().toISOString() };
      if (b.email !== undefined) { const e = str(b.email, 160).toLowerCase(); if (e && !EMAIL_RE.test(e)) return fail("E-mail inválido"); next.email = e; }
      if (b.dueDate !== undefined) { if (b.dueDate && !DATE_RE.test(b.dueDate)) return fail("Data inválida"); if (b.dueDate !== c.dueDate) next.reminderLog = {}; next.dueDate = b.dueDate || ""; }
      if (b.reminders !== undefined) next.reminders = !!b.reminders;
      if (b.reminderMode !== undefined) { const m = b.reminderMode === "vespera" ? "vespera" : "padrao"; if (m !== c.reminderMode) next.reminderLog = {}; next.reminderMode = m; }
      if (b.phone !== undefined) next.phone = str(b.phone, 30).replace(/\D/g, "");
      await charges().setJSON(id, next);
      return json(next);
    }
    if (b.status === "paga") {
      const method = ["pix", "cartao", "transferencia", "dinheiro", "outro"].includes(b.method) ? b.method : "pix";
      const base = amountOf(c, c.choice?.op);
      return json(await markChargePaid(id, { amount: method === "cartao" ? cardAmountOf(c, base) : base, method, note: str(b.note, 120) || "Confirmado no Studio" }));
    }
    if (b.status === "cancelada") { const n = { ...c, status: "cancelada", canceledAt: new Date().toISOString() }; await charges().setJSON(id, n); return json(n); }
    return fail("Alteração inválida");
  }
  return fail("Método não permitido", 405);
};

export const config: Config = { path: ["/api/charges", "/api/charges/:id", "/api/charges/:id/lembrete", "/api/charges/:id/logo", "/api/pagar/:id", "/api/pagar/:id/:action", "/api/cobranca/:id/card"] };
