// Generates a stacked, phone-width drawing for every hand-drawn mechanism
// diagram (.mechanism-figure that is not generated at runtime) and writes it
// next to the wide drawing as <svg class="mechanism-svg mf-narrow">. Both
// drawings share data-step numbers, so js/mechanism-diagram.js steps them
// together and css/mechanism.css shows the narrow one below 700px.
// Rerun after editing a hand-drawn diagram:  npm run build:narrow
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = fs.readdirSync(path.join(root, 'projects')).filter(f => f.endsWith('.html')).map(f => `projects/${f}`)
  .filter(rel => /class="mechanism-svg[ "]/.test(fs.readFileSync(path.join(root, rel), 'utf8')));

const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch {}
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    const type = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' }[path.extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': type });
    res.end(data);
  });
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const W = 360;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function wrap(str, max) {
  const out = []; let line = '';
  str.split(' ').forEach(word => {
    const next = line ? line + ' ' + word : word;
    if (next.length > max && line) { out.push(line); line = word; } else line = next;
  });
  if (line) out.push(line);
  return out;
}

function draw(model, markerId, labelIds) {
  let y = 10;
  let body = '';
  let lastBand = null;
  model.steps.forEach((step, i) => {
    if (step.band && step.band !== lastBand) {
      y += lastBand === null ? 8 : 14;
      body += `<text class="m-band" x="20" y="${y}">${esc(step.band)}</text>`;
      y += 12;
      lastBand = step.band;
    }
    const title = wrap(step.title, 40);
    const detail = step.detail ? wrap(step.detail, 50).slice(0, 4) : [];
    const h = 24 + title.length * 15 + detail.length * 13 + 8;
    const cls = ['m-node', 'mf-cell'].concat(step.kinds).join(' ');
    body += `<g class="${cls}" data-step="${step.n}"><rect x="20" y="${y}" width="${W - 40}" height="${h}" rx="6"/>`;
    body += `<text class="m-new mf-left" x="32" y="${y + 16}">${String(step.n).padStart(2, '0')}</text>`;
    title.forEach((line, k) => { body += `<text class="m-hd mf-left" x="32" y="${y + 32 + k * 15}">${esc(line)}</text>`; });
    detail.forEach((line, k) => { body += `<text class="m-tag mf-left" x="32" y="${y + 32 + title.length * 15 + k * 13}">${esc(line)}</text>`; });
    body += '</g>';
    y += h;
    if (i < model.steps.length - 1) {
      const next = model.steps[i + 1].n;
      const x = W / 2;
      body += `<g class="m-edge" data-step="${next}"><line x1="${x}" y1="${y + 2}" x2="${x}" y2="${y + 22}" marker-end="url(#${markerId})"/><circle class="m-dot" r="3"><animateMotion dur="1.2s" repeatCount="indefinite" path="M${x},${y + 2} L${x},${y + 22}"/></circle></g>`;
      y += 26;
    }
  });
  if (model.rail) {
    const lines = wrap(model.rail, 52);
    const h = 16 + lines.length * 13;
    body += `<g class="m-rail"><rect x="20" y="${y + 16}" width="${W - 40}" height="${h}" rx="6"/>`;
    lines.forEach((line, k) => { body += `<text x="${W / 2}" y="${y + 16 + 20 + k * 13}">${esc(line)}</text>`; });
    body += '</g>';
    y += 16 + h;
  }
  y += 10;
  return `<svg class="mechanism-svg mf-narrow" viewBox="0 0 ${W} ${y}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${labelIds}">` +
    `<defs><marker id="${markerId}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="mk-accent"/></marker></defs>` +
    body + '</svg>';
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const report = [];
for (const rel of pages) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/${rel}`);
  const figures = await page.evaluate(() => [...document.querySelectorAll('.mechanism-figure:not(.flow-mechanism)')].map(fig => {
    const svg = fig.querySelector('svg.mechanism-svg:not(.mf-narrow)');
    const clean = t => (t || '').replace(/\s+/g, ' ').trim();
    const bands = [...svg.querySelectorAll(':scope > text.m-band')].map(t => ({ y: t.getBBox().y, text: clean(t.textContent).replace(/\s*\(.*\)\s*$/, '').replace(/^\d+\s*·\s*/, '') }));
    const byStep = {};
    svg.querySelectorAll('.m-node[data-step]').forEach(g => {
      const n = Number(g.getAttribute('data-step'));
      (byStep[n] = byStep[n] || []).push(g);
    });
    const steps = Object.keys(byStep).map(Number).sort((a, b) => a - b).map(n => {
      const groups = byStep[n];
      const top = Math.min(...groups.map(g => g.getBBox().y));
      const band = bands.filter(b => b.y < top + 4).pop();
      // Box names (headings and plain labels) form the title; small tags and verdict labels form the detail.
      const names = [];
      const tags = [];
      groups.forEach(g => g.querySelectorAll('text').forEach(t => {
        const s = clean(t.textContent);
        if (!s) return;
        const isTag = t.matches('.m-tag, .m-new, .m-ok, .m-ask, .m-no');
        const bucket = isTag ? tags : names;
        if (!bucket.includes(s)) bucket.push(s);
      }));
      const title = names.join(' · ');
      const rest = tags;
      const kinds = [...new Set(groups.flatMap(g => [...g.classList].filter(c => c === 'm-draft' || c === 'm-cert')))];
      const stage = groups.map(g => g.getAttribute('data-stage')).find(Boolean) || '';
      return { n, band: band ? band.text : '', title, detail: rest.join(' · '), kinds, stage };
    });
    const rail = svg.querySelector('.m-rail text');
    const labelledby = svg.getAttribute('aria-labelledby') || '';
    const marker = (svg.querySelector('marker') || {}).id || 'mk';
    return { steps, rail: rail ? clean(rail.textContent) : '', labelledby, marker };
  }));
  await page.close();
  if (!figures.length) continue;

  let html = fs.readFileSync(path.join(root, rel), 'utf8');
  html = html.replace(/<svg class="mechanism-svg mf-narrow"[\s\S]*?<\/svg>/g, '');
  let index = 0;
  html = html.replace(/(<svg class="mechanism-svg)( mf-wide)?("[\s\S]*?<\/svg>)/g, (match, open, wide, rest) => {
    const model = figures[index++];
    if (!model) return match;
    return open + ' mf-wide' + rest + draw(model, model.marker + '-narrow', model.labelledby);
  });
  fs.writeFileSync(path.join(root, rel), html);
  report.push(`${rel}: ${figures.map(f => f.steps.length + ' steps').join(', ')}`);
}
await browser.close();
server.close();
console.log(report.join('\n'));
