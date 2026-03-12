import { test, expect } from '@playwright/test';

/**
 * E2E: App flow — login (skip auth) → onboard → home.
 * Requires: API at http://localhost:8080 with AUTH_ENABLED=false.
 */
test.describe('App flow', () => {
  test('login then onboard then home', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText(/roam/i).first()).toBeVisible({ timeout: 10000 });

    // Skip auth (dev bypass)
    const skipBtn = page.getByRole('button', { name: /skip auth|continue/i });
    await skipBtn.click();

    // May land on onboard or home (if dev user already onboarded)
    await page.waitForURL(/\/(onboard|home)/, { timeout: 15000 });
    const url = page.url();
    if (url.includes('/onboard')) {
      await expect(page.getByText(/what's your name|pick a username/i).first()).toBeVisible({ timeout: 5000 });
      await page.locator('input').fill('E2E Tester');
      await page.getByRole('button', { name: /next|let's go/i }).click();
      await page.waitForTimeout(400);
      await page.locator('input').fill('e2euser');
      await page.getByRole('button', { name: /next|let's go/i }).click();
      await page.waitForTimeout(400);
      await page.getByRole('button', { name: /let's go/i }).click();
    }

    await expect(page).toHaveURL(/\/home/, { timeout: 10000 });
    await expect(page.getByText(/roam|home|new plan/i).first()).toBeVisible({ timeout: 5000 });
  });

  test('home shows header and tab bar', async ({ page }) => {
    await page.goto('/login');
    const skipBtn = page.getByRole('button', { name: /skip auth|continue/i });
    if (await skipBtn.isVisible()) {
      await skipBtn.click();
      await page.waitForURL(/\/(onboard|home)/, { timeout: 15000 });
      if (page.url().includes('/onboard')) {
        await page.getByPlaceholder(/arleen|name/i).fill('E2E');
        await page.getByRole('button', { name: /next|let's go/i }).click();
        await page.getByPlaceholder(/@|username/i).fill('e2e');
        await page.getByRole('button', { name: /let's go|skip/i }).click();
      }
    }
    await page.goto('/home');
    await expect(page.getByText(/roam|home/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /profile|inbox|plans|home/i })).toBeVisible({ timeout: 5000 });
  });
});
