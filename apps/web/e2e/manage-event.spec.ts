import { test, expect } from '@playwright/test';

const API_BASE = process.env.VITE_API_BASE_URL || 'http://localhost:8080';

/**
 * E2E: Manage event flow — open event from home/plans, use manage screen to edit, cancel, delete.
 * Requires: API at VITE_API_BASE_URL (e.g. http://localhost:8080) with AUTH_ENABLED=false.
 */
test.describe('Manage event', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    const skipBtn = page.getByRole('button', { name: /skip auth|continue/i });
    if (await skipBtn.isVisible()) {
      await skipBtn.click();
      await page.waitForURL(/\/(onboard|home)/, { timeout: 15000 });
      if (page.url().includes('/onboard')) {
        await page.getByPlaceholder(/name|arleen/i).first().fill('E2E Manage');
        await page.getByRole('button', { name: /next|let's go/i }).click();
        await page.waitForTimeout(300);
        await page.getByPlaceholder(/@|username/i).fill('e2emanage');
        await page.getByRole('button', { name: /let's go|skip/i }).click();
      }
    }
    await page.waitForURL(/\/home/, { timeout: 10000 });
  });

  test('clicking event card opens idea detail with manage event', async ({ page, request }) => {
    const create = await request.post(`${API_BASE}/ideas`, {
      data: { title: 'E2E Manage Event Test' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(create.ok()).toBeTruthy();
    const idea = await create.json();
    const ideaId = idea.id;

    await page.goto('/home');
    await page.waitForLoadState('networkidle');

    const card = page.getByText(/E2E Manage Event Test/i).first();
    await expect(card).toBeVisible({ timeout: 10000 });
    await card.click();

    await expect(page).toHaveURL(new RegExp(`/ideas/${ideaId}`), { timeout: 8000 });
    await expect(page.getByText(/manage event/i).first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: /reschedule/i })).toBeVisible({ timeout: 3000 });
    await expect(page.getByRole('button', { name: /share link/i })).toBeVisible({ timeout: 3000 });
    await expect(page.getByText(/plan status/i)).toBeVisible({ timeout: 3000 });
  });

  test('manage screen shows cancel and delete for non-past idea', async ({ page, request }) => {
    const create = await request.post(`${API_BASE}/ideas`, {
      data: { title: 'E2E Cancel Delete Test' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(create.ok()).toBeTruthy();
    const idea = await create.json();

    await page.goto(`/ideas/${idea.id}`);
    await expect(page.getByText(/E2E Cancel Delete Test/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/manage event/i).first()).toBeVisible({ timeout: 5000 });

    await expect(page.getByRole('button', { name: /cancel plan/i })).toBeVisible({ timeout: 3000 });
    await expect(page.getByRole('button', { name: /delete plan/i })).toBeVisible({ timeout: 3000 });
  });

  test('cancel plan updates status to cancelled', async ({ page, request }) => {
    const create = await request.post(`${API_BASE}/ideas`, {
      data: { title: 'E2E To Cancel' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(create.ok()).toBeTruthy();
    const { id } = await create.json();

    await page.goto(`/ideas/${id}`);
    await expect(page.getByText(/E2E To Cancel/i).first()).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: /cancel plan/i }).click();
    await page.waitForTimeout(500);
    await expect(page.getByText(/cancelled/i).first()).toBeVisible({ timeout: 5000 });
  });

  test('delete plan removes idea and redirects to home', async ({ page, request }) => {
    const create = await request.post(`${API_BASE}/ideas`, {
      data: { title: 'E2E To Delete Plan' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(create.ok()).toBeTruthy();
    const { id } = await create.json();

    await page.goto(`/ideas/${id}`);
    await expect(page.getByText(/E2E To Delete Plan/i).first()).toBeVisible({ timeout: 10000 });

    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: /delete plan/i }).click();

    await expect(page).toHaveURL(/\/home/, { timeout: 8000 });
  });

  test('plans screen shows tap to manage for upcoming', async ({ page, request }) => {
    const create = await request.post(`${API_BASE}/ideas`, {
      data: { title: 'E2E Plans Card Manage' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(create.ok()).toBeTruthy();

    await page.goto('/plans');
    await page.waitForLoadState('networkidle');
    await expect(page.getByText(/E2E Plans Card Manage/i).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/tap to manage event/i).first()).toBeVisible({ timeout: 5000 });
  });
});
