// Renders a 1200x630 share card per public page and wires og:image /
// twitter:image to it. Rerun after adding a page or changing a title:
//   npm run build:social
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://yashumani.github.io/';
const outDir = path.join(root, 'assets', 'social');
fs.mkdirSync(outDir, { recursive: true });

const pages = [
  'index.html', 'resume.html', 'professional-profile.html', 'blogs/index.html',
  ...fs.readdirSync(path.join(root, 'projects')).filter(f => f.endsWith('.html')).map(f => `projects/${f}`),
  ...fs.readdirSync(path.join(root, 'blogs')).filter(f => f.endsWith('.html') && f !== 'index.html').map(f => `blogs/${f}`)
];

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function cardFor(rel, html) {
  const rawTitle = decode((html.match(/<title>([^<]*)<\/title>/) || [])[1] || 'Yashu Sharma');
  let title = rawTitle.replace(/\s*[|—–-]\s*Yashu Sharma\s*$/, '').trim();
  let kicker = 'Portfolio';
  if (rel.startsWith('projects/')) kicker = 'Case study';
  else if (rel === 'blogs/index.html') kicker = 'Writing';
  else if (rel.startsWith('blogs/')) kicker = 'Working paper';
  else if (rel === 'resume.html') kicker = 'Resume';
  else if (rel === 'professional-profile.html') kicker = 'Professional profile';
  if (rel === 'index.html') { title = 'I build the system behind the decision.'; kicker = 'Analytics · Data products · Applied AI'; }
  const size = title.length > 70 ? 54 : title.length > 44 ? 64 : 76;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { width: 1200px; height: 630px; overflow: hidden; background: #0b0d10; color: #f6f7f9;
      font-family: Inter, "Segoe UI", ui-sans-serif, system-ui, sans-serif; position: relative; }
    .glow { position: absolute; inset: 0; background:
      radial-gradient(circle at 88% 12%, rgba(102, 87, 242, .38), transparent 420px),
      radial-gradient(circle at 8% 100%, rgba(15, 159, 143, .16), transparent 380px); }
    .grid { position: absolute; inset: 0; opacity: .07;
      background-image: linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px);
      background-size: 48px 48px; }
    .frame { position: absolute; inset: 64px 72px; display: flex; flex-direction: column; }
    .brand { display: flex; align-items: center; gap: 16px; font-weight: 700; font-size: 26px; }
    .mark { width: 52px; height: 52px; border-radius: 14px; border: 1.5px solid #3a3f4a; display: grid; place-items: center;
      font-size: 18px; font-weight: 800; letter-spacing: .02em; background: #13161b; }
    .kicker { margin-top: 64px; font-family: "SFMono-Regular", Consolas, monospace; font-size: 22px; letter-spacing: .14em;
      text-transform: uppercase; color: #9b8dff; }
    h1 { margin-top: 18px; font-size: ${size}px; line-height: 1.04; font-weight: 800; letter-spacing: -.02em; max-width: 1000px; }
    .foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; color: #a6abb4; font-size: 22px; }
    svg { display: block; }
  </style></head><body><div class="glow"></div><div class="grid"></div>
    <div class="frame">
      <div class="brand"><span class="mark">YS</span>Yashu Sharma</div>
      <p class="kicker">${escapeHtml(kicker)}</p>
      <h1>${escapeHtml(title)}</h1>
      <div class="foot"><span>yashumani.github.io</span>
        <svg width="300" height="34" viewBox="0 0 300 34" aria-hidden="true">
          ${[0, 1, 2, 3, 4].map(i => `<rect x="${i * 64}" y="5" width="44" height="24" rx="6" fill="${i === 2 ? '#6657f2' : '#13161b'}" stroke="${i === 2 ? '#9b8dff' : '#3a3f4a'}" stroke-width="1.5"/>`).join('')}
          ${[0, 1, 2, 3].map(i => `<line x1="${i * 64 + 46}" y1="17" x2="${i * 64 + 62}" y2="17" stroke="#6657f2" stroke-width="2"/><circle cx="${i * 64 + 54}" cy="17" r="3" fill="#9b8dff"/>`).join('')}
        </svg>
      </div>
    </div></body></html>`;
}

function setMeta(html, attr, key, value) {
  const re = new RegExp(`<meta ${attr}="${key}" content="[^"]*">`);
  const tag = `<meta ${attr}="${key}" content="${value}">`;
  if (re.test(html)) return html.replace(re, tag);
  const anchor = html.match(/<meta name="twitter:card"[^>]*>/) || html.match(/<meta property="og:url"[^>]*>/) || html.match(/<meta name="description"[^>]*>/);
  if (!anchor) throw new Error('no meta anchor');
  return html.replace(anchor[0], anchor[0] + tag);
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
const report = [];
for (const rel of pages) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('og:title')) { report.push(`${rel}: skipped (no og:title)`); continue; }
  const slug = rel === 'index.html' ? 'home' : rel.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\//g, '-');
  await page.setContent(cardFor(rel, html));
  await page.screenshot({ path: path.join(outDir, `${slug}.jpg`), type: 'jpeg', quality: 86 });
  const url = `${SITE}assets/social/${slug}.jpg`;
  html = setMeta(html, 'name', 'twitter:card', 'summary_large_image');
  html = setMeta(html, 'property', 'og:image', url);
  html = setMeta(html, 'property', 'og:image:width', '1200');
  html = setMeta(html, 'property', 'og:image:height', '630');
  html = setMeta(html, 'name', 'twitter:image', url);
  fs.writeFileSync(file, html);
  report.push(`${rel}: assets/social/${slug}.jpg`);
}
await browser.close();
console.log(report.join('\n'));
