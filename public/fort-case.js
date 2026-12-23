/* Case Grupo Fort (gustavoelian.com/projetos/grupo-fort).
   Ideia da página: "Fort" tem a mesma proporção em todos os logos, então fica parado na tela enquanto as marcas trocam em volta.
   Os vetores saem dos arquivos oficiais (FortDiesel.pdf, ID Fort Tintas.pdf, Fort Grupo.cdr). */
window.FortCase = (R, h, src) => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IMG = "img/cases/grupo-fort/", AG = "img/cases/agrofort/";
  const $i = (f) => src((/^agrofort\//.test(f) ? "img/cases/" : IMG) + f);
  const pic = (f, alt, cls = "", w, ht) => h("img", { src: $i(f), alt: alt || "", class: cls, loading: "lazy", decoding: "async", width: w, height: ht, ...(alt ? {} : { "aria-hidden": "true" }) });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => t * t * (3 - 2 * t);
  // vetor embutido na página: cada parte tem classe própria e pode ser animada
  const vec = (f, cls, label) => {
    const el = h("span", { class: `ft-vec ${cls || ""}`, ...(label ? { role: "img", "aria-label": label } : { "aria-hidden": "true" }) });
    fetch($i(f)).then((r) => r.text()).then((t) => { el.innerHTML = t; el.dispatchEvent(new Event("pronto")); }).catch(() => {});
    return el;
  };
  // rolagem: uma única leitura por quadro para todos os trechos
  const jobs = []; let tick = 0;
  const run = () => { tick = 0; const vh = innerHeight; for (const j of jobs) { const b = j.el.getBoundingClientRect(); if (b.bottom < -vh * 0.5 || b.top > vh * 1.5) { if (j.seen) continue; } j.seen = true; j.fn(b, vh); } };
  const ask = () => { tick ||= requestAnimationFrame(run); };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
  const onScroll = (el, fn) => { if (RM) return; jobs.push({ el, fn }); ask(); setTimeout(ask, 300); };
  // progresso de um trecho "preso": 0 quando encosta no topo, 1 quando solta
  const pinned = (el, fn) => onScroll(el, (b, vh) => fn(clamp(-b.top / Math.max(1, b.height - vh))));
  const io = "IntersectionObserver" in window && !RM ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.2 }) : null;
  const rv = (el, i = 0) => { el.classList.add("ft-rv"); el.style.setProperty("--d", `${i * 90}ms`); if (io) requestAnimationFrame(() => io.observe(el)); else el.classList.add("in"); return el; };

  // medidas do "Fort" dentro de cada arquivo oficial: [largura do arquivo, x do F, largura de Fort, base do F]
  const M = { "grupo.webp": [976, 2, 974, 367], "agro.webp": [2134, 825, 1308, 493], "tintas-neg.svg": [360, 0.97, 141.5, 55.7], "diesel.svg": [283, 45.4, 75.6, 30.2], "reboque.webp": [1192, 652, 214, 107.5], "center.webp": [1182, 560, 217, 86] };
  const lock = (f, alt) => { const [w, x, fw, base] = M[f]; return h("img", { class: "ft-lock", src: $i(f), alt, decoding: "async", style: `--w:${(w / fw).toFixed(4)};--x:${(x / fw).toFixed(4)};--b:${(base / fw).toFixed(4)}` }); };
  const ICON = {
    grupo: () => null,
    agro: () => pic("agro-icone.webp", "", "flor"),
    tintas: () => vec("tintas-pincel.svg", "pincel claro"),
    diesel: () => vec("diesel-painel.svg", "painel"),
    reboque: () => vec("minas.svg", "minas claro"),
    center: () => vec("volante.svg", "volante escuro"),
  };

  /* ---------- abertura ---------- */
  R.ftHero = (s) => h("section", { class: "blk ft ft-hero" },
    h("div", { class: "wrap ft-hero-t" },
      h("a", { class: "ft-back", href: "/#projetos" }, "← Todos os projetos"),
      h("div", { class: "ft-hero-g" },
        h("div", {}, h("span", { class: "ft-eye" }, s.eyebrow), h("h1", {}, s.title)),
        h("p", {}, s.lead))),
    h("nav", { class: "ft-bars", "aria-label": "Marcas do grupo" }, ...s.brands.map((b, i) => h("a", { class: `ft-bar b-${b.id}`, href: `#ft-${b.id}`, style: `--i:${i}` },
      h("span", { class: "ic" }, ICON[b.id]()), h("span", { class: "tx" }, h("b", {}, b.name), h("small", {}, b.what))))));

  /* ---------- o sistema: "Fort" parado, universos passando ---------- */
  R.ftSistema = (s) => {
    const panels = s.panels.map((p, i) => h("div", { class: `ft-pn b-${p.id}`, style: `z-index:${i + 1}` },
      h("div", { class: "ic" }, ICON[p.id]()),
      p.big ? h("p", { class: "big" }, p.big) : null,
      lock(p.logo, p.alt), h("p", { class: "cap" }, p.cap)));
    const stage = h("div", { class: "ft-stage" }, ...panels, h("div", { class: "ft-guides", "aria-hidden": "true" }, h("i", { class: "l" }), h("i", { class: "r" }), h("i", { class: "b" })));
    const sec = h("section", { class: "ft ft-sis", "aria-label": s.label, style: `--n:${panels.length}` }, stage);
    const n = panels.length - 1;
    pinned(sec, (p) => { const P = p * (n + 0.35);
      panels.forEach((el, i) => { if (!i) return; const t = ease(clamp((P - (i - 1) - 0.3) / 0.7)); el.style.setProperty("--c", `${((1 - t) * 100).toFixed(2)}%`); el.style.visibility = t > 0 ? "visible" : "hidden"; });
      sec.style.setProperty("--giro", `${(P * 90).toFixed(1)}deg`); });
    return sec;
  };

  /* ---------- território ---------- */
  R.ftTerritorio = (s) => {
    const map = h("div", { class: "ft-map", role: "img", "aria-label": s.alt, style: `--m:url('${$i("minas.svg")}');--f:url('${$i("peruacu.webp")}')` }, h("i", { class: "foto" }), h("i", { class: "cor" }));
    onScroll(map, (b, vh) => map.style.setProperty("--p", ease(clamp((vh * 0.62 - b.top) / (vh * 0.6))).toFixed(3)));
    return h("section", { class: "blk ft ft-ter" }, h("div", { class: "wrap ft-ter-g" },
      h("div", { class: "tx" }, rv(h("span", { class: "ft-eye" }, s.eyebrow)), rv(h("h2", {}, s.title)), ...s.text.map((t, i) => rv(h("p", {}, t), i))),
      h("figure", {}, pic("peruacu.webp", s.photoAlt, "", 720, 1280), h("figcaption", {}, s.caption)),
      map));
  };

  const cap = (s, logo, alt, cls = "") => h("div", { class: `ft-cap ${cls}` }, pic(logo, alt, "ft-cl"), rv(h("h2", {}, s.title)), ...[].concat(s.text).map((t, i) => rv(h("p", {}, t), i)));

  /* ---------- AgroFort ---------- */
  R.ftAgro = (s) => h("section", { class: "blk ft ft-agro", id: "ft-agro" }, h("div", { class: "wrap" },
    h("div", { class: "ft-agro-g" }, h("div", {}, cap(s, "agro.webp", "AgroFort"), h("a", { class: "ft-btn", href: "/projetos/agrofort" }, "Ver o case da AgroFort")),
      pic("agrofort/flor-linha.svg", "", "deco"),
      rv(h("figure", { class: "pk" }, pic("agrofort/embalagens.jpg", "Embalagens de pão de queijo Dona Janu e Seu Peruá"))),
      rv(h("figure", { class: "vn" }, pic("agrofort/van.jpg", "Van adesivada da AgroFort")), 1),
      rv(h("figure", { class: "bd" }, pic("agrofort/backdrop-agrofort.jpg", "Painel de evento com o mosaico da AgroFort")), 2)),
    s.uniforme ? h("div", { class: "ft-uni" }, ...s.uniforme.images.map(([f, alt], i) => rv(h("figure", {}, h("img", { src: src(f), alt, loading: "lazy", decoding: "async" })), i)), h("p", {}, s.uniforme.text)) : null));

  /* ---------- pódio do Prêmio Queijo Brasil: as medalhas viram e mostram o queijo ---------- */
  const agSeal = "img/cases/agrofort/ill/selo.webp";
  R.ftPodio = (s) => {
    const med = s.medals.map((m, i) => { const b = h("button", { type: "button", class: `md ${m.id}`, "aria-pressed": "false", "aria-label": `Medalha de ${m.id}, ${s.edition}. Virar para ver o queijo.`, onclick: () => b.setAttribute("aria-pressed", String(b.classList.toggle("vira"))) },
      h("span", { class: "gira", style: `--i:${i}` }, pic(`agrofort/podio/${m.id}.webp`, "", "fr", 820, 820), h("span", { class: "vs" }, pic(`agrofort/podio/${m.back}.webp`, "", "", 560, 560)))); return b; });
    const cl = h("div", { class: "ft-med" }, ...med);
    if (io) requestAnimationFrame(() => io.observe(cl)); else cl.classList.add("in");
    return h("section", { class: "blk ft ft-pod", id: "ft-podio", style: `--bgp:url('${$i("agrofort/podio/fundo.webp")}')` }, h("div", { class: "wrap" },
      h("div", { class: "tx" },
        h("img", { class: "selo", src: src(agSeal), alt: "AgroFort", loading: "lazy", decoding: "async" }),
        h("h2", { "aria-label": s.title }, h("span", { class: "a", "aria-hidden": "true" }, h("span", {}, "Pelo 2", h("sup", {}, "o"), " ano"), h("span", {}, h("i", {}, "consecutivo "), "no")), h("span", { class: "p", "aria-hidden": "true" }, "PÓDIO"), h("span", { class: "b", "aria-hidden": "true" }, "dos melhores queijos do ", h("em", {}, "Brasil"))),
        h("ul", {}, ...s.cheeses.map((c, i) => rv(h("li", {}, pic(`agrofort/podio/${c.f}.svg`, c.alt)), i))),
        h("p", { class: "nt" }, s.note)),
      h("div", { class: "lado" }, cl, h("p", { class: "dica" }, s.hint), pic("agrofort/podio/premio.webp", "Prêmio Queijo Brasil", "pq", 567, 180))));
  };

  /* ---------- Fort Tintas ---------- */
  R.ftTintas = (s) => {
    const brush = vec("tintas-pincel.svg", "pincel", "Ícone da Fort Tintas: um pincel com quatro pinceladas");
    const lines = s.lines.map((t) => h("p", {}, t));
    const pin = h("div", { class: "ft-pinc" }, h("div", { class: "ft-st" }, brush, h("div", { class: "ln" }, ...lines)));
    if (RM) lines.forEach((l) => l.classList.add("on"));
    pinned(pin, (p) => { const P = p * 5.2;
      [1, 2, 3, 4].forEach((k) => brush.style.setProperty(`--l${k}`, `${((1 - ease(clamp(P - k + 0.35))) * 100).toFixed(1)}%`));
      const at = Math.min(lines.length - 1, Math.floor(P + 0.15)); lines.forEach((l, i) => l.classList.toggle("on", i === at)); });
    const fac = h("figure", { class: "ft-fac" }, pic("fachada.webp", "Fachada da Fort Tintas de dia"), pic("fachada-noite.webp", "Fachada da Fort Tintas à noite, com o letreiro aceso", "nt"));
    const btn = h("button", { type: "button", class: "ft-luz", "aria-pressed": "false", onclick: () => { const on = fac.classList.toggle("on"); btn.setAttribute("aria-pressed", String(on)); btn.lastChild.textContent = on ? "Apagar o letreiro" : "Acender o letreiro"; } }, h("i", { "aria-hidden": "true" }), "Acender o letreiro");
    fac.append(btn);
    return h("section", { class: "ft ft-tin", id: "ft-tintas" }, pin,
      h("div", { class: "blk rx" }, h("div", { class: "wrap" },
        h("div", { class: "ft-tin-a" }, h("div", {}, rv(h("p", { class: "antes" }, s.before)), rv(pic("tintas-neg.svg", "Fort Tintas", "ft-lg"), 1), ...s.text.map((t, i) => rv(h("p", { class: "tx" }, t), i + 1))),
          rv(pic("tintas-slogan.svg", "A vida tem a cor que você pinta", "ft-sl"), 2)),
        s.real ? h("div", { class: "ft-real" }, h("div", { class: "t" }, rv(h("h3", {}, s.real.title)), rv(h("p", {}, s.real.text), 1)), ...s.real.images.map(([f, alt], i) => rv(h("figure", {}, pic(f, alt)), i))) : null,
        h("div", { class: "ft-mk" }, ...s.mocks.map((m, i) => rv(h("figure", { class: `k${i}` }, pic(m.f, m.t), h("figcaption", {}, m.t)), i % 2)), fac))));
  };

  /* ---------- Fort Diesel ---------- */
  R.ftDiesel = (s) => {
    const art = vec("diesel-painel.svg", "painel grande", "Ícone da Fort Diesel: um trator diante de campos ondulados com o sol ao fundo");
    const items = s.steps.map((x, i) => h("li", { class: i ? "" : "on" }, h("b", {}, x.t), h("span", {}, x.d)));
    const pin = h("div", { class: "ft-die-p" }, h("div", { class: "ft-st" }, h("div", { class: "wrap" }, h("div", { class: "tx" }, h("h2", {}, s.title), h("ol", {}, ...items)), h("div", { class: "qd" }, art))));
    if (RM) items.forEach((l) => l.classList.add("on")); else art.dataset.e = "0";
    pinned(pin, (p) => { const at = Math.min(items.length - 1, Math.floor(p * items.length * 0.999)); art.dataset.e = String(at); items.forEach((l, i) => l.classList.toggle("on", i === at)); });
    return h("section", { class: "ft ft-die", id: "ft-diesel" }, pin,
      h("div", { class: "blk foto" }, pic("trator.webp", "", "bg"), h("div", { class: "wrap" }, rv(h("h3", {}, s.call)), h("div", { class: "as" }, pic("diesel-neg.webp", "Fort Diesel"), h("p", {}, s.sign)))));
  };

  /* ---------- Fort Reboque: o nome chega puxado ---------- */
  R.ftReboque = (s) => {
    const tow = h("div", { class: "ft-tow", role: "img", "aria-label": "Minas Fort Reboque" }, h("i", { class: "a" }), h("i", { class: "b" }));
    tow.style.setProperty("--lg", `url('${$i("reboque.webp")}')`);
    onScroll(tow, (b, vh) => { const t = clamp((vh * 0.96 - b.top) / (vh * 0.4)); tow.style.setProperty("--a", (1 - ease(clamp(t / 0.8))).toFixed(3)); tow.style.setProperty("--b", (1 - ease(clamp((t - 0.12) / 0.88))).toFixed(3)); });
    return h("section", { class: "blk ft ft-reb", id: "ft-reboque" }, vec("minas.svg", "fundo"), h("div", { class: "wrap" },
      h("div", { class: "g" }, rv(h("h2", {}, s.title)), h("div", {}, ...s.text.map((t, i) => rv(h("p", {}, t), i)))), tow), h("div", { class: "ft-road", "aria-hidden": "true" }),
      h("div", { class: "wrap" }, rv(h("p", { class: "call" }, s.call))));
  };

  /* ---------- Center Fort Pátio: o volante gira, o pino não ---------- */
  R.ftCenter = (s) => {
    const vol = vec("volante.svg", "volante escuro grande", "Ícone da Center Fort Pátio: um volante com um pino de localização no centro");
    const sec = h("section", { class: "blk ft ft-cen", id: "ft-center" }, h("div", { class: "vagas", "aria-hidden": "true" }), h("div", { class: "wrap" }, vol,
      h("div", { class: "tx" }, pic("center.webp", "Center Fort Pátio", "ft-lg"), rv(h("h2", {}, s.title)), ...s.text.map((t, i) => rv(h("p", {}, t), i)), rv(h("p", { class: "call" }, s.call), 2))));
    onScroll(sec, (b, vh) => sec.style.setProperty("--giro", `${(clamp((vh - b.top) / (vh + b.height)) * 300 - 150).toFixed(1)}deg`));
    return sec;
  };

  /* ---------- juntas ---------- */
  R.ftJuntas = (s) => h("section", { class: "blk ft ft-jun" }, h("div", { class: "wrap" },
    h("div", { class: "hd" }, rv(h("h2", {}, s.title)), rv(h("p", {}, s.text), 1)),
    h("figure", { class: "ps" }, pic("posto.webp", "Estudo de posto de combustível com a marca Fort e os ícones das empresas na testeira", "", 1024, 474), h("figcaption", {}, s.cap1)),
    h("figure", { class: "cd" }, pic("cordao.webp", "Estudo de crachá com cordão que reúne os ícones das empresas", "", 861, 320), h("figcaption", {}, s.cap2)),
    h("div", { class: "sg" }, pic("grupo-empresa.webp", "Empresa Grupo Fort", "gp"), h("ul", {}, ...["agro", "tintas", "diesel", "reboque", "center"].map((k) => h("li", { class: `b-${k}` }, ICON[k]()))))));

  /* ---------- cores e ficha ---------- */
  R.ftCores = (s) => h("section", { class: "ft ft-cor", "aria-label": "Cores do sistema" }, ...s.sets.map((g) => h("div", { class: "g" }, h("b", {}, g.n), h("div", { class: "bs" }, ...g.c.map(([c, ink]) => h("i", { style: `background:${c};color:${ink || "#fff"}` }, h("span", {}, c)))))));
  R.ftFim = (s) => h("section", { class: "blk ft ft-fim" }, h("div", { class: "wrap" }, rv(h("p", { class: "jan" }, h("b", {}, s.a), h("span", {}, s.b))),
    h("dl", {}, ...s.items.map((x) => h("div", {}, h("dt", {}, x.k), h("dd", {}, x.v))))));
};
