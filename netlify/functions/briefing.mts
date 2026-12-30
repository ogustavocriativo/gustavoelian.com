// Briefing de marca respondido pelo cliente em /briefing-<slug>.
//   PUT  /api/briefing/:slug/:id   cliente salva as respostas (o id é um código aleatório criado no aparelho); { enviado: true } avisa por e-mail
//   GET  /api/briefing/:slug/:id   uma resposta completa (admin)
//   GET  /api/briefings            lista para o Studio (admin)
//   DELETE /api/briefing/:slug/:id (admin)
import type { Config, Context } from "@netlify/functions";
import { fail, isAdmin, json, store } from "../lib/core.mts";
import { notifyOwner } from "../lib/signing.mts";

export const BRIEFINGS: Record<string, { cliente: string; titulo: string }> = {
  mamameluk: { cliente: "Marcely Mameluk", titulo: "Marca Mameluk" },
};
const db = () => store("briefings");
const ID_RE = /^[a-z0-9]{24}$/;
const MAX_BYTES = 40_000, MAX_RESPOSTAS = 60;

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  if (url.pathname.replace(/\/$/, "") === "/api/briefings") {
    if (!(await isAdmin(context))) return fail("Faça login", 401);
    if (req.method !== "GET") return fail("Método não permitido", 405);
    const { blobs } = await db().list();
    const list = (await Promise.all(blobs.map((b) => db().get(b.key, { type: "json" })))).filter(Boolean) as any[];
    return json(list.map(({ respostas, texto, ...r }) => ({ ...r, ...BRIEFINGS[r.slug], link: `/briefing-${r.slug}?ver=${r.id}` })).sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1)));
  }
  const { slug, id } = context.params;
  const b = Object.hasOwn(BRIEFINGS, slug) ? BRIEFINGS[slug] : null;
  if (!b || !ID_RE.test(id)) return fail("Não encontrado", 404);
  const key = `${slug}/${id}`;
  if (req.method === "GET" || req.method === "DELETE") {
    if (!(await isAdmin(context))) return fail("Faça login", 401);
    if (req.method === "DELETE") { await db().delete(key); return json({ ok: true }); }
    const r = await db().get(key, { type: "json" });
    return r ? json(r) : fail("Não encontrado", 404);
  }
  if (req.method !== "PUT") return fail("Método não permitido", 405);
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return fail("Resposta grande demais", 413);
  let body: any; try { body = JSON.parse(raw); } catch { return fail("Dados inválidos"); }
  if (!body || typeof body.respostas !== "object" || Array.isArray(body.respostas) || !body.respostas) return fail("Dados inválidos");
  const antes: any = await db().get(key, { type: "json" });
  if (!antes && (await db().list({ prefix: `${slug}/` })).blobs.length >= MAX_RESPOSTAS) return fail("Limite de respostas atingido", 429);
  const agora = new Date().toISOString();
  const enviou = body.enviado === true;
  await db().setJSON(key, {
    id, slug, respostas: body.respostas, texto: String(body.texto || "").slice(0, 12_000), etapa: Math.max(0, Math.min(30, Number(body.etapa) || 0)),
    criadoEm: antes?.criadoEm || agora, atualizadoEm: agora, enviadoEm: enviou ? agora : antes?.enviadoEm || null,
  });
  if (enviou && !antes?.enviadoEm) context.waitUntil(notifyOwner(`Briefing respondido · ${b.cliente}`, [`${b.cliente} respondeu o briefing "${b.titulo}".`], { href: `${url.origin}/briefing-${slug}?ver=${id}`, label: "Ver as respostas" }).catch((x) => console.error("briefing", x)));
  return json({ ok: true });
};
export const config: Config = {
  path: ["/api/briefings", "/api/briefing/:slug/:id"],
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
