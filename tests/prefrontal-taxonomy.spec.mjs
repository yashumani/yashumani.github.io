import { test, expect } from '@playwright/test';

test('Taxonomy is a distinct layer, with a replay of a supported and a withheld slice', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore the Taxonomy walkthrough' }).click();
  const map = page.locator('[data-pf-map]');
  await expect(page.locator('main figure')).toHaveCount(2);
  await expect(map.locator('[data-map-outcome]')).toHaveText("2 completed orders");
  await map.getByRole('button', { name: "Store × Postpaid" }).click();
  await expect(map.locator('[data-map-outcome]')).toHaveText("Store slice withheld");
  await expect(map).toHaveAttribute('data-trace', 'blocked');
  await map.getByRole('button', { name: "Online × Postpaid" }).click();
  await expect(map).toHaveAttribute('data-trace', 'allowed');
  await expect(map.locator('[data-map-detail]')).toContainText('o1 and o2');
  await map.getByRole('button', { name: 'Same count, different IDs' }).click();
  await expect(map.locator('[data-map-outcome]')).toHaveText('Source check failed');
  await expect(map.locator('[data-map-detail]')).toContainText('also counts 2 orders');
  await expect(map.locator('[data-map-detail]')).toContainText('completed order o2 with cancelled order o6');
  await map.getByRole('button', { name: 'Pending order' }).click();
  await expect(map.locator('[data-map-outcome]')).toHaveText('Candidate rejected');
  await expect(map.locator('[data-map-detail]')).toContainText('entire candidate fails');
  await map.getByRole('button', { name: 'Compare two metrics' }).click();
  await expect(map.locator('[data-map-outcome]')).toHaveText("Side-by-side comparison permitted");
  await map.getByRole('button', { name: 'Missing comparison rule' }).click();
  await expect(map.locator('[data-map-outcome]')).toHaveText("Comparison withheld: rule missing");
  await expect(page.getByRole('link', { name: 'Inspect the pinned Taxonomy evidence' })).toHaveAttribute('href', "https://github.com/yashumani/prefrontal-context-layer-workspace/blob/ad68913394ba1551c51846753dcc2cfd167751b6/pilot/TAXONOMY.md");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('Taxonomy evidence is readable without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/projects/prefrontal-context-layer.html#taxonomy-layer');
  const map = page.locator('[data-pf-map]');
  await expect(map.locator('.pf-map-actions')).toBeHidden();
  await expect(map.locator('.pf-map-static li')).toHaveCount(6);
  await expect(map.locator('[data-proof="mismatch"]')).toBeVisible();
  await expect(map.locator('[data-proof="pending"]')).toBeVisible();
  await expect(map.getByText("Store slice withheld", { exact: true })).toBeVisible();
  await context.close();
});
