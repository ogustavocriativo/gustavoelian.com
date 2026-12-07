/* Páginas de serviço (/site, /sistema, /marca, /reposicionar): depoimentos reais vindos do Studio.
   Mostra primeiro os depoimentos dos cases desta página; se não houver, os de qualquer projeto. */
(() => {
  const box = document.getElementById("quotes"), sec = document.getElementById("depoimentos");
  if (!box || !sec) return;
  const ids = [...document.querySelectorAll(".lp-case")].map((a) => (a.getAttribute("href") || "").split("/projetos/")[1]).filter(Boolean);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const card = (q) => {
    const a = el("article", "lp-quote");
    if (q.stars) a.append(el("p", "stars", "★".repeat(q.stars) + "☆".repeat(5 - q.stars)));
    a.append(el("p", "big", `“${q.text}”`));
    const who = el("p", "who"); who.append(el("strong", "", q.name)); if (q.sub) who.append(el("span", "", q.sub));
    a.append(who);
    return a;
  };
  Promise.all([
    fetch("/api/portfolio").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch("/api/avaliacoes").then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]).then(([pf, av]) => {
    const fb = Object.entries(pf?.items || {}).flatMap(([id, e]) => (e?.hidden ? [] : (e?.feedback || []).map((f) => ({ id, text: f.highlight || f.message, name: f.name, sub: [f.role, e.title || e.client].filter(Boolean).join(" · ") }))));
    const revs = (av?.reviews || []).map((r) => ({ text: r.highlight || r.message, name: r.name, sub: [r.role, r.project].filter(Boolean).join(" · "), stars: r.rating }));
    const mine = fb.filter((q) => ids.includes(q.id));
    const list = [...revs, ...mine, ...fb.filter((q) => !ids.includes(q.id))].filter((q) => q.text && q.name).slice(0, 3);
    if (!list.length) return;
    box.replaceChildren(...list.map(card));
    sec.hidden = false;
  });
})();
