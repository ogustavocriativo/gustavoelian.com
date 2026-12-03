// Lembretes de parcela por e-mail (cobranças por link, /pagar/<id>).
// Regra: cobrança em aberto, com e-mail do cliente, data de vencimento e lembretes ligados recebe até 3 e-mails,
// cada um uma única vez: 3 dias antes ("prestes a vencer"), no dia ("vence hoje") e 3 dias depois ("venceu").
// O e-mail usa o layout da identidade (email.mts) com o mesmo cartão da prévia do link no WhatsApp, título com "Ei".
import { charges } from "./charges.mts";
import { googleReady, sendMail } from "./google.mts";

export type ReminderKind = "antes" | "hoje" | "atraso";
export const DAYS_BEFORE = 3, DAYS_AFTER = 3;

export const TITLES: Record<ReminderKind | "oi", string> = {
  oi: "Oi, sua parcela está prestes a vencer",
  antes: "Ei, sua parcela está prestes a vencer",
  hoje: "Ei, sua parcela vence hoje",
  atraso: "Ei, sua parcela venceu",
};

const esc = (s: any) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));
const brl = (v: number) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const first = (n: any) => String(n || "").trim().split(/\s+/)[0] || "";
/** Hoje no fuso de Brasília (AAAA-MM-DD). */
export const todayBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso: string, d: number) => new Date(Date.parse(iso + "T12:00:00Z") + d * 864e5).toISOString().slice(0, 10);
const dateLong = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });

/** Hora atual em Brasília (0–23). */
export const hourBR = () => new Date(Date.now() - 3 * 3600e3).getUTCHours();

/** Qual lembrete cabe hoje para esta cobrança (ou nenhum).
 *  Modo "vespera": um e-mail na véspera do vencimento, às 20h, e outro 3 dias depois se ainda estiver em aberto. */
export function dueKind(c: any, today = todayBR(), hora = hourBR()): ReminderKind | null {
  if (!c || c.status !== "aberta" || !c.email || !/^\d{4}-\d{2}-\d{2}$/.test(c.dueDate || "") || c.reminders === false) return null;
  const sent = c.reminderLog || {};
  if (c.reminderMode === "vespera") {
    if (today >= addDays(c.dueDate, DAYS_AFTER)) return sent.atraso || hora < 9 ? null : "atraso";
    if (today === addDays(c.dueDate, -1) && hora >= 20) return sent.antes ? null : "antes";
    return null;
  }
  if (hora >= 20) return null; // o envio das 20h é só para as cobranças em modo véspera
  if (today >= addDays(c.dueDate, DAYS_AFTER)) return sent.atraso ? null : "atraso";
  if (today === c.dueDate) return sent.hoje ? null : "hoje";
  if (today >= addDays(c.dueDate, -DAYS_BEFORE) && today < c.dueDate) return sent.antes || sent.hoje ? null : "antes";
  return null;
}

/** Monta o e-mail do lembrete. */
export function reminderMail(c: any, kind: ReminderKind, origin = "https://gustavoelian.com") {
  const link = `${origin}/pagar/${c.id}`;
  const card = `${origin}/api/cobranca/${c.id}/card?t=${kind}&v=${encodeURIComponent((c.logoAt || c.updatedAt || c.createdAt || "").slice(0, 19))}`;
  const name = first(c.name);
  const when = kind === "antes" ? (c.reminderMode === "vespera" ? `vence amanhã, ${dateLong(c.dueDate)}` : `vence em ${dateLong(c.dueDate)}`) : kind === "hoje" ? "vence hoje" : `venceu em ${dateLong(c.dueDate)}`;
  const opts: any[] = Array.isArray(c.options) && c.options.length ? c.options : [];
  const values = opts.length
    ? `<ul>${opts.map((o) => `<li><b>${esc(o.label)}:</b> ${brl(o.amount)}${o.note ? ` · ${esc(o.note)}` : ""}</li>`).join("")}</ul>`
    : `<p><b>Valor:</b> ${brl(c.amount)}</p>`;
  const html = [
    `<a href="${esc(link)}" style="display:block;margin:0 0 22px;border-radius:20px;overflow:hidden;text-decoration:none"><img src="${esc(card)}" width="512" alt="${esc(TITLES[kind])}" style="display:block;width:100%;height:auto;border:0;border-radius:20px"></a>`,
    `<p>Olá${name ? ", " + esc(name) : ""}!</p>`,
    `<p>Passando para lembrar que a parcela${c.desc ? ` de ${esc(c.desc)}` : ""} ${when}.${kind === "atraso" ? " Se já pagou, desconsidere este e-mail." : ""}</p>`,
    values,
    `<p style="background:#F4F4F5">Pix sem taxa, cai na hora. No cartão de crédito, a taxa da operadora é somada ao valor. O comprovante chega no seu e-mail assim que o pagamento é confirmado.</p>`,
    `<p style="margin-top:22px">Um abraço,<br><b>Gustavo Elian</b></p>`,
  ].join("");
  return {
    subject: TITLES[kind] + (c.desc ? ` · ${c.desc}` : ""),
    // o "Ei, ..." já está no cartão (e no assunto): o título do e-mail diz a data, sem repetir a frase
    title: kind === "antes" ? (c.reminderMode === "vespera" ? `Vence amanhã, ${dateLong(c.dueDate)}` : `Vence em ${dateLong(c.dueDate)}`) : kind === "hoje" ? "Vence hoje" : `Venceu em ${dateLong(c.dueDate)}`,
    eyebrow: "Lembrete de pagamento",
    html,
    button: { href: link, label: "Pagar agora" },
  };
}

/** Envia um lembrete agora e registra (manual pelo Studio ou automático). */
export async function sendReminder(id: string, kind?: ReminderKind, origin = "https://gustavoelian.com", to?: string) {
  const c: any = await charges().get(id, { type: "json" });
  if (!c) return { ok: false, error: "Cobrança não encontrada" };
  if (!googleReady()) return { ok: false, error: "Envio de e-mail ainda não configurado (ligação com o Google)" };
  const k = kind || dueKind(c) || "antes";
  const dest = to || c.email;
  if (!dest) return { ok: false, error: "Cadastre o e-mail do cliente nesta cobrança" };
  const r: any = await sendMail(dest, reminderMail(c, k, origin));
  if (!r?.ok) return { ok: false, error: r?.error || "Falha ao enviar" };
  if (!to) await charges().setJSON(id, { ...c, reminderLog: { ...(c.reminderLog || {}), [k]: new Date().toISOString() } });
  return { ok: true, kind: k, to: dest };
}

/** Rotina diária (cron): manda os lembretes do dia. */
export async function sendDueReminders(origin = "https://gustavoelian.com") {
  if (!googleReady()) return { skipped: "google" };
  const { blobs } = await charges().list();
  const sent: string[] = [], failed: string[] = [];
  for (const b of blobs) {
    const c: any = await charges().get(b.key, { type: "json" }).catch(() => null);
    const k = dueKind(c);
    if (!k) continue;
    const r = await sendReminder(c.id, k, origin);
    (r.ok ? sent : failed).push(`${c.id}:${k}`);
  }
  if (sent.length) {
    try { const { notifyOwner } = await import("./signing.mts");
      await notifyOwner(`Lembretes de parcela enviados (${sent.length})`, sent.map((s) => s.replace(":", " · ")), { href: "https://gustavoelian.com/app/#/financeiro", label: "Abrir o Financeiro" }); } catch {}
  }
  return { sent, failed };
}
