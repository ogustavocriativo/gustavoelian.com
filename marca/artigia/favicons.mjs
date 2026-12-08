// Favicons PNG da artig.ia a partir das artes aprovadas (logotipo sobre a aura).
// Uso: node favicons.mjs && python3 favicons.py   → favicon/oficial/ e favicon/secundaria/
//
// Grandes (180, 192, 512, 1024): logotipo artig.I@ completo sobre a aura, quadrado cheio (iOS e Android arredondam).
// Pequenos (16, 32, 48): o logotipo vira ilegível abaixo de ~120 px, então entra o símbolo I@ sobre o núcleo da aura,
// em quadrado de cantos arredondados (fora dele, transparente) para ler em aba clara e escura.
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';

const A = new URL('./assets/', import.meta.url).pathname;
const OUT = new URL('./favicon/', import.meta.url).pathname;
const uri = (f, t) => `data:${t};base64,` + readFileSync(A + f).toString('base64');

// aura: arquivo extraído das aplicações aprovadas; tam/pos enquadram o núcleo escuro atrás das letras brancas
const VERSOES = {
  oficial:    { aura: 'aura-oficial.png',    logo: 'artigia-logotipo-oficial.svg',    simb: 'artigia-simbolo-oficial.svg',    tam: '150%', pos: '38% 52%', tamP: '210%', posP: '30% 50%' },
  secundaria: { aura: 'aura-secundaria.png', logo: 'artigia-logotipo-secundaria.svg', simb: 'artigia-simbolo-secundaria.svg', tam: '150%', pos: '72% 48%', tamP: '210%', posP: '78% 52%' },
};
const GRANDES = [1024, 512, 192, 180];
const PEQUENOS = [256]; // matriz do símbolo: favicons.py reduz para 48, 32 e 16 (Lanczos) e monta o .ico

function tela(v, n, pequeno) {
  const bg = `background:rgb(94 108 115) url(${uri(v.aura, 'image/png')}) ${pequeno ? v.posP : v.pos}/${pequeno ? v.tamP : v.tam} no-repeat`;
  const raio = pequeno ? `border-radius:${Math.round(n * .22)}px;` : '';
  // logotipo: 72% da largura (cabe no círculo seguro de 80% do ícone adaptável); símbolo: 62% da altura
  const marca = pequeno
    ? `<img src="${uri(v.simb, 'image/svg+xml')}" style="height:62%;width:auto;margin-top:2%">`
    : `<img src="${uri(v.logo, 'image/svg+xml')}" style="width:72%;height:auto">`;
  return `<style>html,body{margin:0;background:transparent}
  .t{width:${n}px;height:${n}px;${bg};${raio}display:grid;place-items:center;overflow:hidden}</style>
  <div class="t">${marca}</div>`;
}

const b = await chromium.launch();
const p = await b.newPage({ deviceScaleFactor: 1 });
for (const [nome, v] of Object.entries(VERSOES)) {
  mkdirSync(OUT + nome, { recursive: true });
  for (const n of [...GRANDES, ...PEQUENOS]) {
    const pequeno = PEQUENOS.includes(n);
    await p.setViewportSize({ width: n, height: n });
    await p.setContent(tela(v, n, pequeno));
    await p.waitForLoadState('networkidle');
    const arq = pequeno ? 'matriz-simbolo.png' : n === 180 ? 'apple-touch-icon.png' : `artigia-${n}.png`;
    await p.screenshot({ path: `${OUT}${nome}/${arq}`, omitBackground: true });
  }
}
await b.close();
console.log('favicons ok');
