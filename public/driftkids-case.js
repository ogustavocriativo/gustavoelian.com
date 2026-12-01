/* Case DriftKids (gustavoelian.com/projetos/driftkids).
   Seções próprias, no visual da marca: blocos de cor chapada, contorno preto, sombra dura e ícones em pixel.
   A demonstração roda o app de verdade (/demos/driftkids/): o celular e o painel dividem os dados do navegador,
   então uma locação feita no celular aparece no painel do dono. Nada sai do aparelho de quem testa. */
window.DriftCase = (R, h, src) => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IMG = "img/cases/driftkids/";
  const ico = (n, cls = "") => h("img", { class: `drk-ico ${cls}`, src: src(`${IMG}icones/${n}.svg`), alt: "", "aria-hidden": "true", loading: "lazy", decoding: "async" });
  const arr = (t) => (t == null ? [] : Array.isArray(t) ? t : [t]);
  const head = (s, cls = "") => h("div", { class: `drk-head ${cls}` },
    s.eyebrow ? h("span", { class: "drk-eye" }, s.eyebrow) : null,
    s.title ? h("h2", {}, s.title) : null,
    ...arr(s.text).map((t) => h("p", {}, t)));
  // revela com "pop" quando entra na tela
  const io = "IntersectionObserver" in window && !RM ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 }) : null;
  const rv = (el, i = 0) => { el.classList.add("drk-rv"); el.style.setProperty("--d", `${i * 70}ms`); if (io) requestAnimationFrame(() => io.observe(el)); else el.classList.add("in"); return el; };
  // roda só quando visível
  const whenVisible = (el, start, stop) => {
    if (!("IntersectionObserver" in window)) return start();
    new IntersectionObserver((es) => (es[0].isIntersecting ? start() : stop?.())).observe(el);
  };
  // cor de fundo de cada tela (para a barra de status do iPhone acompanhar o app)
  const SB = { "01-inicio": "#3DD5F7", "02-local": "#F9B8E3", "03-triciclo": "#4DF59B", "04-tempo": "#F2F55A", "05-cadastro": "#C9C2FF", "06-termo": "#FFFFFF", "07-pagamento": "#3DD5F7", "08-checkout": "#1E5E6E", "09-confirmado": "#F2F55A", "10-corrida": "#4DF59B", "11-aviso": "#4DF59B", "12-tempo-extra": "#F2F55A", "13-tempo-esgotado": "#4DF59B", "14-fim": "#F9B8E3" };
  const sbar = () => h("div", { class: "drk-sb", "aria-hidden": "true" }, h("b", {}, "9:41"), h("span", { class: "drk-sb-ic" }, h("i", { class: "sig" }), h("i", { class: "wifi" }), h("i", { class: "bat" })));
  const phone = (inner, cls = "", sb = true) => h("div", { class: `drk-phone ${cls}` }, h("div", { class: "drk-screen" }, sb ? sbar() : null, inner, h("span", { class: "drk-notch", "aria-hidden": "true" })));

  /* ---------- abertura ---------- */
  R.dkHero = (s) => {
    const shots = s.screens.map((f, i) => h("img", { src: src(`${IMG}telas/${f}.webp`), alt: i ? "" : "Tela do app DriftKids", class: i ? "" : "on", decoding: "async", ...(i ? { loading: "lazy", "aria-hidden": "true" } : { fetchpriority: "high" }) }));
    const tag = h("span", { class: "drk-steptag" }, s.labels[0]);
    const ph = phone(h("div", { class: "drk-shots" }, ...shots), "hero");
    ph.style.setProperty("--sb", SB[s.screens[0]] || "#3DD5F7");
    let k = 0, iv = 0;
    if (!RM && shots.length > 1) whenVisible(ph, () => { clearInterval(iv); iv = setInterval(() => { if (document.hidden) return; shots[k].classList.remove("on"); k = (k + 1) % shots.length; shots[k].classList.add("on"); ph.style.setProperty("--sb", SB[s.screens[k]] || "#3DD5F7"); tag.textContent = s.labels[k] || ""; tag.animate?.([{ transform: "translateY(8px) rotate(-3deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.9,.3,1.3)" }); }, 2300); }, () => clearInterval(iv));
    const floats = ["estrela", "coracao", "eletrico", "bandeira", "tempo"].map((n, i) => h("span", { class: `drk-float f${i}`, "aria-hidden": "true" }, ico(n)));
    return h("section", { class: "blk drk drk-hero" },
      h("div", { class: "drk-checker", "aria-hidden": "true" }),
      h("div", { class: "wrap drk-hero-g" },
        h("div", { class: "drk-hero-tx" },
          h("a", { class: "drk-back", href: "/#projetos" }, "← Todos os projetos"),
          h("img", { class: "drk-logo", src: src(`${IMG}marca-cor.png`), alt: "DriftKids", width: 1400, height: 503 }),
          h("span", { class: "drk-eye" }, s.eyebrow),
          h("h1", {}, ...s.title.map((t, i) => h("span", { class: "drk-line", style: `--i:${i}` }, t))),
          h("p", { class: "drk-lead" }, s.lead),
          h("div", { class: "drk-pills" }, ...s.chips.map((c, i) => h("span", { class: `drk-pill c${i % 5}` }, c))),
          h("div", { class: "drk-ctas" },
            h("a", { class: "drk-btn", href: "#drk-demo" }, ico("eletrico"), "Testar o app agora"),
            h("a", { class: "drk-btn alt", href: "#drk-marca" }, "Ver a marca"))),
        h("div", { class: "drk-hero-ph" }, ...floats, ph, tag)));
  };

  /* ---------- faixa corrida ---------- */
  R.dkMarquee = (s) => {
    const set = () => s.items.flatMap((t, i) => [h("span", {}, t), h("i", { "aria-hidden": "true" }, ico(["estrela", "eletrico", "bandeira", "coracao"][i % 4]))]);
    return h("section", { class: "drk drk-mq", "aria-label": s.items.join(", ") }, h("div", { class: "drk-mq-run", "aria-hidden": "true" }, ...set(), ...set()));
  };

  /* ---------- desafio e números ---------- */
  R.dkContext = (s) => h("section", { class: "blk drk drk-ctx" }, h("div", { class: "wrap" },
    h("div", { class: "drk-ctx-g" },
      rv(head(s)),
      h("div", { class: "drk-stats" }, ...s.stats.map((st, i) => rv(h("div", { class: `drk-stat c${i % 5}` }, h("b", {}, st.n), h("span", {}, st.l)), i)))),
    h("div", { class: "drk-ba" }, ...s.compare.map((c, i) => rv(h("div", { class: `drk-ba-c ${i ? "after" : "before"}` },
      h("span", { class: "drk-ba-k" }, c.k), h("ul", {}, ...c.items.map((t) => h("li", {}, t)))), i)))));

  /* ---------- entrega final: app no ar + tutorial ---------- */
  R.dkDelivery = (s) => h("section", { class: "blk drk drk-dlv" }, h("div", { class: "wrap" },
    h("div", { class: "drk-dlv-g" },
      rv(head(s)),
      h("div", { class: "drk-dlv-cta" },
        ...s.links.map((l, i) => rv(h("a", { class: `drk-btn ${l.style || ""}`, href: l.href, ...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {}), ...(l.download ? { download: "" } : {}) }, l.ic ? ico(l.ic) : null, l.t), i)),
        s.note ? h("p", { class: "drk-note" }, s.note) : null)),
    h("div", { class: "drk-stats drk-dlv-s" }, ...s.stats.map((st, i) => rv(h("div", { class: `drk-stat c${i % 5}` }, h("b", {}, st.n), h("span", {}, st.l)), i)))));

  /* ---------- jornada do pai: celular fixo, telas trocam com a rolagem ---------- */
  R.dkJourney = (s) => {
    const imgs = s.steps.map((st, i) => h("img", { src: src(`${IMG}telas/${st.img}.webp`), alt: st.t, class: i ? "" : "on", loading: "lazy", decoding: "async" }));
    const ph = phone(h("div", { class: "drk-shots" }, ...imgs), "sticky");
    ph.style.setProperty("--sb", SB[s.steps[0].img] || "#3DD5F7");
    const counter = h("span", { class: "drk-count" }, `01 / ${String(s.steps.length).padStart(2, "0")}`);
    const items = s.steps.map((st, i) => h("li", { class: "drk-st", style: `--sc:${st.c}`, "data-i": String(i) },
      h("span", { class: "drk-st-n" }, String(i + 1).padStart(2, "0")),
      h("div", {}, h("h3", {}, st.t), h("p", {}, st.d), st.tags ? h("div", { class: "drk-pills sm" }, ...st.tags.map((x) => h("span", { class: "drk-pill" }, x))) : null),
      h("img", { class: "drk-st-shot", src: src(`${IMG}telas/${st.img}.webp`), alt: "", loading: "lazy", decoding: "async", "aria-hidden": "true" })));
    const sec = h("section", { class: "blk drk drk-jr", style: `--jc:${s.steps[0].c}` }, h("div", { class: "wrap" },
      rv(head(s)),
      h("div", { class: "drk-jr-g" }, h("div", { class: "drk-jr-ph" }, ph, counter), h("ol", { class: "drk-jr-list" }, ...items))));
    let cur = 0;
    const set = (i) => { if (i === cur) return; imgs[cur].classList.remove("on"); items[cur].classList.remove("on"); cur = i; imgs[i].classList.add("on"); items[i].classList.add("on"); ph.style.setProperty("--sb", SB[s.steps[i].img] || "#fff"); sec.style.setProperty("--jc", s.steps[i].c); counter.textContent = `${String(i + 1).padStart(2, "0")} / ${String(s.steps.length).padStart(2, "0")}`; };
    items[0].classList.add("on");
    if ("IntersectionObserver" in window) {
      const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(+e.target.dataset.i); }), { rootMargin: "-45% 0px -45% 0px" });
      requestAnimationFrame(() => items.forEach((it) => o.observe(it)));
    }
    return sec;
  };

  /* ---------- demonstração ao vivo ---------- */
  R.dkDemo = (s) => {
    const url = (m) => `/demos/driftkids/?embed=${m}`;
    const fPai = h("iframe", { title: "App do pai DriftKids (demonstração)", loading: "lazy", "data-src": url("pai"), allow: "vibrate" });
    const fDono = h("iframe", { title: "Painel do dono DriftKids (demonstração)", loading: "lazy", "data-src": url("dono") });
    const boot = () => [fPai, fDono].forEach((f) => { if (!f.src) f.src = f.dataset.src; });
    const scaler = h("div", { class: "drk-lap-scr" }, fDono);
    const fit = () => { const w = scaler.clientWidth; if (w) scaler.style.setProperty("--k", String(w / 1280)); };
    const mode = (m) => { stage.dataset.m = m; tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === m))); requestAnimationFrame(fit); };
    const tabs = h("div", { class: "drk-seg", role: "group", "aria-label": "Escolha a tela" },
      h("button", { type: "button", "data-m": "pai", "aria-pressed": "true", onclick: () => mode("pai") }, ico("triciclo"), "App do pai"),
      h("button", { type: "button", "data-m": "dono", "aria-pressed": "false", onclick: () => mode("dono") }, ico("painel"), "Painel do dono"));
    const reset = h("button", { type: "button", class: "drk-btn alt sm", onclick: () => { try { ["dk_state", "dk_me", "dk_live"].forEach((k) => localStorage.removeItem(k)); } catch {} [fPai, fDono].forEach((f) => { f.src = f.dataset.src + "&r=" + Date.now(); }); } }, "Recomeçar a demonstração");
    const stage = h("div", { class: "drk-stage", "data-m": "pai" },
      h("div", { class: "drk-dev pai" }, phone(fPai, "demo", false), h("span", { class: "drk-dev-l" }, "Celular do pai · leu o QR do totem")),
      h("div", { class: "drk-dev dono" }, h("div", { class: "drk-lap" }, h("div", { class: "drk-lap-bar" }, h("i", {}), h("i", {}), h("i", {}), h("span", {}, "driftkids.pro/gestao")), scaler), h("span", { class: "drk-dev-l" }, "Painel do dono · em tempo real")));
    const sec = h("section", { class: "blk drk drk-demo", id: "drk-demo" }, h("div", { class: "wrap" },
      h("div", { class: "drk-demo-top" }, rv(head(s)), h("ol", { class: "drk-how" }, ...s.how.map((t, i) => rv(h("li", {}, h("b", {}, String(i + 1)), t), i)))),
      h("div", { class: "drk-demo-bar" }, tabs, reset),
      stage,
      h("p", { class: "drk-note" }, s.note)));
    whenVisible(sec, () => { boot(); fit(); });
    addEventListener("resize", fit);
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(scaler);
    return sec;
  };

  /* ---------- marca ---------- */
  R.dkBrand = (s) => {
    const logos = h("div", { class: "drk-logos" },
      rv(h("figure", { class: "drk-lg big", style: "--b:#fff" }, h("img", { src: src(`${IMG}marca-cor.png`), alt: "Marca DriftKids colorida", loading: "lazy" }), h("figcaption", {}, "Principal · colorida"))),
      rv(h("figure", { class: "drk-lg", style: "--b:#F2F55A" }, h("img", { src: src(`${IMG}marca-mono.png`), alt: "Marca DriftKids monocromática", loading: "lazy" }), h("figcaption", {}, "Monocromática")), 1),
      rv(h("figure", { class: "drk-lg", style: "--b:#0B0B0F;--f:#fff" }, h("i", { class: "drk-mask", style: `--m:url(${src(`${IMG}marca-recorte.png`)});--c:#fff`, role: "img", "aria-label": "Marca DriftKids em negativo" }), h("figcaption", {}, "Negativa")), 2),
      ...["#3DD5F7", "#F9B8E3", "#4DF59B", "#C9C2FF"].map((c, i) => rv(h("figure", { class: "drk-lg sm", style: `--b:${c}` }, h("i", { class: "drk-mask", style: `--m:url(${src(`${IMG}marca-recorte.png`)});--c:#0B0B0F`, role: "img", "aria-label": "Marca DriftKids sobre cor de apoio" }), h("figcaption", {}, ["Sobre ciano", "Sobre rosa", "Sobre verde", "Sobre lilás"][i])), 3 + i)),
      rv(h("figure", { class: "drk-lg icon" }, h("img", { src: src(`${IMG}icone.png`), alt: "Ícone do app DriftKids", loading: "lazy" }), h("figcaption", {}, "Ícone do app")), 7));
    const pal = h("div", { class: "drk-pal" }, ...s.palette.map((p, i) => rv(h("div", { class: "drk-sw", style: `--b:${p.hex}${p.light ? ";--f:#fff" : ""}` },
      h("b", {}, p.name), h("span", {}, p.hex), h("small", {}, p.role)), i)));
    const type = rv(h("div", { class: "drk-type" },
      h("div", { class: "drk-aa" }, "Aa"),
      h("div", {}, h("b", {}, "Inter Tight"), h("p", {}, "ExtraBold 800 para títulos, números e botões. SemiBold 600 para textos, rótulos e campos."),
        h("div", { class: "drk-scale" }, ...s.scale.map((x) => h("div", {}, h("small", {}, x.k), h("span", { style: `font-size:${x.px}px` }, x.t)))))));
    const icons = h("div", { class: "drk-icons" }, ...s.icons.map((n, i) => rv(h("figure", {}, ico(n, "big"), h("figcaption", {}, n.replace(/-/g, " "))), i % 6)));
    const comps = rv(h("div", { class: "drk-comps" },
      h("span", { class: "drk-btn" }, "Quero alugar"), h("span", { class: "drk-btn yel" }, ico("alerta"), "Ativar avisos"), h("span", { class: "drk-btn alt" }, "Testar som"),
      h("span", { class: "drk-pill" }, "100% elétrico"), h("span", { class: "drk-pill hot" }, "mais pedido"), h("span", { class: "drk-pill c3" }, "1ª vez? PRIMEIRA"),
      h("span", { class: "drk-age" }, h("b", {}, "6+"), h("small", {}, "até 12a")),
      h("span", { class: "drk-timer" }, h("i", {}), "14:59")));
    return h("section", { class: "blk drk drk-brand", id: "drk-marca" }, h("div", { class: "wrap" },
      rv(head(s)), logos,
      h("div", { class: "drk-sub" }, h("h3", {}, "Paleta"), h("p", {}, s.paletteNote)), pal,
      h("div", { class: "drk-sub" }, h("h3", {}, "Tipografia")), type,
      h("div", { class: "drk-sub" }, h("h3", {}, "Ícones em pixel"), h("p", {}, s.iconsNote)), icons,
      h("div", { class: "drk-sub" }, h("h3", {}, "Componentes")), comps));
  };

  /* ---------- painel do dono ---------- */
  R.dkPanel = (s) => {
    const imgs = s.tabs.map((t, i) => h("img", { src: src(`${IMG}painel/${t.img}.webp`), alt: `Painel do dono: ${t.t}`, class: i ? "" : "on", loading: "lazy", decoding: "async" }));
    const cap = h("p", { class: "drk-pn-cap" }, s.tabs[0].d);
    let cur = 0, iv = 0, user = false;
    const go = (i) => { imgs[cur].classList.remove("on"); btns[cur].setAttribute("aria-pressed", "false"); cur = i; imgs[i].classList.add("on"); btns[i].setAttribute("aria-pressed", "true"); cap.textContent = s.tabs[i].d; };
    const btns = s.tabs.map((t, i) => h("button", { type: "button", "aria-pressed": String(!i), onclick: () => { user = true; clearInterval(iv); go(i); } }, ico(t.ic), t.t));
    const frame = h("div", { class: "drk-browser" }, h("div", { class: "drk-lap-bar" }, h("i", {}), h("i", {}), h("i", {}), h("span", {}, "driftkids.pro/gestao")), h("div", { class: "drk-pn-shots" }, ...imgs));
    const sec = h("section", { class: "blk drk drk-panel" }, h("div", { class: "wrap" },
      rv(head(s)), h("div", { class: "drk-pn-g" }, h("nav", { class: "drk-pn-tabs", "aria-label": "Telas do painel" }, ...btns), h("div", {}, rv(frame), cap))));
    if (!RM) whenVisible(sec, () => { if (user) return; clearInterval(iv); iv = setInterval(() => { if (!document.hidden) go((cur + 1) % imgs.length); }, 3400); }, () => clearInterval(iv));
    return sec;
  };

  /* ---------- o que foi entregue ---------- */
  R.dkFeatures = (s) => h("section", { class: "blk drk drk-feat" }, h("div", { class: "wrap" },
    rv(head(s)),
    h("div", { class: "drk-fg" }, ...s.items.map((it, i) => rv(h("article", { class: `drk-fc c${i % 5}` }, ico(it.ic, "big"), h("h3", {}, it.t), h("p", {}, it.d)), i % 4)))));


  /* ---------- cenas de palavra (referência: Discover / Own / Share): a rolagem troca palavra, cor e objetos ---------- */
  R.dkWords = (s) => {
    const scenes = s.scenes.map((sc, i) => {
      const items = (sc.items || []).map((it, j) => {
        const st = `left:${it.x}%;top:${it.y}%;--r:${it.r || 0}deg;--d:${j * 70}ms`;
        if (it.img) return h("figure", { class: "drk-w-card", style: `${st};--w:${it.w || 16}%;width:${it.w || 16}%` }, h("img", { src: src(`${IMG}telas/${it.img}.webp`), alt: "", loading: "lazy", decoding: "async" }));
        if (it.ic) return h("span", { class: "drk-w-tile", style: `${st};background:${it.b || "#fff"}` }, ico(it.ic, "big"));
        return h("span", { class: `drk-w-pill${it.dark ? " dark" : ""}`, style: st }, it.t);
      });
      const orbit = sc.orbit ? h("div", { class: "drk-orbit", "aria-hidden": "true" }, ...sc.orbit.map((n, j) => h("span", { class: "drk-w-tile o", style: `--a:${(j / sc.orbit.length) * 360}deg;background:${["#fff", "#F2F55A", "#F9B8E3", "#C9C2FF", "#3DD5F7"][j % 5]}` }, ico(n, "big")))) : null;
      return h("div", { class: "drk-scene", style: `--bg:${sc.bg}`, "data-i": String(i) },
        sc.logo ? h("img", { class: "drk-w-logo", src: src(`${IMG}marca-cor.png`), alt: "DriftKids" }) : h("h2", { class: "drk-word" }, sc.word),
        sc.sub ? h("p", { class: "drk-w-sub" }, sc.sub) : null, orbit, ...items);
    });
    const dots = h("div", { class: "drk-w-dots", "aria-hidden": "true" }, ...s.scenes.map(() => h("i")));
    const stage = h("div", { class: "drk-w-stage" }, ...scenes, dots);
    const sec = h("section", { class: "drk drk-words", style: `--n:${s.scenes.length}`, "aria-label": s.label || "Como funciona" }, stage);
    let cur = -1;
    const set = (i) => { if (i === cur) return; cur = i; scenes.forEach((x, k) => x.classList.toggle("on", k === i)); [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i)); stage.style.background = s.scenes[i].bg; };
    set(0);
    if (RM) { sec.classList.add("rm"); return sec; }
    const onScroll = () => { const r = sec.getBoundingClientRect(); const total = r.height - innerHeight; const p = Math.min(Math.max(-r.top / Math.max(total, 1), 0), 0.9999); set(Math.floor(p * s.scenes.length)); };
    addEventListener("scroll", onScroll, { passive: true }); requestAnimationFrame(onScroll);
    return sec;
  };

  /* ---------- lista cinética (referência: tags + entry/trades/hype) ---------- */
  R.dkList = (s) => {
    const words = s.words.concat(s.words.slice(0, 3));
    const col = h("div", { class: "drk-kl-col" }, ...words.map((w) => h("span", {}, w)));
    const sec = h("section", { class: "blk drk drk-kl", "aria-label": `${s.fixed}: ${s.words.join(", ")}` },
      h("div", { class: "drk-kl-in", "aria-hidden": "true" }, h("b", { class: "drk-kl-fix" }, s.fixed), h("div", { class: "drk-kl-win" }, col)),
      s.note ? h("p", { class: "drk-kl-note" }, s.note) : null);
    if (!RM) { let i = 0, iv = 0; const n = s.words.length;
      const step = () => { if (document.hidden) return; i++; col.style.transition = "transform .7s cubic-bezier(.7,0,.2,1)"; col.style.transform = `translateY(calc(${-i} * var(--lh)))`; if (i === n) setTimeout(() => { col.style.transition = "none"; i = 0; col.style.transform = "translateY(0)"; }, 760); };
      whenVisible(sec, () => { clearInterval(iv); iv = setInterval(step, 1300); }, () => clearInterval(iv)); }
    return sec;
  };

  /* ---------- fluxo de telas em perspectiva (referência: cartões em diagonal) ---------- */
  R.dkFlow = (s) => {
    const row = (list, k) => { const set = () => list.map((f) => h("figure", { class: "drk-fl-c" }, h("img", { src: src(f.startsWith("painel/") ? `${IMG}${f}.webp` : `${IMG}telas/${f}.webp`), alt: "", loading: "lazy", decoding: "async" })));
      return h("div", { class: `drk-fl-row r${k}` }, h("div", { class: "drk-fl-run" }, ...set(), ...set())); };
    return h("section", { class: "blk drk drk-flow", "aria-label": s.title || "Telas do app e do painel" },
      h("div", { class: "wrap" }, rv(head(s))),
      h("div", { class: "drk-fl-stage", "aria-hidden": "true" }, ...s.rows.map(row)));
  };

  /* ---------- ficha ---------- */
  R.dkCredits = (s) => h("section", { class: "blk drk drk-cred" }, h("div", { class: "wrap" },
    h("dl", {}, ...s.items.flatMap((x) => [h("dt", {}, x.k), h("dd", {}, x.v)])),
    h("p", { class: "drk-sign" }, "Desenvolvido por ", h("a", { href: "/" }, "@gustavoelian"))));
};
