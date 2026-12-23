import { test, expect } from '@playwright/test';

const layers = ['Data', 'Metric', 'Taxonomy', 'Ontology', 'Interpretation', 'Consumption'];

test('Prefrontal has two visuals, a six-layer desktop and mobile architecture, and scoped measured timings', async ({ page }) => {
  await page.goto('/projects/prefrontal-context-layer.html');
  await expect(page.locator('main figure')).toHaveCount(2);
  const stamp = page.locator('.case-review-stamp');
  expect(await stamp.evaluate(el => el.getBoundingClientRect().top -
    el.previousElementSibling.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(0);
  const detailed = page.locator('figure.mechanism-figure');
  await expect(detailed.locator('.mf-wide .pf-six-stack .m-row')).toHaveText(
    layers);
  for (const name of layers) await expect(detailed.locator('.mf-narrow [data-step="4"].m-node')).toContainText(name);
  const diagram = detailed.locator('svg:visible');
  await expect(diagram.locator('.m-rail')).toContainText('Shared knowledge');
  await expect(diagram).toContainText('Metric council');
  await expect(diagram).toContainText('Release owner');
  await expect(page.locator('.pf-map-layers strong')).toHaveText(['Product owner','Metric council','Agent and chatbot']);
  await expect(page.getByRole('link', { name: 'Open the Prefrontal workspace repository' }))
    .toHaveAttribute('href', 'https://github.com/yashumani/prefrontal-context-layer-workspace');
  await expect(page.locator('.case-callout')).toContainText('does not implement Consumption as a sixth versioned record type');
  await expect(page.locator('.pf-timing table')).toBeVisible();
  await expect(page.locator('.pf-timing')).toContainText('human review');
  await expect(page.locator('.pf-timing')).toContainText('time savings remain unmeasured');
  await expect(page.getByText('Earlier research and release evidence')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Previous research snapshot' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Related research: the five-layer decision engine' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('the professional presentation uses the same six layers and shared knowledge', async ({ page }) => {
  await page.goto('/professional-profile.html#slide-13');
  const slide = page.locator('[data-slide][data-title="Prefrontal"]');
  await expect(slide).toBeVisible();
  await expect(slide.getByRole('group', { name: 'Six context layers' }).locator('h3')).toHaveText(layers);
  await expect(slide).toContainText('Shared knowledge');
  await slide.getByRole('link', { name: 'Explore the Taxonomy walkthrough' }).click();
  await expect(page.locator('#taxonomy-layer')).toBeVisible();
});

test('Prefrontal slide controls fit narrow phones in and out of fullscreen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/professional-profile.html#slide-13');
  await page.evaluate(() => document.fonts.ready);
  const bar = page.locator('.presentation-controls');
  const toggle = bar.getByRole('button', { name: 'Fullscreen' });
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 710 });
    await expect(toggle).toBeInViewport({ ratio: 1 });
    for (const fullscreen of [true, false]) {
      await toggle.click();
      await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(fullscreen);
      await expect(toggle).toBeInViewport({ ratio: 1 });
      expect(await bar.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    }
  }
});
