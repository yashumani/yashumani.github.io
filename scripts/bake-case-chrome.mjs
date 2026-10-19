// Bakes the case-study table of contents, review stamp, and heading ids into
// static HTML so they are present at first paint instead of being inserted by
// js/main-core.js after it (which caused layout shift). Run after content or
// heading changes:  npm run bake:chrome
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch {}
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const pages = [
  ...fs.readdirSync(path.join(root, 'projects')).filter(f => f.endsWith('.html')).map(f => `projects/${f}`),
  ...fs.readdirSync(path.join(root, 'blogs')).filter(f => f.endsWith('.html') && f !== 'index.html').map(f => `blogs/${f}`)
];

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function nthIndex(source, tag, n) {
  const re = new RegExp('<' + tag + '(?=[\\s>/])', 'gi');
  let match;
  let i = -1;
  while ((match = re.exec(source))) { i += 1; if (i === n) return match.index; }
  return -1;
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const report = [];
for (const rel of pages) {
  const file = path.join(root, rel);
  let source = fs.readFileSync(file, 'utf8');
  if (!/<main[^>]*class="[^"]*case-study-wrap/.test(source)) continue;

  // Positions in document order from the static (no-JS) DOM.
  const staticCtx = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await staticCtx.newPage();
  await staticPage.goto(`${base}/${rel}`);
  const layout = await staticPage.evaluate(() => {
    const main = document.querySelector('main.case-study-wrap');
    const all = [...document.querySelectorAll('h2')];
    const top = [...main.children].filter(n => n.tagName === 'H2');
    const anchor = main.querySelector('.case-hero-meta, .stats-line, .case-metrics');
    const next = anchor && anchor.nextElementSibling;
    const copy = [...main.children].filter(n => /^(H1|H2|P)$/.test(n.tagName) && !n.classList.contains('case-review-stamp'))
      .map(n => ({ tag: n.tagName.toLowerCase(), n: [...document.getElementsByTagName(n.tagName)].indexOf(n), inner: n.innerHTML }));
    return {
      copy,
      headingOrder: top.map(h => all.indexOf(h)),
      hasToc: Boolean(main.querySelector('.case-toc')),
      hasStamp: Boolean(main.querySelector('.case-review-stamp')),
      stampBefore: next ? { tag: next.tagName.toLowerCase(), n: [...document.getElementsByTagName(next.tagName)].indexOf(next) } : null
    };
  });
  await staticCtx.close();
  if (!layout.headingOrder.length) continue;

  // Final state after every runtime script, including content sync.
  const liveCtx = await browser.newContext();
  const live = await liveCtx.newPage();
  await live.goto(`${base}/${rel}`, { waitUntil: 'networkidle' });
  await live.waitForTimeout(2500);
  const state = await live.evaluate(() => {
    const main = document.querySelector('main.case-study-wrap');
    const headings = [...main.children].filter(n => n.tagName === 'H2').map(h => ({
      id: h.id,
      number: (h.querySelector('.case-section-number') || {}).textContent || '',
      title: ((h.querySelector('.case-section-title') || h).textContent || '').trim()
    }));
    const stamp = main.querySelector('.case-review-stamp');
    const copy = [...main.children].filter(n => /^(H1|H2|P)$/.test(n.tagName) && !n.classList.contains('case-review-stamp'))
      .map(n => ({ tag: n.tagName.toLowerCase(), text: ((n.querySelector('.case-section-title') || n).textContent || '').replace(/\s+/g, ' ').trim() }));
    return { headings, copy, stamp: stamp ? stamp.textContent.trim() : '' };
  });
  await liveCtx.close();
  if (state.headings.length !== layout.headingOrder.length) throw new Error(`${rel}: heading count changed at runtime`);

  const changes = [];
  const skipped = [];
  if (layout.copy.length === state.copy.length && layout.copy.every((c, i) => c.tag === state.copy[i].tag)) {
    for (let i = layout.copy.length - 1; i >= 0; i -= 1) {
      const staticNode = layout.copy[i];
      const plain = staticNode.inner.match(/^(\s*<span class="(?:paper|case)-section-number">[^<]*<\/span>)?([^<]*)$/);
      const currentText = (plain ? plain[2] : '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
      const liveText = state.copy[i].text;
      if (!plain) {
        const staticText = staticNode.inner.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
        if (staticText !== liveText) skipped.push(`${staticNode.tag}#${staticNode.n}`);
        continue;
      }
      if (currentText === liveText) continue;
      const at = nthIndex(source, staticNode.tag, staticNode.n);
      const open = source.indexOf('>', at) + 1;
      const close = source.indexOf('</' + staticNode.tag + '>', open);
      source = source.slice(0, open) + (plain[1] || '') + escapeHtml(liveText) + source.slice(close);
      changes.push('copy');
    }
  } else {
    skipped.push('copy sequence differs');
  }
  if (state.stamp && layout.stampBefore) {
    const stamp = `<p class="case-review-stamp">${escapeHtml(state.stamp)}</p>`;
    if (layout.hasStamp) {
      source = source.replace(/<p class="case-review-stamp">[\s\S]*?<\/p>/, stamp);
    } else {
      const tagName = layout.stampBefore.tag;
      const at = nthIndex(source, tagName, layout.stampBefore.n);
      if (at !== -1) source = source.slice(0, at) + stamp + source.slice(at);
    }
    changes.push('stamp');
  }

  if (state.headings.length >= 3) {
    const toc = '<nav class="case-toc" aria-label="On this page"><span>On this page</span><ol>' +
      state.headings.map(h => `<li><a href="#${h.id}"><span>${escapeHtml(h.number)}</span><span>${escapeHtml(h.title)}</span></a></li>`).join('') +
      '</ol></nav>';
    if (layout.hasToc) {
      source = source.replace(/<nav class="case-toc"[\s\S]*?<\/nav>/, toc);
    } else {
      const at = nthIndex(source, 'h2', layout.headingOrder[0]);
      source = source.slice(0, at) + toc + source.slice(at);
    }
    changes.push('toc');
  }

  // Pin ids on headings (walk backwards so offsets stay valid).
  for (let i = layout.headingOrder.length - 1; i >= 0; i -= 1) {
    const at = nthIndex(source, 'h2', layout.headingOrder[i]);
    const close = source.indexOf('>', at);
    const tag = source.slice(at, close + 1);
    const id = state.headings[i].id;
    if (!id) continue;
    const updated = /\sid="[^"]*"/.test(tag) ? tag.replace(/\sid="[^"]*"/, ` id="${id}"`) : tag.replace('<h2', `<h2 id="${id}"`);
    if (updated !== tag) { source = source.slice(0, at) + updated + source.slice(close + 1); changes.push('ids'); }
  }

  fs.writeFileSync(file, source);
  report.push(`${rel}: ${[...new Set(changes)].join(', ') || 'unchanged'}${skipped.length ? ' | runtime-only (markup, not baked): ' + skipped.join(' ') : ''}`);
}
await browser.close();
server.close();
console.log(report.join('\n'));
