// PNG transparente a partir dos SVG de brand-assets/logo/svg. Uso: node raster.mjs <svg> <png>
import { chromium } from 'playwright';
import { readdirSync, readFileSync } from 'node:fs';
const [dir, out] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({deviceScaleFactor:1});
for (const f of readdirSync(dir).filter(f => f.endsWith('.svg'))) {
  const svg = readFileSync(dir + '/' + f, 'utf8'); const vb = /viewBox="([^"]+)"/.exec(svg)[1].split(/\s+/).map(Number);
  const alturas = f.includes('icone') ? [16,32,180,192,512,1024] : f.includes('simbolo') ? [32,192,512] : [150,600];
  for (const h of alturas) {
    const w = Math.round(vb[2] * h / vb[3]);
    await p.setViewportSize({width:w, height:h});
    await p.setContent('<style>html,body{margin:0;background:transparent}svg{display:block;width:'+w+'px;height:'+h+'px}</style>' + svg);
    await p.screenshot({path: out + '/' + f.replace('.svg','') + '-' + h + 'px.png', omitBackground:true});
  }
}
await b.close();
