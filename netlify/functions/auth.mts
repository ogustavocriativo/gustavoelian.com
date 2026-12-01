// Login do app de orçamentos (senha única em ADMIN_PASSWORD).
import type { Config, Context } from "@netlify/functions";
import { checkPassword, clearSession, createSession, fail, isAdmin, json, store } from "../lib/core.mts";

// tentativas erradas por IP: 10 em 15 minutos bloqueia o login desse IP até a janela passar
const LOCK_MAX = 10, LOCK_WIN = 15 * 60 * 1000;

export default async (req: Request, context: Context) => {
  const path = new URL(req.url).pathname;
  if (path === "/api/me") return json({ admin: await isAdmin(context) });
  if (path === "/api/logout") { clearSession(context); return json({ ok: true }); }
  if (req.method !== "POST") return fail("Método não permitido", 405);
  if ((Netlify.env.get("SESSION_SECRET") || "").length < 24 || !Netlify.env.get("ADMIN_PASSWORD")) return fail("O Studio ainda não foi configurado: falta cadastrar a senha no Netlify.", 503);
  const ipKey = `login/${(context.ip || "sem-ip").replace(/[^0-9a-f.:]/gi, "")}`;
  const rec: any = (await store("ratelimit").get(ipKey, { type: "json" }).catch(() => null)) || null;
  const live = rec && Date.now() - rec.first < LOCK_WIN ? rec : null;
  if (live && live.n >= LOCK_MAX) return fail("Muitas tentativas erradas. Tente de novo em 15 minutos.", 429);
  const { password } = await req.json().catch(() => ({}));
  if (!checkPassword(String(password || ""))) {
    await store("ratelimit").setJSON(ipKey, { first: live?.first || Date.now(), n: (live?.n || 0) + 1 });
    await new Promise((r) => setTimeout(r, 600)); // desacelera tentativas
    return fail("Senha incorreta", 401);
  }
  if (live) await store("ratelimit").delete(ipKey).catch(() => {});
  await createSession(context);
  return json({ ok: true });
};

export const config: Config = {
  path: ["/api/login", "/api/logout", "/api/me"],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
