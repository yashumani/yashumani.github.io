import { test, expect } from '@playwright/test';

test('Prefrontal homepage path withholds stale context until publication', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore the Taxonomy walkthrough' }).click();
  await page.getByRole('link', { name: 'Replay the original source-correction case' }).click();
  await expect(page).toHaveURL(/prefrontal-context-layer\.html#system2-release$/);
  const demo = page.locator('[data-pf]');
  const value = demo.locator('[data-pf-value]');
  await expect(value).toHaveText('$3,300');
  await demo.getByRole('button', { name: 'Detect a change' }).click();
  await expect(value).toHaveText('Withheld');
  await demo.getByRole('button', { name: 'Prepare records' }).click();
  await expect(value).toHaveText('Withheld');
  await demo.getByRole('button', { name: 'Review exact versions' }).click();
  await expect(value).toHaveText('Withheld');
  await expect(demo.getByText('Approved · still blocked')).toBeVisible();
  await demo.getByRole('button', { name: 'Publish correction' }).click();
  await expect(value).toHaveText('$3,400');
  await demo.getByRole('button', { name: 'Next' }).click();
  await expect(demo.getByText('Three consumers agree')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});

test('Prefrontal walkthrough plays once, pauses and honors reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/projects/prefrontal-context-layer.html#system2-release');
  const demo = page.locator('[data-pf]');
  await demo.getByRole('button', { name: 'Play walkthrough' }).click();
  await page.clock.runFor(3301);
  await expect(demo).toHaveAttribute('data-step', '1');
  await demo.getByRole('button', { name: 'Pause walkthrough' }).click();
  await page.clock.runFor(4000);
  await expect(demo).toHaveAttribute('data-step', '1');
  expect(await demo.locator('.pf-packet').evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s');
  await demo.getByRole('button', { name: 'Play walkthrough' }).click();
  await page.clock.runFor(14000);
  await expect(demo.getByRole('button', { name: 'Replay walkthrough' })).toBeVisible();
  await expect(demo).toHaveAttribute('data-step', '5');
  await page.clock.runFor(4000);
  await expect(demo).toHaveAttribute('data-step', '5');
});

test('Prefrontal evidence is readable without script', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/projects/prefrontal-context-layer.html#system2-release');
  await expect(page.locator('[data-pf-controls]')).toBeHidden();
  await expect(page.locator('.pf-transcript')).toHaveAttribute('open', '');
  await expect(page.getByRole('link', { name: 'Source correction assertions' })).toBeVisible();
  await expect(page.getByText(/delivery still returns stale_source/i)).toBeVisible();
  await context.close();
});
