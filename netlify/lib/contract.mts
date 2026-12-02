// Monta o texto do contrato a partir do modelo + proposta + seleção do cliente.
import { brl, priceOf, entryOf, entryPctOf, extrasOf, type Quote } from "./core.mts";

export function paymentLabel(q: Quote, settings: any, sel: any) {
  const p = priceOf(q, sel || {});
  const entryPct = entryPctOf(q, settings);
  if (sel?.method === "cartao") {
    const n = Math.max(1, p.installments);
    return { total: p.card, text: `cartão de crédito, ${brl(p.card)} em até ${n}x de ${brl(p.card / n)}` };
  }
  const entry = entryOf(p, entryPct);
  if (entryPct >= 100) return { total: p.cash, upfront: p.extras || 0, text: `à vista, ${brl(p.cash)}, em pagamento único na aprovação` };
  return { total: p.cash, upfront: p.extras || 0, text: `à vista, ${brl(p.cash)}: entrada de ${entryPct}%${p.extras ? " dos serviços mais " + p.extraLabels.join(" e ") : ""} (${brl(entry)}) e ${100 - entryPct}% (${brl(p.cash - entry)}) na entrega final e aprovação` };
}

export function buildContract(q: Quote, settings: any, signer: any, sel: any, extra: { numero?: string } = {}) {
  const tpl = (q.contract?.text || "").trim() || settings.contractTemplate;
  const p = priceOf(q, sel || {});
  const items = (q.items || []).filter((i: any) => p.itemIds.includes(i.id));
  const pay = paymentLabel(q, settings, sel);
  const map: Record<string, string> = {
    cliente: signer?.name || q.client?.name || "",
    documento: signer?.doc ? `, inscrito(a) sob o documento ${signer.doc}` : ", (documento informado no aceite)",
    email: signer?.email || q.client?.email || "",
    endereco: signer?.address || "(endereço informado no aceite)",
    telefone: signer?.phone ? `, WhatsApp ${signer.phone}` : "",
    emissor_endereco: settings.issuer.address || settings.issuer.city || "",
    emissor_email: settings.issuer.email || "",
    cidade: settings.issuer.city || "Montes Claros",
    especificas: (q.contract?.extra || "").trim() || "Não há condições específicas além das descritas na proposta.",
    emissor: settings.issuer.name,
    emissor_doc: settings.issuer.doc,
    // objeto: só os serviços e o que cada um entrega; os prazos ficam na cláusula 3
    objeto: [...items.map((i: any, n: number) => `(${n + 1}) ${i.title}${(i.deliverables || []).length ? ` (${i.deliverables.join("; ")})` : ""}`),
      // extras escolhidos no pagamento (domínio, hospedagem): entram no objeto com o valor, para o contrato bater com o total
      ...extrasOf(q, sel || {}).list.map((x: any, n: number) => `(${items.length + n + 1}) ${x.title}, contratado junto por ${brl(Number(x.price || 0))}${/dom[ií]nio/i.test(x.title) ? ", registrado em nome do CONTRATANTE" : ""}`)].join("; "),
    prazos_itens: items.map((i: any, n: number) => `(${n + 1}) ${i.title}: ${String(i.deadline || "").trim() || "conforme a proposta"}`).join("; "),
    servicos: items.map((i: any, n: number) => `(${n + 1}) ${i.title}${i.deadline ? `, prazo de ${i.deadline}` : ""}`).join("; "),
    valor: brl(pay.total),
    pagamento: pay.text,
    // prazos iguais viram um só ("7 dias úteis"); diferentes vêm numerados como os serviços
    prazo: (() => { const ds = items.map((i: any) => String(i.deadline || "").trim()); const set = [...new Set(ds.filter(Boolean))]; return set.length <= 1 ? (set[0] || "") : ds.map((d: string, n: number) => (d ? `(${n + 1}) ${d}` : "")).filter(Boolean).join("; "); })(),
    // data por extenso, sem ponto final: "27 de novembro de 2026"
    data: new Date().toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "long", year: "numeric" }),
    proposta: q.slug,
    numero: extra.numero || "(gerado na aprovação)",
  };
  // modelos salvos antes da mudança terminavam em "{{data}}." · a linha de local e data não leva ponto final
  return tpl.replace(/\{\{data\}\}\.\s*$/, "{{data}}").replace(/\{\{(\w+)\}\}/g, (_: string, k: string) => map[k] ?? "");
}

/* Linha de local e data do fecho ("Montes Claros, 27 de novembro de 2026"): alinhada à direita no PDF e na página. */
export const DATE_LINE = /^[A-Za-zÀ-ÿ' .-]{2,60}, (\d{2}\/\d{2}\/\d{4}|\d{1,2}º? de [a-zç]+ de \d{4})\.?$/;
