import { test, expect } from '@playwright/test';

const ids = ['revenue-pulse', 'inventory-monitor', 'budget-runway', 'project-board', 'team-directory', 'request-desk'];
const revision = 'ea362b65c0c8edc6157fc7a7423a03db5c057c9c';

test('portfolio opens the library and all six screenshots load', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'BI Tools', exact: true }).click();
  await expect(page.locator('#bi-tools')).toBeVisible();
  await page.getByRole('link', { name: 'Explore the GAS Dashboard Library' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('GAS Dashboard');
  await expect(page.locator("header.site-header")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Yashu Sharma home" })).toBeVisible();
  await expect(page.locator('.gas-grid article')).toHaveCount(6);
  await page.getByRole('link', { name: 'Browse the templates' }).click();
  await expect(page).toHaveURL(/#library$/);

  for (const id of ids) {
    const card = page.locator('#' + id);
    await card.scrollIntoViewIfNeeded();
    const img = card.locator('img');
    await expect.poll(() => img.evaluate(el => el.complete && el.naturalWidth === 960 && el.naturalHeight === 600)).toBe(true);
    const thumb = card.getByRole('link', { name: /open .* screenshot/i });
    const asset = await request.get(new URL(await thumb.getAttribute('href'), page.url()).href);
    expect(asset.ok()).toBe(true);
    expect(asset.headers()['content-type']).toContain('image/webp');
    await expect(card.getByRole('link', { name: /^live preview/i })).toHaveAttribute('href', 'https://yashumani.github.io/gas-dashboard-designs/templates/' + id + '/Index.html');
    await expect(card.getByRole('link', { name: /^setup guide/i })).toHaveAttribute('href', new RegExp('/blob/' + revision + '/templates/' + id + '/README.md$'));
    await expect(card.getByRole('link', { name: /^source files/i })).toHaveAttribute('href', new RegExp('/tree/' + revision + '/templates/' + id + '$'));
    await expect(card.getByText('Sheet columns:')).toBeVisible();
  }

  await expect(page.locator('#setup')).toContainText('not certified production templates');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(2);
  expect(errors).toEqual([]);
});

test('library stays usable without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    await page.goto(new URL('/projects/gas-dashboard-library.html#request-desk', baseURL).href);
    await expect(page.getByRole('heading', { name: 'Request Desk' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Setup guide: Request Desk' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Prove the workflow before adding AI.' })).toBeVisible();
    const back = page.getByRole('link', { name: 'Back to the portfolio' });
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute('href', '../index.html#bi-tools');
  } finally {
    await page.close();
  }
});
