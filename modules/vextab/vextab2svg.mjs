#!/usr/bin/env node
// Render VexTab source (grammar v2) to SVG or PNG (by out extension): vextab2svg in.vextab out.svg|out.png [width]
// Reads stdin / writes stdout when args are "-" or omitted.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';

const [inp = '-', out = '-', width = '700'] = process.argv.slice(2);
if (inp === '--help' || inp === '-h') {
  console.log('usage: vextab2svg in.vextab [out.svg] [width]   ("-" = stdin/stdout)');
  process.exit(0);
}
const src = readFileSync(inp === '-' ? 0 : inp, 'utf8');

const fontDir = join(dirname(createRequire(import.meta.url).resolve('vexflow')), '../esm/src/fonts');
const fontData = (file) => readFileSync(join(fontDir, file), 'utf8').match(/'(data:[^']+)'/)[1];
// Register fonts with the canvas so text metrics (TAB clef etc.) are measured correctly
const { GlobalFonts } = await import('@napi-rs/canvas');
for (const [fam, f] of [['Bravura', 'bravura.js'], ['Academico', 'academico.js']])
  GlobalFonts.register(Buffer.from(fontData(f).split(',')[1], 'base64'), fam);

const dom = new JSDOM('<!doctype html><div id="c"></div>', { pretendToBeVisual: true });
for (const k of Object.getOwnPropertyNames(dom.window)) {
  if (!(k in globalThis) || ['navigator'].includes(k)) {
    try { globalThis[k] = dom.window[k]; } catch {}
  }
}
const { parseScore, renderScore } = await import('vextab/browser');
const host = dom.window.document.getElementById('c');
try {
  renderScore(host, parseScore(src), { width: Number(width) });
} catch (e) {
  console.error(`vextab2svg: ${e.message}`); // message only: stack/source dumps are unreadable
  process.exit(1);
}

const svg = host.querySelector('svg');
svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
// White background so it stays legible in dark themes
const png = out.toLowerCase().endsWith('.png');
svg.insertAdjacentHTML('afterbegin', '<rect width="100%" height="100%" fill="white"/>');
if (png) {
  // Fonts are already registered with the canvas, so no embedding needed; 2x for crisp text
  const { createCanvas, loadImage } = await import('@napi-rs/canvas');
  const img = await loadImage(Buffer.from(svg.outerHTML));
  const canvas = createCanvas(img.width * 2, img.height * 2);
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.drawImage(img, 0, 0);
  writeFileSync(out, canvas.toBuffer('image/png'));
  process.exit(0);
}
// SVG: embed the SMuFL fonts (notation glyphs are <text>), else viewers show blank staves
const face = (family, file) => `@font-face{font-family:${family};src:url(${fontData(file)})}`;
svg.insertAdjacentHTML('afterbegin', `<style>${face('Bravura', 'bravura.js')}${face('Academico', 'academico.js')}</style>`);
const text = svg.outerHTML;
out === '-' ? process.stdout.write(text) : writeFileSync(out, text);
