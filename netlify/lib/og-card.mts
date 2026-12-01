// Cartão de prévia de link (1200×630) com a logo do cliente. Usado nas prévias e nas propostas.
import { Resvg } from "@resvg/resvg-js";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";
import { LOGO_LIGHT } from "./og-logo.mts";

export const esc = (s: string) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c] as string));

export function fontFiles() {
  const here = (() => { try { return path.dirname(fileURLToPath(import.meta.url)); } catch { return "."; } })(); // no Cloudflare as fontes vêm da memória
  const tries = [path.join(process.cwd(), "public/fonts"), path.join(here, "../../public/fonts"), path.join(here, "public/fonts")];
  const dir = tries.find((d) => fs.existsSync(path.join(d, "LTWave-Light.otf"))) || tries[0];
  return ["LTWave-Light.otf", "LTWave-Medium.otf"].map((f) => path.join(dir, f));
}

/** Detecta o tipo de imagem pelos primeiros bytes. */
export function sniff(b: Uint8Array): "png" | "jpeg" | "webp" | "" {
  if (b[0] === 0x89 && b[1] === 0x50) return "png";
  if (b[0] === 0xff && b[1] === 0xd8) return "jpeg";
  if (b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57) return "webp";
  return "";
}
export const dataUri = (b: ArrayBuffer | Uint8Array) => {
  const u = b instanceof Uint8Array ? b : new Uint8Array(b);
  return `data:image/${sniff(u) || "png"};base64,${Buffer.from(u).toString("base64")}`;
};

/** Quebra em linhas de no máximo `n` caracteres, equilibradas: mesma quantidade de linhas, larguras parecidas (regra editorial do site). */
function wrap(s: string, n: number, max = 2) {
  const base = greedy(s, n);
  if (base.length <= max && base.length > 1) {
    let lo = 1, hi = n;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (greedy(s, mid).length <= base.length) hi = mid; else lo = mid + 1; }
    const b = greedy(s, lo);
    if (b.length === base.length) return b;
  }
  return cut(base, max);
}
function cut(out: string[], max: number) {
  if (out.length > max) { out.length = max; out[max - 1] = out[max - 1].replace(/\s*\S*$/, "") + "…"; }
  return out;
}
function greedy(s: string, n: number) {
  const out: string[] = []; let cur = "";
  for (const w of String(s).split(/\s+/).filter(Boolean)) {
    if ((cur + " " + w).trim().length > n && cur) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  return out;
}

export interface Card { kicker: string; headline: string; sub?: string; cta: string; logo?: ArrayBuffer | Uint8Array | null; inset?: number; logoMode?: LogoMode }

/* Logo do cliente sempre em PNG branco (sem placa branca): o modo diz como transformar a arte em branco.
   alpha: arte com fundo transparente → silhueta branca; ink: arte escura sobre fundo claro → só a tinta vira branco;
   knockout: arte clara sobre fundo escuro (ex.: selo preto com letras brancas) → o fundo some e as letras ficam brancas. */
export type LogoMode = "alpha" | "ink" | "knockout";
export function logoMode(bytes: ArrayBuffer | Uint8Array): LogoMode {
  try {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><image href="${dataUri(bytes)}" width="64" height="64" preserveAspectRatio="xMidYMid meet"/></svg>`;
    const img: any = new Resvg(svg, { font: { fontFiles: [], loadSystemFonts: false } }).render();
    const px: Uint8Array = img.pixels;
    let opaque = 0, clear = 0, dark = 0, light = 0;
    for (let i = 0; i < px.length; i += 4) {
      const a = px[i + 3];
      if (a < 40) { clear++; continue; }
      opaque++;
      const l = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
      if (l < 0.3) dark++; else if (l > 0.7) light++;
    }
    if (!opaque) return "alpha";
    if (dark / opaque > 0.5 && light / opaque > 0.04) return "knockout";
    if (clear / (opaque + clear) > 0.08) return "alpha";
    return "ink";
  } catch { return "alpha"; }
}
const WHITE_FILTER: Record<LogoMode, string> = {
  alpha: "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0",
  ink: "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -0.2126 -0.7152 -0.0722 0 1",
  knockout: "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.2126 0.7152 0.0722 0 0",
};

export function cardSvg(c: Card) {
  const hasLogo = !!c.logo;
  const X = c.inset ?? 150; // 150: área segura (o WhatsApp corta as laterais da miniatura); 80 no e-mail
  const textW = hasLogo ? 20 : 26; // caracteres por linha
  const head = wrap(c.headline, textW, 3);
  const size = head.length > 2 ? 54 : 62;
  const kick = esc(String(c.kicker).slice(0, 34));
  const y0 = 190;
  const lines = head.map((l, i) => `<text x="${X}" y="${y0 + 80 + i * (size + 10)}" font-family="LT Wave" font-weight="300" font-size="${size}" fill="#F1F1EC" letter-spacing="-1.5">${esc(l)}</text>`).join("");
  const subY = y0 + 80 + (head.length - 1) * (size + 10) + 52;
  const sub = c.sub ? wrap(c.sub, hasLogo ? 32 : 48, hasLogo ? 2 : 1).map((l, i) => `<text x="${X + 2}" y="${subY + 20 + i * 36}" font-family="LT Wave" font-weight="300" font-size="28" fill="#B9BAB2">${esc(l)}</text>`).join("") : "";
  const mode = hasLogo ? c.logoMode || logoMode(c.logo as Uint8Array) : "alpha";
  const lx = 1200 - X - 300;
  const plate = hasLogo
    ? `<filter id="w" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${WHITE_FILTER[mode]}"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <image href="${dataUri(c.logo as Uint8Array)}" x="${lx}" y="160" width="300" height="300" preserveAspectRatio="xMidYMid meet" filter="url(#w)"/>` : "";
  const ctaX = X, ctaW = 300;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><radialGradient id="g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#C5DD63" stop-opacity=".5"/><stop offset=".5" stop-color="#56631C" stop-opacity=".22"/><stop offset="1" stop-color="#0A0A0B" stop-opacity="0"/></radialGradient>
  <linearGradient id="b" x1="0" x2="1"><stop offset="0" stop-color="#9DB441"/><stop offset="1" stop-color="#D3EA77"/></linearGradient></defs>
  <rect width="1200" height="630" fill="#0A0A0B"/>
  <circle cx="${hasLogo ? lx + 150 : 960}" cy="${hasLogo ? 310 : 210}" r="420" fill="url(#g)"/>
  ${plate}
  <image href="${LOGO_LIGHT}" x="${X}" y="68" width="240" height="44"/>
  <text x="${X}" y="${y0}" font-family="LT Wave" font-weight="500" font-size="34" fill="#D3EA77" letter-spacing="1">${kick}</text>
  ${lines}${sub}
  <rect x="${ctaX}" y="500" width="${ctaW}" height="80" rx="40" fill="url(#b)"/>
  <text x="${ctaX + 130}" y="550" text-anchor="middle" font-family="LT Wave" font-weight="500" font-size="26" fill="#0A0A0B">${esc(c.cta)}</text>
  <path d="M${ctaX + 242} 540h26M${ctaX + 258} 530l10 10-10 10" stroke="#0A0A0B" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

export function renderCard(c: Card) {
  return new Resvg(cardSvg(c), { font: { fontFiles: fontFiles(), loadSystemFonts: false, defaultFontFamily: "LT Wave" }, fitTo: { mode: "width", value: 1200 } }).render().asPng();
}

export const hash = (s: string) => { let x = 5381; for (const ch of s) x = ((x << 5) + x + ch.charCodeAt(0)) >>> 0; return x.toString(36); };

/** Mude ao alterar o desenho do cartão: invalida as imagens já guardadas. */
export const CARD_V = "6";
