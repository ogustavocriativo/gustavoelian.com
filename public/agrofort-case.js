/* Case AgroFort: seções próprias (medalhas, mosaico vivo, rótulos, catálogo folheável, uniforme e frota).
   Textos do manifesto e medalhas de 2025 saem do catálogo oficial da marca. */
window.AgroCase = (R, h, src) => {
  const { RM, clamp, ease, onScroll, rv, seta, ARROWS } = window.FT;
  const A = "img/cases/agrofort/";
  const img = (f, alt = "", cls = "", w, ht) => h("img", { src: src(A + f), alt, class: cls, loading: "lazy", decoding: "async", width: w, height: ht, ...(alt ? {} : { "aria-hidden": "true" }) });
  const cab = (s, cls = "") => h("div", { class: `ag-cab ${cls}` }, s.eyebrow ? rv(h("span", { class: "ag-eye" }, s.eyebrow)) : null, rv(h("h2", {}, s.title)), ...[].concat(s.text || []).map((t, i) => rv(h("p", {}, t), i + 1)));
  const vista = (el, on, off, th = 0.25) => { if (!("IntersectionObserver" in window)) return on(); new IntersectionObserver((e) => (e[0].isIntersecting ? on() : off?.()), { threshold: th }).observe(el); };
  // entrada em sequência: marca o bloco e cada item usa --i
  const entra = (el, th) => { if (RM) el.classList.add("in"); else vista(el, () => el.classList.add("in"), null, th); return el; };

  /* ---------- medalhas de 2025: cada queijo com a sua ---------- */
  R.agMedalhas = (s) => h("section", { class: "blk ag ag-med" }, h("div", { class: "wrap" }, cab(s),
    entra(h("ul", { class: "ag-podio" }, ...s.items.map((m, i) => h("li", { style: `--i:${i}`, class: m.id },
      h("div", { class: "qj" }, img(`podio/queijo-${m.id}.webp`, `Queijo ${m.name}`, "qq", 820, 820), img(`podio/m25-${m.id}.webp`, `Medalha de ${m.medal}, VIII Prêmio Queijo Brasil 2025`, "md25", 640, 640)),
      img(`podio/${m.logo}.svg`, m.name, "mlg"))))))); 

  /* ---------- mosaico vivo: peças planas que viram uma a uma ---------- */
  R.agMosaico = (s) => {
    const face = (t, cls) => { const [f, bg, fg, w] = t; const svg = f.startsWith("icones/");
      return h("span", { class: `fc ${cls}`, style: `background:${bg}` }, svg ? h("i", { class: "ic", style: `--m:url('${src(A + f)}');color:${fg};--w:${w || 62}%` }) : img(f, "", "", 400, 400), ...(svg ? [] : [])); };
    const setW = (el, t) => { const im = el.querySelector("img"); if (im) im.style.width = `${t[3] || 66}%`; return el; };
    const tiles = s.tiles.map((p, i) => h("div", { class: `tl${p.big ? " big" : ""}`, style: `--i:${i}` }, h("div", { class: "gr" }, setW(face(p.a, "fr"), p.a), p.b ? setW(face(p.b, "vs"), p.b) : null)));
    const g = entra(h("div", { class: "ag-mz", role: "img", "aria-label": s.alt }, ...tiles), 0.15);
    const vira = tiles.filter((_, i) => s.tiles[i].b); let iv = 0, k = 0;
    const ordem = vira.map((_, i) => (i * 5) % vira.length);
    if (!RM) vista(g, () => { clearInterval(iv); iv = setInterval(() => { if (!document.hidden) vira[ordem[k++ % ordem.length]].classList.toggle("on"); }, 900); }, () => clearInterval(iv));
    vira.forEach((t) => t.addEventListener("pointerenter", () => t.classList.toggle("on")));
    return h("section", { class: "blk ag ag-mos" }, h("div", { class: "wrap" }, cab(s), g));
  };

  /* ---------- rótulos: frente e verso no mesmo disco ---------- */
  R.agRotulos = (s) => h("section", { class: "blk ag ag-rot" }, h("div", { class: "wrap" }, cab(s),
    entra(h("div", { class: "ag-discos" }, ...s.items.map((r, i) => { const b = h("button", { type: "button", style: `--i:${i}`, "aria-pressed": "false", "aria-label": `Rótulo ${r.name}: virar para ver o verso`, onclick: () => b.setAttribute("aria-pressed", String(b.classList.toggle("vira"))) },
      h("span", { class: "gr" }, img(`rotulos/${r.id}-f.webp`, "", "fr", 560, 560), img(`rotulos/${r.id}-v.webp`, "", "vs", 560, 560)), h("b", {}, r.name)); return b; }))),
    h("p", { class: "ag-dica" }, s.hint)));

  /* ---------- catálogo: livro que se folheia ---------- */
  R.agCatalogo = (s) => {
    const N = s.pages, pg = (n) => `${A}livro/${String(n).padStart(2, "0")}.webp`;
    const livro = h("div", { class: "livro", tabindex: "0", role: "group", "aria-roledescription": "livro", "aria-label": `${s.title}. Use as setas para folhear.` });
    const cont = h("output", { class: "ct" }), barra = h("input", { type: "range", min: "0", step: "1", "aria-label": "Ir para a página" });
    const bt = (cls, d, l, f) => h("button", { type: "button", class: `nv ${cls}`, "aria-label": l, onclick: f }, seta("", d));
    const ant = bt("a", ARROWS.ESQ, "Página anterior", () => vai(at - 1)), prox = bt("p", ARROWS.DIR, "Próxima página", () => vai(at + 1));
    let duplo = null, at = 0, folhas = [], tocou = false, timers = new Set();
    const face = (n, cls) => h("span", { class: `pg ${cls}` }, n && n <= N ? h("img", { "data-src": src(pg(n)), alt: `Página ${n} do catálogo AgroFort`, width: 810, height: 1440, decoding: "async" }) : null);
    const carrega = () => folhas.forEach((f, i) => { if (Math.abs(i - at) < 3) f.querySelectorAll("img[data-src]").forEach((im) => { im.src = im.dataset.src; im.removeAttribute("data-src"); }); });
    const pinta = (mov) => { const F = folhas.length;
      folhas.forEach((f, i) => { const v = i < at; if (f.classList.contains("vir") !== v) { f.classList.toggle("vir", v); f.style.zIndex = F + 5; const t = setTimeout(() => { f.style.zIndex = v ? i + 1 : F - i; timers.delete(t); }, mov ? 520 : 0); timers.add(t); } else if (!mov) f.style.zIndex = v ? i + 1 : F - i; });
      livro.classList.toggle("capa", at === 0); livro.classList.toggle("fim", duplo && at === F);
      const max = duplo ? F : F - 1; ant.disabled = at === 0; prox.disabled = at >= max; barra.max = max; barra.value = at; barra.style.setProperty("--p", `${(at / max) * 100}%`);
      const a = duplo ? at * 2 : at + 1, b = duplo ? at * 2 + 1 : a; cont.textContent = duplo ? (at === 0 ? `Capa` : `${a}${b <= N ? ` e ${b}` : ""} de ${N}`) : `${a} de ${N}`; carrega(); };
    const vai = (n, auto) => { const max = duplo ? folhas.length : folhas.length - 1; n = clamp(n, 0, max); if (!auto) tocou = true; if (n !== at) { at = n; pinta(true); } };
    const monta = () => { const d = innerWidth > 760; if (d === duplo) return; const p = duplo == null ? 1 : duplo ? Math.max(1, at * 2) : at + 1; duplo = d; timers.forEach(clearTimeout); timers.clear();
      folhas = []; if (d) for (let i = 1; i <= N; i += 2) folhas.push(h("div", { class: "fl" }, face(i, "fr"), face(i + 1, "vs"))); else for (let i = 1; i <= N; i++) folhas.push(h("div", { class: "fl" }, face(i, "fr"), h("span", { class: "pg vs" })));
      livro.classList.toggle("duplo", d); livro.replaceChildren(...folhas); at = d ? Math.floor(p / 2) : p - 1; pinta(false); };
    monta(); addEventListener("resize", monta);
    barra.addEventListener("input", () => vai(+barra.value));
    livro.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); vai(at + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); vai(at - 1); } });
    let x0 = null; livro.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
    livro.addEventListener("pointerup", (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 36) return vai(at + (dx < 0 ? 1 : -1)); const r = livro.getBoundingClientRect(); vai(at + (e.clientX - r.left > r.width / 2 ? 1 : -1)); });
    livro.addEventListener("dragstart", (e) => e.preventDefault());
    // abre sozinho na primeira vez que aparece, para mostrar que é um livro
    if (!RM) { let foi = false; vista(livro, () => { if (foi) return; foi = true; [900, 2300].forEach((t, i) => setTimeout(() => { if (!tocou) vai(i + 1, true); }, t)); }, null, 0.5); }
    return h("section", { class: "blk ag ag-cat" }, h("div", { class: "wrap" }, cab(s), h("div", { class: "palco" }, livro), h("div", { class: "ctl" }, ant, h("div", { class: "md" }, cont, barra), prox)));
  };

  /* ---------- uniforme: três fotos na mesma linha ---------- */
  R.agUniforme = (s) => h("section", { class: "blk ag ag-uni" }, h("div", { class: "wrap" }, cab(s), window.FT.uniforme(s.images)));

  /* ---------- frota: uma van vai, a outra volta ---------- */
  R.agFrota = (s) => {
    const p = h("div", { class: "ag-vans" }, h("figure", {}, img("van-1.webp", "Van da AgroFort, lateral com a origem e a linha de produtos", "", 1024, 646)), h("figure", {}, img("van-2.webp", "Van da AgroFort, lateral com todos os queijos e o QR Code", "", 1024, 646)));
    onScroll(p, (b, vh) => p.style.setProperty("--t", (1 - ease(clamp((vh - b.top) / (vh * 0.5)))).toFixed(3)));
    return h("section", { class: "blk ag ag-fro" }, h("div", { class: "wrap" }, cab(s), p));
  };

  /* acabamento das seções que já existiam: entrada dos blocos e ícones no lugar de caracteres */
  window.FT.refina = (root) => {
    root.querySelectorAll(".blk.board .bd").forEach((b) => { [...b.children].forEach((c, i) => c.style.setProperty("--i", i)); b.classList.add("ag-bd"); entra(b, 0.12); });
    root.querySelectorAll(".board button, .board [role=button]").forEach((b) => b.querySelectorAll("*").forEach((e) => { if (!e.children.length && e.textContent.trim() === "↻") e.replaceChildren(seta("", "M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6")); }));
    root.querySelectorAll('a[href*="grupo-fort"]').forEach((a) => { if (/^← /.test(a.textContent)) { a.textContent = a.textContent.replace("← ", ""); a.prepend(seta("esq", ARROWS.ESQ)); a.classList.add("ag-volta"); } });
  };
};
