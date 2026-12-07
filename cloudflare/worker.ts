import { RT } from "./rt";
import { prepareResvg } from "./resvg";
import { loadPdfImages } from "../netlify/lib/assets.mts";
import { store } from "../netlify/lib/core.mts";
import * as m_auth from "../netlify/functions/auth.mts";
import * as m_charges from "../netlify/functions/charges.mts";
import * as m_client from "../netlify/functions/client.mts";
import * as m_emails from "../netlify/functions/emails.mts";
import * as m_reviews from "../netlify/functions/reviews.mts";
import * as m_academic from "../netlify/functions/academic.mts";
import { requestDueReviews } from "../netlify/lib/reviews.mts";
import { sendDueReminders } from "../netlify/lib/charge-reminders.mts";
import * as m_clientlogo from "../netlify/functions/clientlogo.mts";
import * as m_delivery from "../netlify/functions/delivery.mts";
import * as m_files from "../netlify/functions/files.mts";
import * as m_google from "../netlify/functions/google.mts";
import * as m_history from "../netlify/functions/history.mts";
import * as m_inbox from "../netlify/functions/inbox.mts";
import * as m_infinitepay from "../netlify/functions/infinitepay.mts";
import * as m_manage from "../netlify/functions/manage.mts";
import * as m_og from "../netlify/functions/og.mts";
import * as m_pay from "../netlify/functions/pay.mts";
import * as m_pdf from "../netlify/functions/pdf.mts";
import * as m_portfolio from "../netlify/functions/portfolio.mts";
import * as m_preview from "../netlify/functions/preview.mts";
import * as m_previews from "../netlify/functions/previews.mts";
import * as m_public from "../netlify/functions/public.mts";
import * as m_quotes from "../netlify/functions/quotes.mts";
import * as m_review from "../netlify/functions/review.mts";
import * as m_settings from "../netlify/functions/settings.mts";
import * as m_emailimg from "../netlify/functions/email-img.mts";
import * as m_signing from "../netlify/functions/signing-api.mts";
import { checkGoogleSignatures, recoverStuckSigning, sendPendingFichas } from "../netlify/lib/signing.mts";
import { runHealth } from "../netlify/lib/health.mts";
import ogEdge from "../netlify/edge-functions/proposta-og.ts";
const MODS: any[] = [m_auth,m_charges,m_client,m_clientlogo,m_delivery,m_files,m_google,m_history,m_inbox,m_infinitepay,m_manage,m_og,m_pay,m_pdf,m_portfolio,m_preview,m_previews,m_public,m_quotes,m_review,m_settings,m_emailimg,m_signing,m_emails,m_reviews,m_academic];

// ---------- rotas: os mesmos caminhos do netlify (config.path) ----------
type Route = { re: RegExp; keys: string[]; score: number; mod: any };
const ROUTES: Route[] = [];
for (const m of MODS) {
  const paths = ([] as string[]).concat(m.config?.path || []);
  for (const p of paths) {
    const keys: string[] = [];
    let score = 0;
    const re = "^" + p.split("/").map((seg) => {
      if (seg === "*") { score -= 1; return "(?:/.*)?"; }
      if (seg.startsWith(":")) { keys.push(seg.slice(1)); return "/([^/]+)"; }
      if (!seg) return ""; score += 10; return "/" + seg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("").replace(/^\/\(\?:\/\.\*\)\?/, "(?:/.*)?") + "/?$";
    ROUTES.push({ re: new RegExp(re), keys, score: score + keys.length, mod: m });
  }
}
// wildcard "/v/:id/*" → captura o resto sem barra dupla
ROUTES.sort((a, b) => b.score - a.score);

function parseCookies(h: string | null) {
  const out: Record<string, string> = {};
  for (const part of (h || "").split(/;\s*/)) { const i = part.indexOf("="); if (i > 0) out[part.slice(0, i)] = decodeURIComponent(part.slice(i + 1)); }
  return out;
}
function makeContext(req: Request, params: Record<string, string>, ctx: ExecutionContext, setCookies: string[]) {
  const jar = parseCookies(req.headers.get("cookie"));
  const cf: any = (req as any).cf || {};
  return {
    params, ip: req.headers.get("cf-connecting-ip") || "", geo: { city: cf.city || "", country: { code: cf.country || "" } },
    waitUntil: (p: Promise<unknown>) => ctx.waitUntil(p),
    cookies: {
      get: (n: string) => jar[n],
      set: (c: any) => {
        let s = `${c.name}=${encodeURIComponent(c.value)}; Path=${c.path || "/"}`;
        if (c.expires) s += `; Expires=${new Date(c.expires).toUTCString()}`;
        if (c.maxAge != null) s += `; Max-Age=${c.maxAge}`;
        if (c.httpOnly) s += "; HttpOnly"; if (c.secure) s += "; Secure"; if (c.sameSite) s += `; SameSite=${c.sameSite}`;
        setCookies.push(s);
      },
      delete: (c: any) => { const name = typeof c === "string" ? c : c.name; setCookies.push(`${name}=; Path=${(c && c.path) || "/"}; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax`); },
    },
    site: { url: new URL(req.url).origin },
  };
}
const withHeaders = (res: Response, extra: Record<string, string>, cookies: string[] = []) => {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(extra)) if (!r.headers.has(k)) r.headers.set(k, v);
  for (const c of cookies) r.headers.append("set-cookie", c);
  return r;
};
// cabeçalhos de segurança em toda resposta (os arquivos estáticos recebem os mesmos via public/_headers)
const BASE_HEADERS = {
  "strict-transport-security": "max-age=31536000",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
};
// arquivos enviados por clientes/admin: nunca executar HTML/SVG/JS no domínio do site
const UPLOAD_RE = /^\/api\/(quotes\/[^/]+\/files|historico\/[^/]+\/arquivo|review\/[^/]+\/files|media|p\/[^/]+\/receipt)/;
const ACTIVE_TYPE = /html|svg|xml|javascript|ecmascript/i;
function harden(path: string, res: Response) {
  if (!UPLOAD_RE.test(path) || !ACTIVE_TYPE.test(res.headers.get("content-type") || "")) return res;
  const r = new Response(res.body, res);
  r.headers.set("content-security-policy", "sandbox; default-src 'none'");
  r.headers.set("content-disposition", (r.headers.get("content-disposition") || "attachment").replace(/^inline/, "attachment"));
  return r;
}
// limite de requisições por IP (a regra rateLimit de cada function; no Cloudflare não há o limitador do Netlify)
const HITS = new Map<string, { n: number; reset: number }>();
function limited(key: string, limit: number, windowSec: number) {
  const now = Date.now();
  const h = HITS.get(key);
  if (!h || h.reset < now) { HITS.set(key, { n: 1, reset: now + windowSec * 1000 }); if (HITS.size > 5000) HITS.clear(); return false; }
  h.n++;
  return h.n > limit;
}

async function asset(env: any, origin: string, path: string, req: Request) {
  return env.ASSETS.fetch(new Request(origin + path, { headers: req.headers, method: "GET" }));
}

// chamadas do próprio site para si mesmo (ex.: /api/og) passam direto pelo roteador, sem sair para a rede
const netFetch = globalThis.fetch.bind(globalThis);
let SELF: { origin: string; env: any; ctx: ExecutionContext } | null = null;
globalThis.fetch = (async (input: any, init?: any) => {
  const u = new URL(typeof input === "string" ? input : input.url);
  if (SELF && u.origin === SELF.origin) return handler.fetch(new Request(input, init), SELF.env, SELF.ctx);
  return netFetch(input, init);
}) as any;

// Indexação no Google: só as páginas públicas do portfólio. Studio, API, propostas, prévias, cobranças e o resto ficam fora.
const INDEX_OK = /^\/(index\.html)?$|^\/(projetos\/[^/]+|academico|site|sistema|marca|reposicionar|pacote|advogados|privacidade)\/?$|^\/(robots\.txt|sitemap\.xml)$|^\/(img|video|fonts|data)\/|\.(css|js|webp|avif|jpe?g|png|gif|svg|mp4|woff2?|ico)$/i;
const handler = {
  async fetch(req: Request, env: any, ctx: ExecutionContext): Promise<Response> {
    const res = await route(req, env, ctx);
    if (INDEX_OK.test(new URL(req.url).pathname) || res.headers.has("x-robots-tag")) return res;
    const r = new Response(res.body, res);
    r.headers.set("x-robots-tag", "noindex, nofollow");
    return r;
  },
};
async function route(req: Request, env: any, ctx: ExecutionContext): Promise<Response> {
  {
    RT.env = env; RT.ctx = ctx; SELF = { origin: new URL(req.url).origin, env, ctx };
    const url = new URL(req.url);
    const path = url.pathname;
    // www → domínio principal
    if (url.hostname.startsWith("www.")) { url.hostname = url.hostname.slice(4); return Response.redirect(url.toString(), 301); }

    for (const r of ROUTES) {
      const m = r.re.exec(path);
      if (!m) continue;
      const params: Record<string, string> = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      if (path.startsWith("/api/pdf/") && !path.endsWith("/orcamento")) await loadPdfImages(url.origin);
      if (path.startsWith("/api/og/") || path.startsWith("/api/cobranca/") || path.startsWith("/api/email/") || /^\/api\/previa\/[^/]+\/capa/.test(path)) await prepareResvg(url.origin);
      const rl = r.mod.config?.rateLimit;
      const ip = req.headers.get("cf-connecting-ip") || "";
      if (rl && ip && limited(`${r.re.source}|${ip}`, rl.windowLimit, rl.windowSize)) return withHeaders(new Response(JSON.stringify({ error: "Muitas tentativas. Aguarde um minuto." }), { status: 429, headers: { "content-type": "application/json", "retry-after": String(rl.windowSize) } }), BASE_HEADERS);
      const setCookies: string[] = [];
      try {
        const res: Response = await r.mod.default(req, makeContext(req, params, ctx, setCookies));
        return withHeaders(harden(path, res || new Response(null, { status: 204 })), BASE_HEADERS, setCookies);
      } catch (x: any) {
        console.error(path, x?.stack || x);
        return new Response(JSON.stringify({ error: "Erro interno" }), { status: 500, headers: { "content-type": "application/json" } });
      }
    }

    if (path.startsWith("/api/")) return withHeaders(new Response(JSON.stringify({ error: "Não encontrado" }), { status: 404, headers: { "content-type": "application/json" } }), BASE_HEADERS);
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Not found", { status: 404 });
    const extra: Record<string, string> = { ...BASE_HEADERS };
    if (path.startsWith("/app/")) extra["cache-control"] = "no-cache";
    // página inicial: já sai do servidor com a foto atual do topo (editada no Studio), sem piscar a foto antiga
    if (path === "/" || path === "/index.html") {
      const page = await env.ASSETS.fetch(req);
      if (page.ok && (page.headers.get("content-type") || "").includes("text/html")) {
        const site: any = await store("portfolio").get("site", { type: "json" }).catch(() => null);
        const ph = site?.hero?.photo;
        const out = withHeaders(page, { ...extra, "cache-control": "no-cache" });
        if (!ph?.key) return out;
        const src = `/api/media/${ph.key}`;
        const style = ph.fx != null ? `object-position:${ph.fx}% ${ph.fy}%` + (ph.z > 1 ? `;transform:scale(${ph.z});transform-origin:${ph.ox}% ${ph.oy}%` : "") : "";
        return new HTMLRewriter()
          .on("head", { element(e) { e.append(`<link rel="preload" as="image" href="${src}" fetchpriority="high">`, { html: true }); } })
          .on("img#heroPhoto", { element(e) {
            e.setAttribute("src", src); e.removeAttribute("width"); e.removeAttribute("height");
            if (site.hero.photoAlt) e.setAttribute("alt", String(site.hero.photoAlt));
            if (style) e.setAttribute("style", style);
          } })
          .transform(out);
      }
    }
    let res = await env.ASSETS.fetch(req);
    if (res.status !== 404) return withHeaders(res, extra);

    // reescritas do netlify.toml
    if (path.startsWith("/projetos/")) return withHeaders(await asset(env, url.origin, "/projeto", req), extra);
    if (path.startsWith("/pagar/")) {
      const page = withHeaders(await asset(env, url.origin, "/pagar", req), { ...extra, "cache-control": "no-cache" });
      // prévia do link no WhatsApp: título e descrição da própria cobrança
      const cid = path.split("/")[2] || "";
      const c: any = /^[a-z0-9]{6,12}$/.test(cid) ? await store("charges").get(cid, { type: "json" }).catch(() => null) : null;
      if (!c || c.status === "cancelada") return page;
      const brl = (n: number) => "R$ " + Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const first = String(c.name || "").split(" ")[0];
      const title = c.ogTitle || (first ? `${first}, seu link de pagamento` : "Link de pagamento · Gustavo Elian");
      const vals = Array.isArray(c.options) && c.options.length ? c.options.map((o: any) => `${o.label} ${brl(o.amount)}`).join(" · ") : brl(c.amount);
      const desc = [c.desc, vals, "Pix ou cartão"].filter(Boolean).join(" · ");
      const set = (v: string) => ({ element(e: any) { e.setAttribute("content", v); } });
      return new HTMLRewriter()
        .on("title", { element(e) { e.setInnerContent(`${title} · Gustavo Elian`); } })
        .on('meta[property="og:title"]', set(title))
        .on('meta[property="og:description"]', set(desc))
        .on('meta[name="description"]', set(desc))
        .on('meta[property="og:image"]', set(`${url.origin}/api/cobranca/${cid}/card?t=oi&v=${encodeURIComponent(String(c.updatedAt || c.createdAt || "").slice(0, 19))}`))
        .transform(page);
    }
    if (/\.[a-z0-9]{1,6}$/i.test(path)) return withHeaders(res, extra);
    // proposta do cliente: /<slug>, com as metatags de prévia (antiga edge function)
    const page = () => asset(env, url.origin, "/proposta", req);
    const og = await (ogEdge as any)(req, { next: page });
    return withHeaders(og || (await page()), extra);
  }
}
// a cada 10 minutos: procura no Drive os contratos que o Google já devolveu assinados
(handler as any).scheduled = async (_ev: any, env: any, ctx: ExecutionContext) => {
  RT.env = env; RT.ctx = ctx; SELF = { origin: "https://gustavoelian.com", env, ctx };
  ctx.waitUntil(runHealth(netFetch).then((r) => console.log("vigia", JSON.stringify(r))).catch((x) => console.error("vigia", x)));
  ctx.waitUntil(sendPendingFichas().then((r) => r.length && console.log("fichas", JSON.stringify(r))).catch((x) => console.error("fichas", x)));
  ctx.waitUntil(recoverStuckSigning().then((r) => r.length && console.log("contratos parados", JSON.stringify(r))).catch((x) => console.error("contratos parados", x)));
  ctx.waitUntil(checkGoogleSignatures().then((r) => console.log("assinaturas", JSON.stringify(r))).catch((x) => console.error("assinaturas", x)));
  // pedidos de avaliação: uma vez por hora (o cron roda a cada 10 min)
  // lembretes de parcela por e-mail: uma vez por dia, às 9h de Brasília (12h UTC)
  const now = new Date();
  // e às 20h de Brasília (23h UTC) para as cobranças com lembrete na véspera
  if ((now.getUTCHours() === 12 || now.getUTCHours() === 23) && now.getUTCMinutes() < 10) ctx.waitUntil(sendDueReminders().then((r) => console.log("lembretes", JSON.stringify(r))).catch((x) => console.error("lembretes", x)));
  if (new Date().getUTCMinutes() < 10) ctx.waitUntil(requestDueReviews().then((r) => console.log("avaliacoes", JSON.stringify(r))).catch((x) => console.error("avaliacoes", x)));
};
export default handler;
