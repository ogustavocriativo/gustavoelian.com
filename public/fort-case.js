/* Case Grupo Fort (gustavoelian.com/projetos/grupo-fort).
   Ideia da página: "Fort" tem a mesma proporção em todos os logos, então fica parado na tela enquanto as marcas trocam em volta.
   Os vetores saem dos arquivos oficiais (FortDiesel.pdf, ID Fort Tintas.pdf, Fort Grupo.cdr). */
window.FortCase = (R, h, src) => {
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const IMG = "img/cases/grupo-fort/", AG = "img/cases/agrofort/";
  const $i = (f) => src((/^agrofort\//.test(f) ? "img/cases/" : IMG) + f);
  const pic = (f, alt, cls = "", w, ht) => h("img", { src: $i(f), alt: alt || "", class: cls, loading: "lazy", decoding: "async", width: w, height: ht, ...(alt ? {} : { "aria-hidden": "true" }) });
  // setas desenhadas (nada de caractere de texto)
  const seta = (cls, d) => h("span", { class: `ft-seta ${cls}`, "aria-hidden": "true", html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>` });
  const DIR = "M5 12h14M13 6l6 6-6 6", ESQ = "M19 12H5M11 18l-6-6 6-6", LADOS = "M9 7l-5 5 5 5M15 7l5 5-5 5";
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

  // três fotos sempre na mesma linha, entrando em sequência (usado também no case AgroFort)
  const uniforme = (list) => { const g = h("div", { class: "ft-uni" }, ...list.map(([f, alt], i) => h("figure", { style: `--i:${i}` }, h("img", { src: src(f), alt, loading: "lazy", decoding: "async" })))); if (io) requestAnimationFrame(() => io.observe(g)); else g.classList.add("in"); return g; };
  window.FT = { RM, clamp, ease, onScroll, rv, seta, uniforme, ARROWS: { DIR, ESQ, LADOS } };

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
      h("a", { class: "ft-back", href: "/#projetos" }, seta("esq", ESQ), "Todos os projetos"),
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
    const eq = s.sum, card = (cls, tag, sub, ...k) => h("figure", { class: `cx ${cls}` }, h("div", { class: "vz" }, ...k), h("figcaption", {}, h("b", {}, tag), sub));
    // comparador: varre sozinho com a rolagem até a pessoa assumir o controle
    const cmp = h("div", { class: "ft-cmp" }); let mao = false;
    const put = (v) => cmp.style.setProperty("--x", `${v}%`);
    const rg = h("input", { type: "range", min: "0", max: "100", value: "50", "aria-label": "Comparar o contorno oficial de Minas com o mapa da Fort Reboque", oninput: () => { mao = true; put(rg.value); } });
    cmp.append(pic("mapa-oficial.svg", "Contorno oficial de Minas Gerais", "of"), pic("minas.svg", "Mapa redesenhado da Minas Fort Reboque", "nv"), h("i", { class: "pg", "aria-hidden": "true" }, seta("lados", LADOS)), rg); put(50);
    onScroll(cmp, (b, vh) => { if (mao) return; const t = clamp((vh * 0.85 - b.top) / (vh * 0.75)); const v = t < 0.6 ? 96 - 92 * ease(t / 0.6) : 4 + 46 * ease((t - 0.6) / 0.4); put(v.toFixed(1)); rg.value = v; });
    return h("section", { class: "blk ft ft-ter" }, h("div", { class: "wrap" },
      h("div", { class: "hd" }, h("div", {}, rv(h("span", { class: "ft-eye" }, s.eyebrow)), rv(h("h2", {}, s.title))), h("div", {}, ...s.text.map((t, i) => rv(h("p", {}, t), i)))),
      h("div", { class: "ft-soma" },
        rv(card("m1", eq[0].t, eq[0].d, pic("mapa-oficial.svg", "Contorno oficial de Minas Gerais"))), h("i", { class: "op mais", "aria-label": "mais" }, "+"),
        rv(card("m2", eq[1].t, eq[1].d, pic("peruacu.webp", "", "ft0", 720, 1280), pic("bruxao.webp", "Formação rochosa conhecida como Bruxão, na Caverna do Peruaçu", "bx", 699, 904)), 2), h("i", { class: "op igual", "aria-label": "igual a" }, "="),
        rv(card("m3", eq[2].t, eq[2].d, pic("minas.svg", "Mapa redesenhado da Minas Fort Reboque")), 4)),
      h("div", { class: "ft-cmp-w" }, h("h3", {}, s.cmp.t), cmp, h("div", { class: "lg2", "aria-hidden": "true" }, h("span", {}, s.cmp.a), h("span", {}, s.cmp.b)))));
  };

  const cap = (s, logo, alt, cls = "") => h("div", { class: `ft-cap ${cls}` }, pic(logo, alt, "ft-cl"), rv(h("h2", {}, s.title)), ...[].concat(s.text).map((t, i) => rv(h("p", {}, t), i)));

  /* ---------- AgroFort ---------- */
  R.ftAgro = (s) => h("section", { class: "blk ft ft-agro", id: "ft-agro" }, h("div", { class: "wrap" },
    h("div", { class: "ft-agro-g" }, h("div", { class: "ft-mf" }, pic("agro.webp", "AgroFort", "ft-cl"), rv(h("p", { class: "ey" }, s.kicker)), rv(h("h2", {}, ...s.title.map((t) => h("span", {}, t)))), h("div", { class: "vs" }, ...s.lines.map((t, i) => rv(h("p", {}, t), i))), rv(h("p", { class: "fm" }, s.close), 3), h("a", { class: "ft-btn", href: "/projetos/agrofort" }, "Abrir a página da AgroFort", seta("dir", DIR))),
      rv(h("figure", { class: "pk" }, h("a", { href: "/projetos/agrofort", tabindex: "-1" }, pic("agrofort/embalagens.jpg", "Embalagens de pão de queijo Dona Janu e Seu Peruá")))),
      rv(h("figure", { class: "vn" }, h("a", { href: "/projetos/agrofort", tabindex: "-1" }, pic("agrofort/van-1.webp", "Van adesivada da AgroFort"))), 1),
      rv(h("figure", { class: "bd" }, h("a", { href: "/projetos/agrofort", tabindex: "-1" }, pic("agrofort/backdrop-agrofort.jpg", "Painel de evento com o mosaico da AgroFort"))), 2)),
    s.uniforme ? h("div", {}, uniforme(s.uniforme.images), rv(h("p", { class: "ft-uni-t" }, s.uniforme.text))) : null));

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
    const st = h("div", { class: "ft-st", "data-e": "0" }, h("div", { class: "at b" }, brush, h("div", { class: "ln" }, ...lines)),
      h("div", { class: "at l" }, h("p", { class: "ant" }, h("img", { src: $i("2000-express.svg"), alt: "2000 Express", decoding: "async" }), h("span", {}, s.before)), vec("tintas-neg.svg", "marca", "Fort Tintas")),
      h("div", { class: "at s" }, vec("tintas-slogan.svg", "slogan", "A vida tem a cor que você pinta")));
    const pin = h("div", { class: "ft-pinc" }, st), N = 12;
    // 0 a 4: o ícone se pinta; 5 a 8: o nome se monta; 9 a 11: a frase da campanha (mesma ordem do PDF de apresentação)
    pinned(pin, (p) => { const P = p * (N + 0.4);
      [1, 2, 3, 4].forEach((k) => brush.style.setProperty(`--l${k}`, `${((1 - ease(clamp(P - k + 0.35))) * 100).toFixed(1)}%`));
      const e = Math.min(N - 1, Math.floor(P + 0.1)); if (st.dataset.e !== String(e)) st.dataset.e = String(e);
      lines.forEach((l, i) => l.classList.toggle("on", i === Math.min(e, 4))); });
    if (RM) lines.forEach((l) => l.classList.add("on"));
    const fac = h("figure", { class: "ft-fac" }, pic("fachada.webp", "Fachada da Fort Tintas de dia"), pic("fachada-noite.webp", "Fachada da Fort Tintas à noite, com o letreiro aceso", "nt"));
    const btn = h("button", { type: "button", class: "ft-luz", "aria-pressed": "false", onclick: () => { const on = fac.classList.toggle("on"); btn.setAttribute("aria-pressed", String(on)); btn.lastChild.textContent = on ? "Apagar o letreiro" : "Acender o letreiro"; } }, h("i", { "aria-hidden": "true" }), "Acender o letreiro");
    fac.append(btn);
    return h("section", { class: "ft ft-tin", id: "ft-tintas" }, pin,
      h("div", { class: "blk rx" }, h("div", { class: "wrap" },
        h("div", { class: "ft-tin-a" }, ...s.text.map((t, i) => rv(h("p", {}, t), i))),
        s.real ? h("div", { class: "ft-real" }, h("div", { class: "t" }, rv(h("h3", {}, s.real.title)), rv(h("p", {}, s.real.text), 1)), ...s.real.images.map(([f, alt], i) => rv(h("figure", {}, pic(f, alt)), i))) : null,
        h("div", { class: "ft-mk" }, ...s.mocks.map((m, i) => rv(h("figure", { class: `k${i}` }, pic(m.f, m.t), h("figcaption", {}, m.t)), i % 2)), fac))));
  };

  /* ---------- Fort Diesel ---------- */
  R.ftDiesel = (s) => {
    const art = vec("diesel-cena.svg", "painel grande", "Fort Diesel: o quadro do trator que se afasta até virar o ícone do logo");
    const items = s.steps.map((x, i) => h("li", { class: i ? "" : "on" }, h("b", {}, x.t), h("span", {}, x.d)));
    const st = h("div", { class: "ft-st", "data-e": "0" }, h("div", { class: "wrap" }, h("div", { class: "tx" }, h("h2", {}, s.title), h("ol", {}, ...items)), h("div", { class: "qd" }, art)));
    const pin = h("div", { class: "ft-die-p" }, st), n = items.length;
    if (RM) { items.forEach((l) => l.classList.add("on")); st.dataset.e = String(n - 2); } else st.dataset.e = "-1";
    // camadas entram por etapa; na última, o enquadramento abre e mostra o logo inteiro
    let ze = -1;
    pinned(pin, (p) => { const P = p * (n + 0.5), at = Math.min(n - 1, Math.floor(P));
      if (st.dataset.e !== String(at)) { st.dataset.e = String(at); items.forEach((l, i) => l.classList.toggle("on", i === at)); }
      const z = ease(clamp((P - (n - 1)) / 0.9)); if (z !== ze) { ze = z; art.querySelector("svg")?.setAttribute("viewBox", `7.6 ${(12.6 - 1.2 * z).toFixed(2)} ${(40.9 + 242.6 * z).toFixed(2)} ${(31.2 + 2.4 * z).toFixed(2)}`); } });
    return h("section", { class: "ft ft-die", id: "ft-diesel" }, pin,
      h("div", { class: "blk foto" }, pic("trator.webp", "", "bg"), h("div", { class: "wrap" }, rv(h("h3", {}, s.call)), h("div", { class: "as" }, pic("diesel-neg.webp", "Fort Diesel"), h("p", {}, s.sign)))));
  };

  /* ---------- Fort Reboque: o nome chega puxado ---------- */
  R.ftReboque = (s) => {
    const A = h("i", { class: "a" }), B = h("i", { class: "b" }), C = h("i", { class: "cb" });
    const tow = h("div", { class: "ft-tow", role: "img", "aria-label": "Minas Fort Reboque" }, C, A, h("i", { class: "bs" }, B));
    tow.style.setProperty("--lg", `url('${$i("reboque.webp")}')`);
    const road = h("div", { class: "ft-road", "aria-hidden": "true" });
    const cena = h("div", { class: "cena" }, h("div", { class: "wrap" }, tow), road), call = h("p", { class: "call" }, s.call);
    const st = h("div", { class: "rs" }, vec("minas.svg", "fundo"), h("div", { class: "wrap" }, h("div", { class: "g" }, h("h2", {}, s.title), h("div", {}, ...s.text.map((t) => h("p", {}, t))))), cena, h("div", { class: "wrap" }, call));
    const sec = h("section", { class: "ft ft-reb", id: "ft-reboque" }, st);
    const seg = (p, a, b) => ease(clamp((p - a) / (b - a))), mix = (a, b, t) => a + (b - a) * t;
    // enguiçado > chega o reboque > engata > puxa > marca montada (posições em % da largura do logo)
    pinned(sec, (p) => {
      const sai = seg(p, 0.14, 0.4), vem = seg(p, 0.26, 0.52), engata = seg(p, 0.52, 0.6), puxa = seg(p, 0.62, 0.68), segue = seg(p, 0.65, 0.76);
      const big = innerWidth < 821 ? 3.1 : 2.1;
      const bx = mix(mix(-37, 5, sai), 0, segue), ax = mix(mix(-112, -4, vem), 0, puxa), sc = mix(big, 1, sai), rot = mix(mix(3, 7, engata), 0, segue);
      tow.style.transform = `scale(${mix(0.9, 1, segue)})`;
      A.style.transform = `translateX(${ax}%)`; B.style.transform = `translateX(${bx}%) scale(${sc}) rotate(${rot}deg)`;
      C.style.left = `${72.4 + ax}%`; C.style.width = `${Math.max(0, (2.2 + bx - ax) * engata)}%`; C.style.opacity = engata > 0 && segue < 1 ? 1 : 0;
      sec.classList.toggle("pisca", p < 0.6); sec.classList.toggle("anda", p > 0.24 && p < 0.52 || p > 0.66); sec.classList.toggle("fim", p > 0.78); });
    if (RM) sec.classList.add("fim");
    return sec;
  };

  /* ---------- Center Fort Pátio: o volante gira, o pino não ---------- */
  R.ftCenter = (s) => {
    const vol = vec("volante.svg", "volante escuro grande", "Ícone da Center Fort Pátio: um volante com um pino de localização no centro");
    const sec = h("section", { class: "blk ft ft-cen", id: "ft-center" }, vec("volante.svg", "eco"), h("div", { class: "wrap" }, vol,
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
