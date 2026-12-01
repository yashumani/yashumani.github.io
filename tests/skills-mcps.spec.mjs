import { test, expect } from '@playwright/test';

test('skills and MCPs distinguish the release candidate, local server, and design', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Skills & MCPs' }).click();
  await expect(page).toHaveURL(/#skills-mcps$/);
  const section = page.getByRole('region', { name: 'Skills & MCPs' });
  await expect(section.getByRole('heading', { name: 'Scavenger' })).toBeVisible();
  const featured = section.locator('#scavenger-skill');
  await expect(featured.getByText('Public release candidate')).toBeVisible();
  await featured.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(featured.getByText('No video was rendered', { exact: false })).toBeVisible();
  await expect(featured.getByRole('link', { name: 'Read the Scavenger skill' }))
    .toHaveAttribute('href', /github\.com\/yashumani\/scavenger\/blob\/[a-f0-9]{40}\/SKILL\.md$/);
  await expect(section.locator('#prefrontal-knowledge-mcp').getByText('Local implementation')).toBeVisible();
  await expect(section.locator('#dashboard-video-mcp').getByText('Research only')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(2);
});
