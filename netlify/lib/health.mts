// Vigia de integridade (cron a cada 10 min): testa o site de fora, como um visitante, e avisa o Gustavo por e-mail
// se algo sair do ar, ficar lento ou for bloqueado (ex.: Cloudflare Access ligado por engano). Avisa de novo a cada hora
// enquanto durar e manda um aviso quando voltar ao normal. Guarda 24 h de medições em health/history.
import { store, getSettings } from "./core.mts";
import { googleReady } from "./google.mts";
import { notifyOwner } from "./signing.mts";

const SITE = "https://gustavoelian.com";
const SLOW_MS = 3000;
type Res = { name: string; ok: boolean; ms: number; note?: string };

async function probe(fetcher: typeof fetch, name: string, path: string, check: (r: Response, body: string) => string | null): Promise<Res> {
  const t0 = Date.now();
  try {
    const r = await fetcher(`${SITE}${path}${path.includes("?") ? "&" : "?"}hc=${t0}`, { redirect: "manual", headers: { "user-agent": "gustavoelian-vigia/1", "cache-control": "no-cache" }, signal: AbortSignal.timeout(15000) });
    const loc = r.headers.get("location") || "";
    if (/cloudflareaccess\.com/.test(loc)) return { name, ok: false, ms: Date.now() - t0, note: "bloqueado pelo Cloudflare Access (tela de login na frente do site)" };
    const body = r.status === 200 ? await r.text() : "";
    const bad = r.status !== 200 ? `respondeu ${r.status}` : check(r, body);
    const ms = Date.now() - t0;
    if (bad) return { name, ok: false, ms, note: bad };
    if (ms > SLOW_MS) return { name, ok: false, ms, note: `lento (${(ms / 1000).toFixed(1)} s)` };
    return { name, ok: true, ms };
  } catch (x: any) {
    return { name, ok: false, ms: Date.now() - t0, note: `sem resposta (${String(x?.name || x).slice(0, 60)})` };
  }
}

export async function runHealth(fetcher: typeof fetch) {
  const checks = await Promise.all([
    probe(fetcher, "Página inicial", "/", (_r, b) => (/<title/i.test(b) ? null : "conteúdo inesperado")),
    probe(fetcher, "Proposta (API)", "/api/p/demonstracao", (_r, b) => (b.includes('"quote"') ? null : "resposta inválida")),
    probe(fetcher, "Ficha de cadastro", "/ficha", (_r, b) => (/Ficha de cadastro/.test(b) ? null : "conteúdo inesperado")),
    probe(fetcher, "Fonte do site", "/fonts/LTWave-Medium.woff2", () => null),
  ]);
  // armazenamento e envio de e-mail (por dentro)
  try { const t0 = Date.now(); await getSettings(); checks.push({ name: "Armazenamento (R2)", ok: true, ms: Date.now() - t0 }); }
  catch (x: any) { checks.push({ name: "Armazenamento (R2)", ok: false, ms: 0, note: String(x?.message || x).slice(0, 80) }); }
  if (!googleReady()) checks.push({ name: "Envio de e-mail (Google)", ok: false, ms: 0, note: "chaves do Google ausentes" });

  const failing = checks.filter((c) => !c.ok);
  const prev: any = (await store("health").get("status", { type: "json" }).catch(() => null)) || { ok: true };
  const now = new Date().toISOString();
  const next: any = { ok: !failing.length, at: now, since: prev.ok === !failing.length ? prev.since || now : now, lastAlertAt: prev.lastAlertAt || null, failing: failing.map((c) => `${c.name}: ${c.note}`) };
  const hours = (a: string | null) => (a ? (Date.now() - Date.parse(a)) / 3.6e6 : 99);

  if (failing.length && (prev.ok || hours(prev.lastAlertAt) >= 1)) {
    await notifyOwner("Alerta do site · algo saiu do normal", [...failing.map((c) => `${c.name}: ${c.note}.`), "Se for o Cloudflare Access: Workers & Pages → gustavoelian → aba Access → desativar."], { href: SITE, label: "Abrir o site" }).catch(() => {});
    next.lastAlertAt = now;
  } else if (!failing.length && !prev.ok) {
    await notifyOwner("Site normalizado", [`Tudo voltou ao normal. Ficou fora do padrão desde ${prev.since || "?"}.`], { href: SITE, label: "Abrir o site" }).catch(() => {});
    next.lastAlertAt = null;
  }
  await store("health").setJSON("status", next);
  // histórico de 24 h (144 medições)
  const hist: any[] = (await store("health").get("history", { type: "json" }).catch(() => null)) || [];
  hist.push({ at: now, ok: !failing.length, ms: Object.fromEntries(checks.map((c) => [c.name, c.ms])) });
  await store("health").setJSON("history", hist.slice(-144));
  return { ok: !failing.length, failing: next.failing, ms: checks.map((c) => `${c.name} ${c.ms}ms`) };
}
