import { test, expect } from '@playwright/test';

test('Prefrontal has two visuals, a six-layer desktop and mobile architecture, and scoped measured timings', async ({ page }) => {
  await page.goto('/projects/prefrontal-context-layer.html');
  await expect(page.locator('main figure')).toHaveCount(2);
  const detailed = page.locator('figure.mechanism-figure');
  await expect(detailed.locator('.mf-wide .pf-six-stack .m-row')).toHaveText(
    ['Data', 'Metric', 'Taxonomy', 'Ontology', 'Interpretation', 'Consumption']);
  await expect(detailed.locator('.mf-narrow [data-step="4"].m-node')).toContainText('Taxonomy');
  await expect(detailed.locator('.mf-narrow [data-step="4"].m-node')).toContainText('Consumption');
  await expect(page.locator('.case-callout')).toContainText('does not implement Consumption as a sixth versioned record type');
  await expect(page.locator('.pf-timing table')).toBeVisible();
  await expect(page.locator('.pf-timing')).toContainText('human review');
  await expect(page.getByText('Earlier research and release evidence')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Previous research snapshot' })).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Related research: the five-layer decision engine' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});
