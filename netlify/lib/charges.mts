// Cobranças avulsas: armazenamento e baixa (usado pela function de cobranças e pelo webhook do Stripe).
import { addEvent, getState, patchState, store } from "./core.mts";

export const charges = () => store("charges");
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const cardAmountOf = (c: any, amount?: number) => round2(Number(amount ?? c.amount) * (1 + Number(c.cardFeePct || 0) / 100));
/** Opção escolhida pelo cliente (cobranças com mais de um valor, ex.: parcela × à vista). Sem opções, vale o valor único. */
export const optionOf = (c: any, op?: string) => (Array.isArray(c.options) && c.options.length ? c.options.find((o: any) => o.id === op) || null : null);
export const amountOf = (c: any, op?: string) => { const o = optionOf(c, op); return o ? Number(o.amount) : Number(c.amount); };

/** Registra o recebimento na cobrança e, se ela pertence a uma proposta, também no financeiro da proposta. */
export async function markChargePaid(id: string, pay: { amount: number; method: string; note?: string; ref?: string }) {
  const c: any = await charges().get(id, { type: "json" });
  if (!c || c.status === "paga") return c;
  const at = new Date().toISOString();
  const opt = c.choice?.label ? ` · ${c.choice.label}` : "";
  const next = { ...c, status: "paga", paidAt: at, payment: { ...pay, note: (pay.note || "") + opt, option: c.choice || null, at } };
  await charges().setJSON(id, next);
  // opção com próxima parcela (ex.: R$ 500 agora + R$ 500 na entrega): a cobrança seguinte nasce sozinha, em aberto
  const chosen = Array.isArray(c.options) ? c.options.find((o: any) => o.id === c.choice?.op) : null;
  if (chosen?.next && !c.nextId) {
    let nid = "";
    for (const cand of [`${id}2`.slice(0, 12), `${id.slice(0, 9)}${Math.random().toString(36).slice(2, 5)}`]) { if (!(await charges().getMetadata(cand))) { nid = cand; break; } }
    if (nid) {
      await charges().setJSON(nid, { id: nid, amount: chosen.next.amount, name: c.name, phone: c.phone || "", email: c.email || "", desc: chosen.next.desc || `${c.desc || "Projeto"} · parcela final`, slug: c.slug || "", cardFeePct: c.cardFeePct || 0, installments: c.installments || 1, ogTitle: "Oi, sua parcela está prestes a vencer", dueDate: "", reminders: true, prevId: id, status: "aberta", createdAt: at });
      await charges().setJSON(id, { ...next, nextId: nid });
      try { const { notifyOwner } = await import("./signing.mts");
        await notifyOwner(`Próxima parcela criada · ${c.name || id}`, [`${c.name || "O cliente"} pagou ${c.choice?.label || "a parcela"}. A parcela seguinte (R$ ${Number(chosen.next.amount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}) já está em aberto em gustavoelian.com/pagar/${nid}.`, "Defina a data de vencimento no Studio para os lembretes por e-mail saírem sozinhos."], { href: "https://gustavoelian.com/app/#/financeiro", label: "Abrir o Financeiro" }); } catch {}
    }
  }
  if (c.slug) {
    const cur = await getState(c.slug);
    const payments = [...(cur.payments || []), { id: pay.ref || `chg-${id}`, amount: pay.amount, date: at.slice(0, 10), method: pay.method, note: pay.note || `Cobrança ${id}`, at }];
    const paidTotal = payments.reduce((t: number, p: any) => t + Number(p.amount || 0), 0);
    await patchState(c.slug, { payments, paidTotal, paidAt: cur.paidAt || at });
    await addEvent(c.slug, { type: "paid", method: pay.method === "cartao" ? "cartão" : pay.method, total: pay.amount });
  }
  return next;
}

