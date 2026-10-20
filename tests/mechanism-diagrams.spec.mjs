import { test, expect } from '@playwright/test';

const diagrams = [
  { route: '/projects/prefrontal-context-layer.html', stages: 10 },
  { route: '/projects/agentic-knowledge-runtime.html', stages: 7 },
  { route: '/projects/mlops-solution-accelerator.html', stages: 9 }
];

for (const { route, stages } of diagrams) {
  test(`${route} steps its inline mechanism diagram`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    const figure = page.locator('.mechanism-figure:not(.flow-mechanism)');
    await expect(figure).toHaveCount(1);
    await expect(figure.locator('svg.mechanism-svg title')).toHaveCount(1);
    await expect(figure.locator('img')).toHaveCount(0);
    await figure.scrollIntoViewIfNeeded();
    const controls = figure.locator('.mechanism-controls');
    await expect(controls).toBeVisible();
    await expect(figure.locator('.mechanism-progress span')).toHaveCount(stages);
    await controls.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(figure).toHaveClass(/is-animated/);
    await expect(figure.locator('.mechanism-stage')).toContainText(`/${stages} · `);
    await expect(figure.locator('.is-current:visible').first()).toBeVisible();
  });

  test(`${route} mechanism diagram is fully legible without JavaScript`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(route);
    const figure = page.locator('.mechanism-figure:not(.flow-mechanism)');
    await expect(figure.locator('.mechanism-controls')).toBeHidden();
    const dimmed = await figure.locator('.m-node, .m-edge').evaluateAll(nodes =>
      nodes.filter(node => Number(getComputedStyle(node).opacity) < 1).length);
    expect(dimmed).toBe(0);
    await context.close();
  });
}

for (const route of ['/projects/prefrontal-context-layer.html', '/projects/governed-ai-brain.html', '/professional-profile.html']) {
  test(`${route} theme toggle flips the theme exactly once`, async ({ page }) => {
    await page.goto(route, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.theme-toggle')).toHaveCount(1);
    const before = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await page.locator('.theme-toggle').click();
    await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-theme'))).not.toBe(before);
  });
}

// Project pages that carry a flow showcase, and whether it generates an architecture figure
// as well as the execution one. prefrontal-context-layer is deliberately absent: it carries a
// hand-authored inline mechanism diagram instead of a showcase, so it has nothing to redraw.
const showcaseRoutes = [
  ['agentic-harness-builder', true], ['forkwise-open-source-reviewer', true], ['governed-ai-brain', true],
  ['mangrok-recipe-vault', true], ['where-it-happened', true], ['my-seventh-meal', true],
  ['agentic-knowledge-runtime', false], ['mlops-solution-accelerator', false]
];

for (const [slug, hasArchitectureFigure] of showcaseRoutes) {
  test(`/projects/${slug}.html redraws its flow showcase as stepped mechanism diagrams`, async ({ page }) => {
    await page.goto(`/projects/${slug}.html`, { waitUntil: 'domcontentloaded' });
    const showcase = page.locator('.flow-showcase');
    await expect(showcase).toHaveAttribute('data-flow-mechanism', 'ready', { timeout: 10_000 });
    const generated = showcase.locator('.mechanism-figure.flow-mechanism');
    await expect(generated).toHaveCount(hasArchitectureFigure ? 2 : 1);
    const execution = generated.last();
    await expect(execution.locator('.mf-row')).toHaveCount(6);
    await execution.scrollIntoViewIfNeeded();
    await execution.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(execution).toHaveClass(/is-animated/);
    await expect(execution.locator('.mechanism-stage')).toContainText('Logic:');
    await showcase.locator('[data-flow-filter="code"]').click();
    await expect(execution.locator('.mf-row-off')).toHaveCount(4);
  });
}

test('generated diagrams switch to the stacked drawing on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/projects/mangrok-recipe-vault.html', { waitUntil: 'domcontentloaded' });
  const figure = page.locator('.flow-showcase .mechanism-figure.flow-mechanism').first();
  await expect(figure.locator('.mf-narrow')).toBeVisible({ timeout: 10_000 });
  await expect(figure.locator('.mf-wide')).toBeHidden();
  const overflow = await figure.locator('.mechanism-scroller').evaluate(el => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

const publicPages = ['/', '/resume.html', '/professional-profile.html', '/blogs/',
  ...['agentic-harness-builder', 'agentic-knowledge-runtime', 'dq-check-platform', 'forkwise-open-source-reviewer', 'governed-ai-brain', 'mangrok-recipe-vault', 'mlops-solution-accelerator', 'my-seventh-meal', 'prefrontal-context-layer', 'thread-conversational-intelligence', 'where-it-happened'].map(s => `/projects/${s}.html`),
  ...['technical-interviews-in-the-ai-assisted-era', 'metric-contracts-for-decision-grade-analytics', 'from-variance-to-decision', 'ai-proposes-deterministic-systems-decide', 'ai-powered-vs-ai-generated', 'neurodivergent-ai-architect'].map(s => `/blogs/${s}.html`)];

test('every public page ships a resolvable share image and large card', async ({ request }) => {
  for (const route of publicPages) {
    const html = await (await request.get(route)).text();
    const image = (html.match(/<meta property="og:image" content="https:\/\/yashumani\.github\.io\/([^"]+)"/) || [])[1];
    expect(image, `${route} og:image`).toBeTruthy();
    expect(html, `${route} twitter card`).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect((await request.get('/' + image)).status(), `${route} image`).toBe(200);
  }
});

test('case-study chrome is in the static HTML, not inserted after paint', async ({ request }) => {
  for (const route of publicPages.filter(r => r.startsWith('/projects/'))) {
    const html = await (await request.get(route)).text();
    expect(html, `${route} toc`).toContain('<nav class="case-toc"');
    expect(html, `${route} stamp`).toContain('<p class="case-review-stamp">');
    expect(html, `${route} header`).toContain('class="site-header"');
    expect(html, `${route} resume link`).toContain('resume.html">Resume</a>');
  }
});

test('homepage hero draws the decorative system field with the decision chain', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const canvas = page.locator('.hero > canvas.system-field-canvas');
  await expect(canvas).toHaveCount(1, { timeout: 10_000 });
  await expect(canvas).toHaveAttribute('aria-hidden', 'true');
  await expect.poll(() => page.evaluate(() => window.SystemField.fields[0].slots && window.SystemField.fields[0].slots.length)).toBe(5);
  const box = await canvas.boundingBox();
  const grid = await page.locator('.hero-grid').boundingBox();
  expect(Math.abs(box.height - grid.height)).toBeLessThan(2);
  await expect(page.locator('.section-contact > canvas.system-field-canvas')).toHaveCount(1);
});

test('system field skips the chain on phones and on case studies uses a page band', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero > canvas.system-field-canvas')).toHaveCount(1, { timeout: 10_000 });
  expect(await page.evaluate(() => window.SystemField.fields[0].slots)).toBeNull();
  await page.goto('/projects/thread-conversational-intelligence.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.page-field canvas')).toHaveCount(1, { timeout: 10_000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('system field stays still under reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero > canvas.system-field-canvas')).toHaveCount(1, { timeout: 10_000 });
  const snap = () => page.evaluate(() => window.SystemField.fields[0].nodes.slice(0, 5).map(n => [Math.round(n.x), Math.round(n.y)]).join(';'));
  const first = await snap();
  await page.waitForTimeout(1200);
  expect(await snap()).toBe(first);
  await context.close();
});

test('sources and attribution sit after every case-study section', async ({ page }) => {
  for (const slug of ['agentic-knowledge-runtime', 'mlops-solution-accelerator', 'mangrok-recipe-vault', 'thread-conversational-intelligence']) {
    await page.goto(`/projects/${slug}.html`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main > .source-attribution-section')).toHaveCount(1, { timeout: 10_000 });
    const order = await page.evaluate(() => {
      const kids = [...document.querySelector('main').children];
      const lastH2 = kids.map((k, i) => (k.tagName === 'H2' ? i : -1)).filter(i => i >= 0).pop();
      return { sources: kids.findIndex(k => k.matches('.source-attribution-section')), lastH2 };
    });
    expect(order.sources, slug).toBeGreaterThan(order.lastH2);
  }
});

test('hand-drawn diagrams swap to their stacked drawing on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const slug of ['prefrontal-context-layer', 'agentic-knowledge-runtime', 'mlops-solution-accelerator']) {
    await page.goto(`/projects/${slug}.html`, { waitUntil: 'domcontentloaded' });
    const figure = page.locator('.mechanism-figure:not(.flow-mechanism)');
    await expect(figure.locator('svg.mf-narrow')).toBeVisible();
    await expect(figure.locator('svg.mf-wide')).toBeHidden();
    const wideSteps = await figure.locator('svg.mf-wide .m-node[data-step]').evaluateAll(n => [...new Set(n.map(x => x.dataset.step))].length);
    const narrowSteps = await figure.locator('svg.mf-narrow .m-node[data-step]').count();
    expect(narrowSteps, slug).toBe(wideSteps);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test('Inter is self-hosted and actually renders', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect.poll(() => page.evaluate(() => [...document.fonts].some(f => f.family.replace(/"/g, '') === 'Inter' && f.status === 'loaded'))).toBe(true);
});
