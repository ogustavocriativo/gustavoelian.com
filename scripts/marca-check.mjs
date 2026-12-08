#!/usr/bin/env node
// Verificação da marca @gustavoelian (manual §11 e checklist §12).
// Uso: node scripts/marca-check.mjs <arquivos .css/.html ou pastas>...
// Sai com código 1 quando há erro; avisos não reprovam.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname, basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const TOKENS = join(dirname(fileURLToPath(import.meta.url)), "../public/marca/tokens.css");
const OFFICIAL_HUES = { "azul oficial": 222, "lima da Noite": 72 };
const MIN_HUE_GAP = 30, MIN_TEXT = 4.5;

// ---------- cor ----------
// aceita rgb(r g b), rgb(r, g, b) e, por compatibilidade, #hex; devolve [r,g,b] em 0–1 ou null
const parse = c => {
  c = (c || "").trim();
  let m = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i.exec(c);
  if (m) return [m[1], m[2], m[3]].map(n => +n / 255);
  m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
  if (!m) return null;
  const x = m[1].length === 3 ? m[1].split("").map(k => k + k).join("") : m[1];
  return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16) / 255);
};
const rgb = c => parse(c);
const fmt = c => { const v = parse(c); return v ? `rgb(${v.map(n => Math.round(n * 255)).join(" ")})` : c; };
const lum = h => { const [r, g, b] = rgb(h).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const hue = h => {
  const [r, g, b] = rgb(h), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!d) return null;
  const v = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (v * 60 + 360) % 360;
};
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };

// Exceções de matiz aprovadas pelo dono da marca. O contraste continua obrigatório.
// O arquivo declara a exceção num comentário: "marca-check: excecao-aprovada <app>".
const EXCECOES = [
  { app: "artig.ia", motivo: "cores oficiais LOGO-OFC/LOGO-SEC, aprovadas em 08/12/2026" },
];

// ---------- leitura de blocos :root e html.dark ----------
function vars(css, selector) {
  const out = {}, re = new RegExp(selector.replace(".", "\\.") + "\\s*\\{([^}]*)\\}", "g");
  for (const m of css.matchAll(re)) for (const d of m[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[d[1]] = d[2].trim();
  return out;
}
function resolve(map, v, depth = 0) {
  const m = /^var\((--[\w-]+)\)$/.exec(v || "");
  return m && depth < 8 ? resolve(map, map[m[1]], depth + 1) : v;
}

const tokCss = readFileSync(TOKENS, "utf8");
const light = vars(tokCss, ":root"), dark = { ...light, ...vars(tokCss, "html.dark") };
const theme = {
  Dia: { bg: resolve(light, light["--bg"]), card: resolve(light, light["--card"]) },
  Noite: { bg: resolve(dark, dark["--bg"]), card: resolve(dark, dark["--card"]) },
};

// ---------- arquivos ----------
const walk = p => statSync(p).isDirectory() ? readdirSync(p).flatMap(f => walk(join(p, f))) : [p];
const files = process.argv.slice(2).flatMap(walk).filter(f => [".css", ".html"].includes(extname(f)) && !f.endsWith("tokens.css"));
if (!files.length) { console.log("Uso: node scripts/marca-check.mjs <arquivos ou pastas do app>"); process.exit(2); }

const errors = [], warns = [], oks = [];
const err = (f, m) => errors.push(`${f}: ${m}`), warn = (f, m) => warns.push(`${f}: ${m}`);

for (const f of files) {
  const src = readFileSync(f, "utf8"), name = basename(f);
  const css = extname(f) === ".html" ? [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join("\n") : src;

  // 1. vaga da sub-marca: contraste e matiz nos dois temas
  const subL = vars(css, ":root"), subD = vars(css, "html.dark");
  if (Object.keys(subL).some(k => k.startsWith("--sub-"))) {
    const sets = { Dia: subL, Noite: { ...subL, ...subD } };
    if (!Object.keys(subD).some(k => k.startsWith("--sub-"))) err(name, "a vaga --sub-* precisa ser definida também em html.dark (tema Noite)");
    for (const [t, s] of Object.entries(sets)) {
      const ink = s["--sub-accent-ink"], on = s["--sub-on-accent"];
      if (!parse(ink)) { err(name, `${t}: --sub-accent-ink deve ser uma cor rgb(r g b)`); continue; }
      for (const [k, bgc] of Object.entries(theme[t])) {
        const c = contrast(ink, bgc);
        (c >= MIN_TEXT ? oks : errors).push(`${name}: ${t} · --sub-accent-ink ${fmt(ink)} sobre --${k} ${fmt(bgc)} = ${c.toFixed(2)}:1${c >= MIN_TEXT ? "" : ` (mínimo ${MIN_TEXT})`}`);
      }
      if (on) { const c = contrast(on, ink); (c >= MIN_TEXT ? oks : errors).push(`${name}: ${t} · texto ${fmt(on)} sobre o botão ${fmt(ink)} = ${c.toFixed(2)}:1${c >= MIN_TEXT ? "" : ` (mínimo ${MIN_TEXT})`}`); }
      const h = hue(ink);
      const exc = EXCECOES.find(e => new RegExp(`marca-check:\\s*excecao-aprovada\\s+${e.app.replace(".", "\\.")}`).test(src));
      if (exc) { oks.push(`${name}: ${t} · matiz: exceção aprovada (${exc.app} · ${exc.motivo})`); continue; }
      if (h === null) err(name, `${t}: a cor do app não pode ser neutra (cinza, preto ou branco)`);
      else for (const [label, ref] of Object.entries(OFFICIAL_HUES)) {
        const g = hueGap(h, ref);
        (g >= MIN_HUE_GAP ? oks : errors).push(`${name}: ${t} · matiz ${Math.round(h)}° a ${Math.round(g)}° do ${label}${g >= MIN_HUE_GAP ? "" : ` (mínimo ${MIN_HUE_GAP}°)`}`);
      }
    }
  }

  // 2. Azul luz (rgb 102 153 255) nunca em texto
  if (/(^|[;{\s])color\s*:\s*(#6699ff|rgb\(\s*102[\s,]+153[\s,]+255\s*\)|var\(--accent\))/im.test(css)) err(name, "Azul luz rgb(102 153 255) (--accent) usado como cor de texto; use --accent-ink ou --sub-accent-ink");

  // 3. cor solta fora de declaração de variável (a vaga e os tokens são os únicos lugares de cor)
  if (extname(f) === ".css" || /<style/.test(src)) {
    const loose = css.split("\n").filter(l => /#[0-9a-f]{3,8}\b|\brgba?\(\s*\d/i.test(l) && !/^\s*--[\w-]+\s*:/.test(l) && !/^\s*(\/\*|\*)/.test(l) && !/\{\s*--[\w-]+\s*:[^}]*\}/.test(l));
    if (loose.length) warn(name, `${loose.length} linha(s) com cor solta; troque por token. Ex.: ${loose[0].trim().slice(0, 90)}`);
  }

  // 4. HTML de app: tokens, título e endosso
  if (extname(f) === ".html") {
    if (!/marca\/tokens\.css/.test(src)) err(name, "não importa tokens.css");
    const title = (/<title>([^<]*)<\/title>/.exec(src) || [])[1] || "";
    if (!/· (por )?Gustavo Elian$/.test(title.trim())) err(name, `título "${title}" fora do padrão "Nome · por Gustavo Elian" (ou "Nome · Gustavo Elian" no nível 1)`);
    if (!/logo_gustavo\.png|class="[^"]*\bendorse\b/.test(src + "\n" + files.filter(x => x.endsWith(".css")).map(x => readFileSync(x, "utf8")).join("\n"))) err(name, "sem endosso visível (\"por\" + assinatura @gustavoelian)");
    if (!/lang="pt-BR"/.test(src)) warn(name, "falta lang=\"pt-BR\" no <html>");
    if (/outline\s*:\s*(none|0)/.test(src)) warn(name, "outline removido: garanta um foco visível substituto");
  }
}

for (const o of oks) console.log("✓ " + o);
for (const w of warns) console.log("! " + w);
for (const e of errors) console.log("✗ " + e);
console.log(`\n${errors.length ? "REPROVADO" : "APROVADO"} · ${errors.length} erro(s), ${warns.length} aviso(s), ${oks.length} verificação(ões) ok`);
process.exit(errors.length ? 1 : 0);
