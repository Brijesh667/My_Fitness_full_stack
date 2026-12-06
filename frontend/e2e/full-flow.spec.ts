import { expect, test, type Page } from '@playwright/test';

function monitorPage(page: Page) {
  const issues: string[] = [];
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    const location = message.location().url;
    if (text.includes('401') && (location.includes('/api/auth/me') || text.includes('auth'))) return;
    issues.push(`console: ${text}`);
  });
  page.on('pageerror', (error) => issues.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText ?? '';
    if (failure.includes('ERR_ABORTED')) return;
    issues.push(`requestfailed: ${request.method()} ${request.url()} ${failure}`);
  });
  page.on('response', (response) => {
    if (response.status() < 400) return;
    const url = response.url();
    if (response.status() === 401 && url.includes('/api/auth/me')) return;
    if (response.status() === 401 && !url.includes('/api/')) return;
    issues.push(`response ${response.status()}: ${response.url()}`);
  });
  return issues;
}

async function mobileNav(page: Page, name: string) {
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name }).click();
}

test('journey, diet and progress flow', async ({ page }) => {
  const issues = monitorPage(page);
  const email = `smoke+e2e-${Date.now()}-${Math.random().toString(16).slice(2, 8)}@example.test`;

  await page.goto('/signup');
  await page.getByLabel('Name').fill('E2E User');
  await page.getByRole('button', { name: 'Male', exact: true }).click();
  await page.getByLabel('Email (optional)').fill(email);
  await page.locator('#password').fill('E2ePassword123');
  await page.getByRole('button', { name: /Continue/i }).click();
  await expect(page.getByText(/A little more/i)).toBeVisible();
  await page.getByRole('button', { name: /Skip for now/i }).click();
  await expect(page).toHaveURL(/\/journey$/);

  await page.getByRole('button', { name: /Weight Loss/i }).click();
  await expect(page).toHaveURL(/\/journey\/start\?type=weight_loss$/);
  await page.locator('#current-weight').fill('85');
  await page.getByRole('button', { name: /^Next$/ }).click();
  await page.locator('#target-weight').fill('80');
  await page.getByRole('button', { name: /^Next$/ }).click();
  await page.getByRole('button', { name: /^Next$/ }).click();
  await page.getByRole('button', { name: /Review/i }).click();
  await expect(page).toHaveURL(/\/journey\/review$/);
  await page.getByRole('button', { name: /Generate my plan/i }).click();
  await expect(page).toHaveURL(/\/journey\/generating$/);
  await expect(page.getByText(/Your plan is ready/i)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: /Start my journey/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: /Weight Loss/i })).toBeVisible();

  await mobileNav(page, 'Diet');
  await expect(page).toHaveURL(/\/diet$/);
  await expect(page.getByText(/Today's/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Add food/i }).first().click();
  await page.getByPlaceholder('Food name').fill('Oats');
  await page.getByPlaceholder('Calories').fill('190');
  await page.getByRole('button', { name: /Save entry/i }).click();
  await expect(page.getByText('Oats').first()).toBeVisible();

  await mobileNav(page, 'Progress');
  await expect(page).toHaveURL(/\/progress$/);
  await expect(page.getByText(/Weekly progress/i).first()).toBeVisible();

  expect(issues, `Browser issues:\n${issues.join('\n')}`).toEqual([]);
});
