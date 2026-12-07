/* Rastreamento de anúncios: pixel do Meta, tag do Google, eventos de conversão e origem do visitante.
   Para ligar, preencha os IDs abaixo. Com tudo vazio nada externo é carregado; só a origem do visitante
   (utm/gclid/fbclid) é guardada para marcar a mensagem do WhatsApp com "ref: g-site", "m-marca" etc.

   Eventos enviados:
   - PageView / page_view ......... toda página
   - ViewContent / view_item ...... página de case (/projetos/<id>) e páginas de serviço (/site, /sistema, /marca, /reposicionar, /pacote)
   - Lead / generate_lead ......... escolheu uma opção em "O que você está buscando?"
   - Contact / conversão .......... tocou em qualquer botão de WhatsApp (conversão principal dos anúncios)
*/
(() => {
  const CFG = {
    metaPixel: "1201407578886912", // pixel "Gustavo Elian · Site" (Gerenciador de Eventos, conta 968319815771060)
    ga4: "",              // ID do Google Analytics 4, ex.: "G-ABC123XYZ" (opcional)
    googleAds: "AW-18621062971", // ID da conta do Google Ads, ex.: "AW-123456789"
    googleAdsContato: "RQejCJvPrccdELu-m69F", // rótulo da conversão "Contato no WhatsApp", ex.: "AbCdEfGhIjK"
  };
  const ON = !!(CFG.metaPixel || CFG.ga4 || CFG.googleAds);
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

  /* 1. Origem do visitante: fica guardada 30 dias (a última origem paga vence) */
  const q = new URLSearchParams(location.search);
  const ABBR = { google: "g", meta: "m", facebook: "m", fb: "m", instagram: "ig", ig: "ig", whatsapp: "wa", linkedin: "in", tiktok: "tk" };
  let src = (q.get("utm_source") || "").toLowerCase();
  if (!src && q.get("gclid")) src = "google";
  if (!src && q.get("fbclid")) src = "meta";
  if (src) {
    const camp = (q.get("utm_campaign") || location.pathname.split("/")[1] || "home").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20);
    ls.set("ge_src", JSON.stringify({ s: src, c: camp, t: Date.now() }));
  }
  const origin = () => {
    try {
      const o = JSON.parse(ls.get("ge_src") || "null");
      if (!o || Date.now() - o.t > 30 * 864e5) return null;
      return `${ABBR[o.s] || o.s.slice(0, 6)}-${o.c}`;
    } catch { return null; }
  };

  /* 2. Consentimento (LGPD): aviso discreto; quem recusar não carrega pixel nenhum */
  const consent = ls.get("ge_cookies");
  const allowed = ON && consent !== "nao";

  /* 3. Carregar os pixels */
  if (allowed && CFG.metaPixel) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", CFG.metaPixel);
    fbq("track", "PageView");
  }
  const gId = CFG.ga4 || CFG.googleAds;
  if (allowed && gId) {
    const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${gId}`; document.head.append(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag("js", new Date());
    if (CFG.ga4) gtag("config", CFG.ga4);
    if (CFG.googleAds) gtag("config", CFG.googleAds);
  }
  const meta = (ev, data) => { if (allowed && window.fbq) fbq("track", ev, data || {}); };
  const goog = (ev, data) => { if (allowed && window.gtag) gtag("event", ev, data || {}); };

  /* 4. Eventos */
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const SERVICOS = ["/site", "/sistema", "/marca", "/reposicionar", "/pacote", "/advogados"];
  if (path.startsWith("/projetos/")) {
    const id = path.split("/")[2] || "";
    meta("ViewContent", { content_name: id, content_category: "case" });
    goog("view_item", { items: [{ item_id: id, item_category: "case" }] });
  } else if (SERVICOS.includes(path)) {
    meta("ViewContent", { content_name: path.slice(1), content_category: "servico" });
    goog("view_item", { items: [{ item_id: path.slice(1), item_category: "servico" }] });
  }
  window.addEventListener("ge:need", (e) => {
    const id = e.detail?.id || "";
    meta("Lead", { content_name: id });
    goog("generate_lead", { lead_source: "seletor", interesse: id });
  });

  /* 5. Clique no WhatsApp: conta a conversão e marca a origem no texto da mensagem */
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.('a[href*="wa.me/"], a[href*="api.whatsapp.com"]');
    if (!a) return;
    const where = a.dataset.wa || (SERVICOS.includes(path) ? path.slice(1) : path === "/" ? "home" : path.split("/").slice(1, 3).join("-"));
    const ref = origin();
    if (ref && !a.dataset.ref) {
      try {
        const u = new URL(a.href);
        const t = u.searchParams.get("text") || "Olá, Gustavo! Vi seu site e quero conversar sobre um projeto.";
        u.searchParams.set("text", `${t}\n\n(ref: ${ref})`);
        a.href = u.toString(); a.dataset.ref = "1";
      } catch {}
    }
    meta("Contact", { content_name: where });
    goog("whatsapp_click", { local: where, origem: ref || "direto" });
    if (CFG.googleAds && CFG.googleAdsContato) goog("conversion", { send_to: `${CFG.googleAds}/${CFG.googleAdsContato}` });
  }, true);

  /* 6. Aviso de cookies (só aparece se algum pixel estiver ligado) */
  if (!ON || consent) return;
  const show = () => {
    const bar = document.createElement("div");
    bar.className = "ck";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Aviso de cookies");
    bar.innerHTML = '<p>Uso cookies para medir as visitas e os anúncios deste site. <a href="/privacidade">Saiba mais</a></p><div><button type="button" data-v="nao">Recusar</button><button type="button" data-v="ok" class="ok">Entendi</button></div>';
    const st = document.createElement("style");
    st.textContent = ".ck{position:fixed;left:16px;right:16px;bottom:16px;z-index:60;max-width:520px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:14px 16px;border-radius:18px;background:var(--card,#F4F4F5);color:var(--ink,#0E0E10);box-shadow:0 10px 40px rgba(0,0,0,.25);font-size:14px;line-height:1.4}.ck p{margin:0;flex:1 1 240px}.ck a{color:inherit}.ck div{display:flex;gap:8px}.ck button{min-height:40px;padding:8px 16px;border-radius:999px;border:0;font:inherit;cursor:pointer;background:transparent;color:inherit;box-shadow:inset 0 0 0 1px var(--line,#E6E6EA)}.ck button.ok{background:var(--ink,#0E0E10);color:var(--on-ink,#fff);box-shadow:none}@media(max-width:720px){.ck{bottom:88px}}";
    document.head.append(st);
    bar.addEventListener("click", (e) => {
      const v = e.target.closest("button")?.dataset.v; if (!v) return;
      ls.set("ge_cookies", v); bar.remove();
      if (v === "nao") location.reload();
    });
    document.body.append(bar);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show); else show();
})();
