// PDFs gerados no servidor: orçamento e contrato assinado (texto selecionável, links clicáveis, fontes TrueType).
import type { Config, Context } from "@netlify/functions";
import { PDFDocument, PDFName, PDFString, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { LTWaveBold, LTWaveLight, LTWaveMedium, LTWaveRegular, pdf_logo_on_white } from "../lib/assets.mts";
import { brl, fail, formatDoc, getQuote, getSettings, getState, isAdmin, priceOf, entryPctOf, quotes, sha256 } from "../lib/core.mts";
import catalog from "../../public/data/projects.json" with { type: "json" };
import { buildProposalPdf } from "../lib/proposal-pdf.mts";
import { DATE_LINE } from "../lib/contract.mts";
import { issuerSignaturePng } from "../lib/signature.mts";

const A4: [number, number] = [595.28, 841.89];
const M = 56; // margem
const C = { ink: rgb(0.18, 0.184, 0.2), soft: rgb(0.35, 0.365, 0.39), line: rgb(0.84, 0.86, 0.9), accent: rgb(0.184, 0.373, 0.816), ice: rgb(0.902, 0.941, 0.988) };

class Doc {
  doc!: PDFDocument; page!: PDFPage; y = 0; f: Record<string, PDFFont> = {}; logo: any; footer = ""; pages: PDFPage[] = [];
  static async create(footer: string) {
    const d = new Doc(); d.doc = await PDFDocument.create(); d.doc.registerFontkit(fontkit); d.footer = footer;
    const b = (s: string) => Buffer.from(s, "base64");
    d.f.light = await d.doc.embedFont(b(LTWaveLight), { subset: true });
    d.f.reg = await d.doc.embedFont(b(LTWaveRegular), { subset: true });
    d.f.med = await d.doc.embedFont(b(LTWaveMedium), { subset: true });
    d.f.bold = await d.doc.embedFont(b(LTWaveBold), { subset: true });
    d.logo = await d.doc.embedJpg(b(pdf_logo_on_white));
    d.newPage(); return d;
  }
  newPage() {
    this.page = this.doc.addPage(A4); this.pages.push(this.page); this.y = A4[1] - M;
    const w = 120, h = (w * this.logo.height) / this.logo.width;
    this.page.drawImage(this.logo, { x: M, y: A4[1] - 34 - h, width: w, height: h });
    this.y = A4[1] - 34 - h - 30;
  }
  ensure(h: number) { if (this.y - h < M + 30) this.newPage(); }
  wrap(text: string, font: PDFFont, size: number, width: number) {
    const lines: string[] = [];
    for (const para of String(text || "").split("\n")) {
      let line = "";
      // palavras mais largas que a coluna (links, códigos) são quebradas por caractere para não invadir a margem
      const words: string[] = [];
      for (const w of para.split(/\s+/)) {
        if (font.widthOfTextAtSize(w, size) <= width) { words.push(w); continue; }
        let part = "";
        for (const ch of w) { if (font.widthOfTextAtSize(part + ch, size) > width && part) { words.push(part); part = ch; } else part += ch; }
        if (part) words.push(part);
      }
      // regra editorial: equilibra as palavras entre as linhas (mesmo nº de linhas, larguras parecidas)
      { const m: string[] = []; for (const w of words) { if (m.length && /^(R\$|US\$|nº)$/.test(m[m.length - 1])) m[m.length - 1] += " " + w; else m.push(w); } words.splice(0, words.length, ...m); } // "R$" junto do valor
      const greedy = (w: number) => { const ls: string[] = []; let ln = ""; for (const word of words) { const t2 = ln ? ln + " " + word : word; if (font.widthOfTextAtSize(t2, size) > w && ln) { ls.push(ln); ln = word; } else ln = t2; } ls.push(ln); return ls; };
      let ls = greedy(width);
      if (ls.length > 1) {
        let lo = Math.max(...words.map((x) => font.widthOfTextAtSize(x, size))), hi = width;
        for (let k = 0; k < 14 && hi - lo > 0.5; k++) { const mid = (lo + hi) / 2; if (greedy(mid).length > ls.length) lo = mid; else hi = mid; }
        ls = greedy(hi);
      }
      void line; lines.push(...ls);
    }
    return lines;
  }
  text(t: string, o: { font?: string; size?: number; color?: any; x?: number; width?: number; gap?: number; lh?: number } = {}) {
    const font = this.f[o.font || "reg"], size = o.size || 10.5, x = o.x ?? M, width = o.width ?? A4[0] - M - x, lh = o.lh || size * 1.45;
    for (const line of this.wrap(t, font, size, width)) {
      this.ensure(lh);
      this.page.drawText(line, { x, y: this.y - size, size, font, color: o.color || C.ink });
      this.y -= lh;
    }
    this.y -= o.gap ?? 0;
  }
  label(t: string, gap = 8) { this.ensure(24); this.text(t.toUpperCase(), { font: "med", size: 8, color: C.accent, gap }); }
  rule(gap = 14) { this.ensure(gap); this.page.drawLine({ start: { x: M, y: this.y }, end: { x: A4[0] - M, y: this.y }, thickness: 0.6, color: C.line }); this.y -= gap; }
  right(t: string, y: number, font = "bold", size = 11, color = C.ink) {
    const f = this.f[font]; this.page.drawText(t, { x: A4[0] - M - f.widthOfTextAtSize(t, size), y, size, font: f, color });
  }
  link(t: string, url: string, o: { size?: number; font?: string } = {}) {
    const size = o.size || 10, font = this.f[o.font || "med"]; this.ensure(size * 1.6);
    const y = this.y - size, w = font.widthOfTextAtSize(t, size);
    this.page.drawText(t, { x: M, y, size, font, color: C.accent });
    const annot = this.doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [M, y - 2, M + w, y + size], Border: [0, 0, 0],
      A: { Type: "Action", S: "URI", URI: PDFString.of(url) } });
    const ref = this.doc.context.register(annot);
    const annots = this.page.node.lookup(PDFName.of("Annots")) as any;
    if (annots) annots.push(ref); else this.page.node.set(PDFName.of("Annots"), this.doc.context.obj([ref]));
    this.y -= size * 1.6;
  }
  async save() {
    const total = this.pages.length;
    this.pages.forEach((p, i) => {
      p.drawText(this.footer, { x: M, y: 28, size: 7.5, font: this.f.reg, color: C.soft });
      const n = `${i + 1}/${total}`; p.drawText(n, { x: A4[0] - M - this.f.reg.widthOfTextAtSize(n, 7.5), y: 28, size: 7.5, font: this.f.reg, color: C.soft });
    });
    return this.doc.save();
  }
}

/** Assinatura manuscrita com a linha de base do traço sobre a linha de assinatura (só as hastes descem além dela). */
const SIG_BASELINE = 0.284; // fração da altura da imagem, de baixo para cima, onde termina o corpo principal do traço
async function drawSignature(d: Doc, x: number, lineY: number, ih = 56) {
  const img = await d.doc.embedPng(Buffer.from(issuerSignaturePng, "base64"));
  const iw = (ih * img.width) / img.height;
  d.page.drawImage(img, { x, y: lineY - ih * SIG_BASELINE, width: iw, height: ih });
}
const fmtDate = (iso: string) => { try { return new Date(iso + (iso.length === 10 ? "T12:00:00" : "")).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }); } catch { return iso; } };
const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

async function quotePdf(q: any, s: any, st: any, origin: string) {
  const link = `${origin}/${q.slug}`;
  const d = await Doc.create(`${s.issuer.name} · ${s.issuer.doc} · ${s.issuer.email} · ${s.issuer.site}`);
  d.label(`Proposta · ${fmtDate(q.date)}`, 6);
  d.text(q.client?.name || "", { font: "bold", size: 30, lh: 34 });
  if (q.client?.company) d.text(q.client.company, { font: "light", size: 14, color: C.soft });
  d.y -= 6;
  if (q.title) d.text(q.title, { font: "med", size: 13, gap: 8 });
  if (q.intro) d.text(q.intro, { font: "light", size: 11, color: C.soft, gap: 6 });
  d.text(`Válida por ${q.validDays || 15} dias. Versão interativa: `, { size: 9, color: C.soft, lh: 12 });
  d.link(link.replace(/^https?:\/\//, ""), link, { size: 9 });
  d.y -= 10;

  d.label("Serviços orçados");
  (q.items || []).forEach((it: any, i: number) => {
    d.ensure(70); d.rule(12);
    const top = d.y;
    d.text(`${String(i + 1).padStart(2, "0")}  ${it.title}`, { font: "bold", size: 12.5, width: A4[0] - 2 * M - 120 });
    d.right((it.addon ? "+ " : "") + brl(it.price), top - 12.5, "bold", 12.5);
    if (it.deadline) d.right(`Prazo: ${it.deadline}`, top - 27, "reg", 8.5, C.soft);
    if (it.description) d.text(it.description, { font: "light", size: 10, color: C.soft, width: A4[0] - 2 * M - 120 });
    for (const del of it.deliverables || []) d.text(`•  ${del}`, { size: 9.5, x: M + 8 });
    if (it.deadline && d.y > top - 34) d.y = top - 34;
    d.y -= 4;
  });
  const sum = (q.items || []).reduce((t: number, i: any) => t + Number(i.price || 0), 0);
  d.rule(14);
  { const y = d.y - 12; d.page.drawText("Soma dos serviços avulsos", { x: M, y, size: 10.5, font: d.f.med, color: C.ink }); d.right(brl(sum), y, "bold", 12); d.y -= 28; }

  if ((q.packages || []).length) {
    d.y -= 6; d.label("Pacotes e condições");
    for (const p of q.packages) {
      const pr = priceOf(q, { packageId: p.id, extraIds: [] });
      d.ensure(78); d.rule(12);
      if (p.highlight) d.text(p.tag || "Maior economia", { font: "med", size: 8, color: C.accent, lh: 12 });
      d.text(p.name, { font: "bold", size: 12 });
      d.text(`De ${brl(pr.full)} por:`, { size: 9, color: C.soft, lh: 13 });
      d.text(entryPctOf(q, s) >= 100 ? `À vista: ${brl(pr.cash)} (pagamento único na aprovação)` : `À vista: ${brl(pr.cash)} (entrada de ${entryPctOf(q, s)}% e o restante na entrega)`, { font: "med", size: 10.5 });
      d.text(`Cartão: ${brl(pr.card)} em até ${pr.installments}x de ${brl(pr.card / pr.installments)}`, { font: "med", size: 10.5 });
      if (pr.full > pr.cash) d.text(`Economia à vista: ${brl(pr.full - pr.cash)}`, { size: 9, color: C.accent });
    }
    d.y -= 6;
  }
  if ((q.bonuses || []).length) {
    d.label("Bônus ao fechar");
    for (const b of q.bonuses) { d.text(`•  ${b.title}`, { font: "med", size: 10.5, lh: 14 }); if (b.text) d.text(b.text, { size: 9.5, color: C.soft, x: M + 12 }); }
    d.y -= 8;
  }
  if (q.notes) { d.label("Observações"); d.text(q.notes, { size: 9.5, color: C.soft, gap: 8 }); }

  const projs = (catalog as any).projects.filter((p: any) => (q.projectIds || []).includes(p.id));
  if (projs.length) {
    d.label("Trabalhos relacionados");
    for (const p of projs) {
      d.ensure(30);
      d.text(`${p.title} · ${p.kind}`, { font: "med", size: 10, lh: 13 });
      if (p.url) d.link(p.url.replace(/^https?:\/\//, ""), p.url, { size: 8.5, font: "reg" });
      else d.y -= 4;
    }
    d.y -= 6;
  }
  if (st.approvedAt) {
    d.label("Aprovação");
    d.text(`Aprovada por ${st.signer?.name} em ${fmtDateTime(st.approvedAt)}. Condição escolhida: ${st.paymentText}.`, { size: 10 });
  }
  d.ensure(80); d.y -= 10; d.rule(16);
  d.text("Fale comigo", { font: "bold", size: 14, lh: 20 });
  d.link(`WhatsApp ${s.issuer.whatsappLabel}`, `https://wa.me/${s.issuer.whatsapp}?text=${encodeURIComponent(`Olá, Gustavo! Sobre a proposta ${q.slug}`)}`);
  d.link(s.issuer.email, `mailto:${s.issuer.email}`);
  d.link(s.issuer.site, `https://${s.issuer.site}`);
  d.doc.setTitle(`Proposta ${q.client?.name || ""} · ${s.issuer.name}`); d.doc.setAuthor(s.issuer.name);
  return d.save();
}

// caixa de cantos arredondados (origem do svg no canto superior esquerdo)
function round(d: Doc, x: number, yTop: number, w: number, h: number, r: number, fill: any, stroke?: any) {
  const path = `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
  d.page.drawSvgPath(path, { x, y: yTop, color: fill, borderColor: stroke, borderWidth: stroke ? 0.6 : 0 });
}
function linkArea(d: Doc, x: number, y: number, w: number, h: number, url: string) {
  const annot = d.doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [x, y, x + w, y + h], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(url) } });
  const ref = d.doc.context.register(annot);
  const annots = d.page.node.lookup(PDFName.of("Annots")) as any;
  if (annots) annots.push(ref); else d.page.node.set(PDFName.of("Annots"), d.doc.context.obj([ref]));
}
// botão em pílula com link clicável; devolve a largura usada
function pill(d: Doc, x: number, yTop: number, label: string, url: string, dark = false) {
  const size = 9, f = d.f.med, tw = f.widthOfTextAtSize(label, size), w = tw + 40, h = 24, ink = dark ? rgb(1, 1, 1) : C.ink;
  round(d, x, yTop, w, h, 12, dark ? C.ink : rgb(1, 1, 1), dark ? undefined : C.line);
  d.page.drawText(label, { x: x + 14, y: yTop - 15.5, size, font: f, color: ink });
  // seta ↗ desenhada (a fonte não tem o glifo)
  d.page.drawSvgPath("M0 7L7 0M2 0H7V5", { x: x + 14 + tw + 6, y: yTop - 8.5, borderColor: ink, borderWidth: 1.1 });
  linkArea(d, x, yTop - h, w, h, url);
  return w;
}

export async function contractPdf(q: any, s: any, st: any, origin: string) {
  const code = String(st.contractHash || "").slice(0, 16);
  const num = st.contractNumber || q.slug;
  const d = await Doc.create(`Contrato nº ${num} · verificação ${code} · ${s.issuer.site}`);
  const W = A4[0] - 2 * M;
  const links = { painel: `${origin}/acompanhar`, acervo: `${origin}/acompanhar#acervo`, proposta: `${origin}/${q.slug}`, contato: `https://wa.me/${s.issuer.whatsapp}?text=${encodeURIComponent(`Olá, Gustavo! Sobre o contrato ${q.slug}`)}` };

  // número do contrato no topo, alinhado ao logo
  d.right(`Contrato nº ${num}`, A4[1] - 50, "med", 8.5, C.soft);
  d.label("Contrato de prestação de serviços", 6);
  const who = st.signer?.name || q.client?.name || q.client?.company || "";
  d.text(who, { font: "bold", size: 24, lh: 30 });
  const sub = [q.client?.company && q.client.company !== who ? q.client.company : "", q.title].filter(Boolean).join(" · ");
  if (sub) d.text(sub, { font: "light", size: 13, color: C.soft, gap: 14 });

  d.y -= 6;

  // corpo: títulos de cláusula destacados, parágrafos com respiro
  const lines = String(st.contractText || "").split("\n").filter((l, i) => !(i === 0 && /^CONTRATO DE/i.test(l)));
  for (const line of lines) {
    const t = line.trim();
    if (!t) { d.y -= 4; continue; }
    if (/^\d{1,2}\. [A-ZÀ-Ú][A-ZÀ-Ú ,º.\/0-9-]{3,}( \([^)]*\))?$/.test(t) && t.replace(/\([^)]*\)/g, "") === t.replace(/\([^)]*\)/g, "").toUpperCase()) {
      d.ensure(40); d.y -= 8;
      d.text(t, { font: "med", size: 10.5, color: C.accent, lh: 16, gap: 2 });
    } else if (/^(CONTRATANTE|CONTRATADO):/.test(t)) {
      const [k, ...v] = t.split(":");
      d.text(k, { font: "med", size: 8, color: C.soft, lh: 11 });
      d.text(v.join(":").trim(), { size: 10, lh: 14.5, gap: 6 });
    } else if (DATE_LINE.test(t)) {
      // local e data do fecho, à direita da página (o texto assinado não muda)
      d.y -= 10; d.ensure(20); d.right(t, d.y - 10.5, "reg", 10.5); d.y -= 20;
    } else d.text(t, { size: 9.8, lh: 14.6, gap: 3 });
  }

  // assinaturas lado a lado
  d.y -= 16; d.ensure(170); d.rule(18);
  d.label("Assinaturas", 12);
  const sy = d.y, half = (W - 24) / 2;
  if (st.signatureImage) {
    const raw = Buffer.from(st.signatureImage.split(",")[1], "base64");
    const img = st.signatureImage.startsWith("data:image/jpeg") ? await d.doc.embedJpg(raw) : await d.doc.embedPng(raw);
    const ih = Math.min(52, (Math.min(170, half) * img.height) / img.width), iw = Math.min(170, (ih * img.width) / img.height);
    d.page.drawImage(img, { x: M, y: sy - 8 - ih, width: iw, height: ih });
  }
  const sig = (x: number, name: string, role: string, note: string) => {
    d.page.drawLine({ start: { x, y: sy - 66 }, end: { x: x + half, y: sy - 66 }, thickness: 0.6, color: C.ink });
    d.page.drawText(name, { x, y: sy - 90, size: 10, font: d.f.med, color: C.ink });
    d.page.drawText(role, { x, y: sy - 103, size: 8, font: d.f.reg, color: C.soft });
    note.split("\n").forEach((ln, i) => d.page.drawText(ln, { x, y: sy - 115 - i * 11, size: 7.5, font: d.f.reg, color: C.soft }));
  };
  const g = st.signing?.mode === "google"; // assinatura das partes pelo eSignature do Google: bloco em branco para os campos do Google
  // CONTRATANTE: no modo Google a assinatura é feita pelo eSignature (campo em branco); CONTRATADO: assinatura do sistema, sempre já aposta
  sig(M, st.signer?.name || "", `CONTRATANTE · ${st.signer?.doc || ""}`, g ? "Assinatura eletrônica pelo Google" : `Assinado eletronicamente em ${fmtDateTime(st.approvedAt)}`);
  await drawSignature(d, M + half + 24, sy - 66);
  const when = g ? String(st.signing?.issuerSignedAt || st.approvedAt) : String(q.createdAt || st.approvedAt);
  const raw = (await sha256(`${st.contractHash}|CONTRATADO|${s.issuer.doc}|${when}`)).slice(0, 12).toUpperCase();
  const sigCode = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
  sig(M + half + 24, s.issuer.name, `CONTRATADO · ${s.issuer.doc}`, g ? `Assinado pelo sistema em ${fmtDateTime(when)}\nCódigo de verificação ${sigCode}` : `Ao emitir a proposta em ${fmtDate(String(q.createdAt || st.approvedAt).slice(0, 10))}`);
  d.y = sy - 138;

  // cartão-resumo com os atalhos clicáveis, depois das assinaturas e antes do registro de aceite
  d.ensure(104 + 40); d.y -= 8;
  const top = d.y, h = 104;
  round(d, M, top, W, h, 14, C.ice);
  const col = (i: number, k: string, v: string) => {
    const x = M + 18 + i * ((W - 36) / 3);
    d.page.drawText(k.toUpperCase(), { x, y: top - 24, size: 7.5, font: d.f.med, color: C.accent });
    d.page.drawText(v, { x, y: top - 40, size: 11, font: d.f.bold, color: C.ink });
  };
  col(0, "Valor", brl(Number(st.total || 0)));
  col(1, g ? "Aprovado em" : "Assinado em", fmtDate(String(st.approvedAt).slice(0, 10)));
  col(2, "Contratante", String(st.signer?.name || q.client?.name || "").split(" ").slice(0, 2).join(" "));
  let px = M + 18;
  px += pill(d, px, top - 62, "Acompanhar a demanda", links.painel, true) + 8;
  px += pill(d, px, top - 62, "Acervo de materiais", links.acervo) + 8;
  px += pill(d, px, top - 62, "Proposta online", links.proposta) + 8;
  if (px + d.f.med.widthOfTextAtSize("WhatsApp", 9) + 40 <= M + W - 12) pill(d, px, top - 62, "WhatsApp", links.contato);
  d.y = top - h - 22;

  // trilha de auditoria em duas colunas
  d.ensure(200); d.rule(16);
  d.label(g ? "Registro da aprovação da proposta (Lei 14.063/2020)" : "Registro de aceite eletrônico (Lei 14.063/2020)", 10);
  const rows: [string, string][] = [
    ["Nome", st.signer?.name], ["CPF/CNPJ", st.signer?.doc], ["E-mail", st.signer?.email], ["WhatsApp", st.signer?.phone || "—"],
    ["Endereço", st.signer?.address || "—"], [g ? "Aprovada em" : "Data e hora", fmtDateTime(st.approvedAt) + " (Brasília)"],
    ["Endereço IP", (st.signer?.ip || "—") + (st.signer?.city ? ` · ${st.signer.city}` : "")], ["Proposta", `${origin}/${q.slug}`],
    g ? ["Assinatura das partes", `Contratado: assinatura do sistema, código ${sigCode}, sobre o código de integridade deste texto. Contratante: serviço de assinatura eletrônica do Google, com trilha de auditoria anexa.`] : ["E-mail confirmado por código", st.signer?.emailVerifiedAt ? `Sim · ${fmtDateTime(st.signer.emailVerifiedAt)}` : "Não"],
  ];
  for (let i = 0; i < rows.length; i += 2) {
    d.ensure(44); const y0 = d.y; let used = 1;
    for (const [j, [k, v]] of [rows[i], rows[i + 1]].filter(Boolean).entries()) {
      const x = M + j * (half + 24);
      d.page.drawText(k, { x, y: y0 - 8, size: 7.5, font: d.f.med, color: C.soft });
      const vl = d.wrap(String(v || "—"), d.f.reg, 9, half).slice(0, 3); used = Math.max(used, vl.length);
      vl.forEach((ln: string, n: number) => d.page.drawText(ln, { x, y: y0 - 21 - n * 11.5, size: 9, font: d.f.reg, color: C.ink }));
    }
    d.y = y0 - 20 - used * 11.5;
  }
  const am: any[] = st.amendments || [];
  d.text(am.length ? "Condição de pagamento original" : "Condição de pagamento", { font: "med", size: 7.5, color: C.soft, lh: 11 });
  d.text(am.length ? am[0].prev.text || "—" : st.paymentText || "—", { size: 9, lh: 12.5, gap: 6 });
  d.text("Navegador", { font: "med", size: 7.5, color: C.soft, lh: 11 });
  d.text(String(st.signer?.userAgent || "—").slice(0, 150), { size: 8, color: C.soft, lh: 11, gap: 6 });
  d.ensure(40);
  d.text("Código de integridade do texto aceito (SHA-256)", { font: "med", size: 7.5, color: C.soft, lh: 11 });
  d.text(st.contractHash || "—", { size: 8.5, lh: 12, gap: 14 });

  // aditivos: condições de pagamento combinadas depois da assinatura, encadeadas ao código de integridade do contrato
  if (am.length) {
    d.ensure(120); d.rule(16);
    d.label("Aditivos de condição de pagamento", 10);
    d.text("O texto acima permanece como foi assinado. Os aditivos abaixo registram o que as partes combinaram depois, em ordem, cada um ligado ao código do anterior.", { size: 8.5, color: C.soft, lh: 12, gap: 8 });
    for (const a of am) {
      d.ensure(110);
      d.text(`Aditivo ${a.n} · ${fmtDateTime(a.at)} (Brasília) · combinado por ${a.channel}`, { font: "med", size: 9.5, lh: 13 });
      d.text(`Motivo: ${a.reason}`, { size: 9, lh: 12.5 });
      d.text(`De: ${a.prev.text || "—"} (${brl(a.prev.total)})`, { size: 9, lh: 12.5, color: C.soft });
      d.text(`Para: ${a.next.text} (${brl(a.next.total)})`, { size: 9, lh: 12.5 });
      d.text(`Código do aditivo (SHA-256): ${a.hash}`, { size: 7.5, color: C.soft, lh: 10.5, gap: 10 });
    }
  }

  d.doc.setTitle(`Contrato ${q.client?.company || q.client?.name || ""} · ${s.issuer.name}`); d.doc.setAuthor(s.issuer.name);
  d.doc.setSubject(`Contrato vinculado à proposta ${q.slug}`);
  return d.save();
}

/* ---------- Documentos derivados do contrato, no mesmo layout (logo, LT Wave, cabeçalho com nº do contrato, rodapé com verificação) ---------- */
const CHANNEL: Record<string, string> = { whatsapp: "WhatsApp", email: "e-mail", presencial: "pessoalmente", telefone: "telefone" };
const METHOD_LABEL: Record<string, string> = { pix: "Pix", cartao: "cartão de crédito", transferencia: "transferência", dinheiro: "dinheiro", boleto: "boleto", outro: "outro meio" };
async function header(title: string, q: any, s: any, st: any, footerCode: string) {
  const num = st.contractNumber || q.slug;
  const d = await Doc.create(`${title} · Contrato nº ${num} · verificação ${footerCode} · ${s.issuer.site}`);
  d.right(`Contrato nº ${num}`, A4[1] - 50, "med", 8.5, C.soft);
  return d;
}
function kv(d: Doc, rows: [string, string][]) {
  const W = A4[0] - 2 * M, half = (W - 24) / 2;
  for (let i = 0; i < rows.length; i += 2) {
    d.ensure(44); const y0 = d.y; let used = 1;
    for (const [j, [k, v]] of [rows[i], rows[i + 1]].filter(Boolean).entries()) {
      const x = M + j * (half + 24);
      d.page.drawText(k, { x, y: y0 - 8, size: 7.5, font: d.f.med, color: C.soft });
      const vl = d.wrap(String(v || "—"), d.f.reg, 9, half).slice(0, 4); used = Math.max(used, vl.length);
      vl.forEach((ln: string, n: number) => d.page.drawText(ln, { x, y: y0 - 21 - n * 11.5, size: 9, font: d.f.reg, color: C.ink }));
    }
    d.y = y0 - 20 - used * 11.5;
  }
}
function summary(d: Doc, cols: [string, string][]) {
  const W = A4[0] - 2 * M; d.ensure(80); const top = d.y, h = 64;
  round(d, M, top, W, h, 14, C.ice);
  cols.slice(0, 3).forEach(([k, v], i) => {
    const x = M + 18 + i * ((W - 36) / 3);
    d.page.drawText(k.toUpperCase(), { x, y: top - 24, size: 7.5, font: d.f.med, color: C.accent });
    d.page.drawText(d.wrap(v, d.f.bold, 11, (W - 36) / 3 - 10)[0] || "", { x, y: top - 40, size: 11, font: d.f.bold, color: C.ink });
  });
  d.y = top - h - 22;
}
function parties(d: Doc, q: any, s: any, st: any) {
  kv(d, [["Contratante", `${st.signer?.name || q.client?.name || ""}${st.signer?.doc ? " · " + formatDoc(st.signer.doc) : ""}`], ["Contratado", `${s.issuer.name} · ${s.issuer.doc}`]]);
}

/** Aditivo nº N ao contrato: documento próprio, encadeado ao código do contrato e ao aditivo anterior. */
export async function aditivoPdf(q: any, s: any, st: any, n: number, origin: string) {
  const a = (st.amendments || []).find((x: any) => Number(x.n) === Number(n));
  if (!a) throw new Error("Aditivo não encontrado");
  const d = await header(`Aditivo ${a.n}`, q, s, st, String(a.hash).slice(0, 16));
  d.label(`Aditivo ${a.n} ao contrato de prestação de serviços`, 6);
  d.text(q.client?.name || q.client?.company || "", { font: "bold", size: 24, lh: 30 });
  d.text([q.client?.company && q.client.company !== q.client?.name ? q.client.company : "", q.title].filter(Boolean).join(" · "), { font: "light", size: 13, color: C.soft, gap: 16 });
  summary(d, [["Aditivo", `nº ${a.n}`], ["Combinado em", fmtDate(String(a.at).slice(0, 10))], ["Novo total", brl(Number(a.next?.total || 0))]]);
  d.label("Partes", 8); parties(d, q, s, st);
  d.y -= 6; d.rule(16); d.label("Condição de pagamento", 8);
  d.text("Condição anterior", { font: "med", size: 8, color: C.soft, lh: 11 });
  d.text(`${a.prev?.text || "—"} (${brl(Number(a.prev?.total || 0))})`, { size: 10, lh: 14.5, gap: 8 });
  d.text("Nova condição", { font: "med", size: 8, color: C.soft, lh: 11 });
  d.text(`${a.next?.text || "—"} (${brl(Number(a.next?.total || 0))})`, { font: "med", size: 10.5, lh: 15, gap: 8 });
  d.text("Motivo", { font: "med", size: 8, color: C.soft, lh: 11 });
  d.text(a.reason || "—", { size: 10, lh: 14.5, gap: 10 });
  d.text(`Este aditivo registra o que as partes combinaram por ${CHANNEL[a.channel] || a.channel} em ${fmtDateTime(a.at)} (Brasília). As demais cláusulas do contrato nº ${st.contractNumber || q.slug} permanecem como foram assinadas.`, { size: 9.8, lh: 14.6, gap: 14 });
  d.ensure(120); d.rule(16); d.label("Registro e integridade", 10);
  kv(d, [["Código do aditivo (SHA-256)", a.hash], ["Ligado a (contrato ou aditivo anterior)", a.prevHash || st.contractHash || "—"], ["Contrato", `nº ${st.contractNumber || q.slug}`], ["Proposta", `${origin}/${q.slug}`]]);
  d.doc.setTitle(`Aditivo ${a.n} · Contrato ${st.contractNumber || q.slug}`); d.doc.setAuthor(s.issuer.name);
  return d.save();
}

/** Recibo de um pagamento registrado (manual ou pela InfinitePay). */
export async function reciboPdf(q: any, s: any, st: any, pid: string, origin: string) {
  const pays: any[] = st.payments || [];
  const idx = pays.findIndex((p) => p.id === pid);
  if (idx < 0) throw new Error("Pagamento não encontrado");
  const p = pays[idx];
  const paidUntil = pays.slice(0, idx + 1).reduce((t, x) => t + Number(x.amount || 0), 0);
  const rest = Math.max(0, Number(st.total || 0) - paidUntil);
  const d = await header("Recibo", q, s, st, String(p.id).slice(0, 16));
  d.label("Recibo de pagamento", 6);
  d.text(brl(Number(p.amount || 0)), { font: "bold", size: 30, lh: 36 });
  d.text(q.title || "", { font: "light", size: 13, color: C.soft, gap: 16 });
  summary(d, [["Pago em", fmtDate(String(p.date || p.at).slice(0, 10))], ["Forma", (METHOD_LABEL[p.method] || p.method || "—") + (p.note && /\d+x/.test(p.note) ? ` · ${p.note.match(/\d+x/)[0]}` : "")], ["Saldo", rest > 0.009 ? brl(rest) : "Quitado"]]);
  d.text(`Recebi de ${st.signer?.name || q.client?.name || ""}${st.signer?.doc ? `, ${formatDoc(st.signer.doc)}` : ""}, a importância de ${brl(Number(p.amount || 0))}, referente a ${q.title || "prestação de serviços"}, conforme o contrato nº ${st.contractNumber || q.slug}.`, { size: 10.5, lh: 15.5, gap: 14 });
  d.label("Partes", 8); parties(d, q, s, st);
  d.y -= 6; d.rule(16); d.label("Situação do contrato", 8);
  kv(d, [["Valor do contrato", brl(Number(st.total || 0))], ["Total pago até este recibo", brl(paidUntil)], ["Saldo", rest > 0.009 ? brl(rest) : "Contrato quitado"], ["Código do lançamento", p.id]]);
  d.ensure(150); d.y -= 10;
  d.right(`${s.issuer.city || "Montes Claros"}, ${fmtDate(String(p.date || p.at).slice(0, 10))}`, d.y - 10.5, "reg", 10.5); d.y -= 30;
  { const sy = d.y, half = (A4[0] - 2 * M - 24) / 2;
    await drawSignature(d, M, sy - 66);
    d.page.drawLine({ start: { x: M, y: sy - 66 }, end: { x: M + half, y: sy - 66 }, thickness: 0.6, color: C.ink });
    d.page.drawText(s.issuer.name, { x: M, y: sy - 90, size: 10, font: d.f.med, color: C.ink });
    d.page.drawText(`Recebedor · ${s.issuer.doc}`, { x: M, y: sy - 103, size: 8, font: d.f.reg, color: C.soft });
    d.y = sy - 120; }
  d.doc.setTitle(`Recibo ${brl(Number(p.amount || 0))} · Contrato ${st.contractNumber || q.slug}`); d.doc.setAuthor(s.issuer.name);
  return d.save();
}

/** Certificado de autoria e cessão de direitos (o mesmo texto e código de integridade da página de verificação). */
export async function certificadoPdf(q: any, s: any, st: any, origin: string) {
  const dl = st.delivery, c = dl?.certificate;
  if (!c) throw new Error("Certificado ainda não emitido");
  const d = await header(`Certificado ${c.code}`, q, s, st, String(c.hash).slice(0, 16));
  d.label("Certificado de autoria e cessão de direitos patrimoniais", 6);
  d.text(`Certificado nº ${c.code}`, { font: "bold", size: 24, lh: 30 });
  d.text(q.title || "", { font: "light", size: 13, color: C.soft, gap: 16 });
  summary(d, [["Cessionário", String(dl.holder?.name || "").split(" ").slice(0, 2).join(" ")], ["Emitido em", fmtDate(String(c.at).slice(0, 10))], ["Contrato", `nº ${st.contractNumber || q.slug}`]]);
  d.text(c.text, { size: 10.5, lh: 15.5, gap: 14 });
  d.label("Partes", 8);
  kv(d, [["Autor e cedente", `${s.issuer.name} · ${s.issuer.doc}`], ["Cessionário", [dl.holder?.name, dl.holder?.doc, dl.holder?.company].filter(Boolean).join(" · ")]]);
  if ((dl.items || []).length) { d.text("Obras", { font: "med", size: 7.5, color: C.soft, lh: 11 }); d.text(dl.items.join("; "), { size: 9.5, lh: 13.5, gap: 8 }); }
  if ((dl.files || []).length) {
    d.ensure(80); d.rule(16); d.label("Arquivos entregues e códigos de integridade (SHA-256)", 8);
    for (const f of dl.files) { d.ensure(30); d.text(f.name, { font: "med", size: 9.5, lh: 13 }); d.text(f.hash || "—", { size: 7.5, color: C.soft, lh: 10.5, gap: 5 }); }
  }
  d.ensure(150); d.rule(16);
  const sy = d.y;
  await drawSignature(d, M, sy - 66);
  const half = (A4[0] - 2 * M - 24) / 2;
  d.page.drawLine({ start: { x: M, y: sy - 66 }, end: { x: M + half, y: sy - 66 }, thickness: 0.6, color: C.ink });
  d.page.drawText(s.issuer.name, { x: M, y: sy - 90, size: 10, font: d.f.med, color: C.ink });
  d.page.drawText("Autor e cedente", { x: M, y: sy - 103, size: 8, font: d.f.reg, color: C.soft });
  d.y = sy - 122;
  d.text("Código de integridade do certificado (SHA-256)", { font: "med", size: 7.5, color: C.soft, lh: 11 });
  d.text(c.hash, { size: 8.5, lh: 12, gap: 8 });
  d.link(`Verificar autenticidade: ${origin}/certificado?c=${c.code}`, `${origin}/certificado?c=${c.code}`, { size: 9 });
  d.doc.setTitle(`Certificado ${c.code} · ${q.title || ""}`); d.doc.setAuthor(s.issuer.name);
  return d.save();
}

export default async (req: Request, context: Context) => {
  const { slug, kind } = context.params;
  const q = await getQuote(slug);
  if (!q || (!q.published && !(await isAdmin(context)))) return fail("Proposta não encontrada", 404);
  const s = await getSettings();
  const st = await getState(slug);
  const origin = new URL(req.url).origin;
  let bytes: Uint8Array, name: string;
  if (kind === "contrato") {
    if (!st.approvedAt || !st.contractText) return fail("Contrato disponível após a aprovação", 404);
    // assinado pelo Google: entrega o PDF assinado (com a trilha de auditoria e o certificado do Google)
    if (st.signing?.signedFileId) {
      const { files } = await import("../lib/core.mts");
      const buf = await files().get(`${q.slug}/${st.signing.signedFileId}`, { type: "arrayBuffer" });
      if (buf) return new Response(buf as ArrayBuffer, { headers: { "content-type": "application/pdf", "content-disposition": `${new URL(req.url).searchParams.has("download") ? "attachment" : "inline"}; filename="Contrato-assinado-${q.slug}.pdf"`, "cache-control": "no-store" } });
    }
    bytes = await contractPdf(q, s, st, origin); name = `Contrato-${q.slug}.pdf`;
  } else if (/^aditivo-\d+$/.test(kind)) {
    try { bytes = await aditivoPdf(q, s, st, Number(kind.split("-")[1]), origin); } catch (x: any) { return fail(x.message, 404); }
    name = `Aditivo-${kind.split("-")[1]}-${st.contractNumber || q.slug}.pdf`;
  } else if (/^recibo-[\w-]+$/.test(kind)) {
    try { bytes = await reciboPdf(q, s, st, kind.slice(7), origin); } catch (x: any) { return fail(x.message, 404); }
    name = `Recibo-${st.contractNumber || q.slug}-${kind.slice(7, 15)}.pdf`;
  } else if (kind === "certificado") {
    try { bytes = await certificadoPdf(q, s, st, origin); } catch (x: any) { return fail(x.message, 404); }
    name = `Certificado-${st.delivery.certificate.code}.pdf`;
  } else {
    // PDF pré-gerado (o plano do Worker tem pouco tempo de CPU para montar o PDF inteiro): vale enquanto a proposta não mudar
    const meta: any = await quotes().get(`pdfcache/${q.slug}.json`, { type: "json" }).catch(() => null);
    if (meta && meta.updatedAt === q.updatedAt && !st.approvedAt) {
      const buf = await quotes().get(`pdfcache/${q.slug}.pdf`, { type: "arrayBuffer" }).catch(() => null);
      if (buf) return new Response(buf as ArrayBuffer, { headers: { "content-type": "application/pdf", "cache-control": "no-store", "content-disposition": `${new URL(req.url).searchParams.has("download") ? "attachment" : "inline"}; filename="Orcamento-${q.slug}.pdf"` } });
    }
    const { loadPdfImages } = await import("../lib/assets.mts");
    await loadPdfImages(origin);
    const projs = (catalog as any).projects.filter((p: any) => (q.projectIds || []).includes(p.id)).map((p: any) => (p.case ? { ...p, url: `${origin}/projetos/${p.id}` } : p));
    const withImg = await Promise.all(projs.slice(0, 4).map(async (p: any) => {
      if (!p.cover) return p;
      try { const r = await fetch(`${origin}/${p.cover}`); if (!r.ok) return p; return { ...p, _bytes: new Uint8Array(await r.arrayBuffer()), _type: p.cover.endsWith(".png") ? "png" : "jpg" }; }
      catch { return p; }
    }));
    bytes = await buildProposalPdf(q, s, st, origin, withImg); name = `Orcamento-${q.slug}.pdf`;
  }
  return new Response(bytes, { headers: { "content-type": "application/pdf", "content-disposition": `${new URL(req.url).searchParams.has("download") ? "attachment" : "inline"}; filename="${name}"`, "cache-control": "no-store" } });
};

export const config: Config = { path: "/api/pdf/:slug/:kind" };
