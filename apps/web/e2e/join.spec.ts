import { test, expect } from '@playwright/test';

/**
 * E2E: Public join page and RSVP.
 * Requires: API running at VITE_API_BASE_URL (e.g. http://localhost:8080) with at least one idea.
 * We create an idea via API in a beforeAll/beforeEach, or use a known slug from env.
 */
test.describe('Join page', () => {
  test('shows 404 for unknown slug', async ({ page }) => {
    await page.goto('/join/nonexistent-slug-xyz');
    await expect(page.getByText(/not found|404|invite not found/i)).toBeVisible({ timeout: 10000 });
  });

  test('loads join page and shows content when slug exists', async ({ page, request }) => {
    // Create idea via API so we have a valid slug (same as API E2E)
    const create = await request.post('http://localhost:8080/ideas', {
      data: { title: 'E2E Web Join Test Plan' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(create.ok()).toBeTruthy();
    const idea = await create.json();
    const slug = idea.slug;
    expect(slug).toBeTruthy();

    await page.goto(`/join/${slug}`);
    await expect(page.getByText(/E2E Web Join Test Plan/i)).toBeVisible({ timeout: 10000 });
    // Page may show "I'm in" / "Can't make it"
    await expect(page.getByRole('button', { name: /i'm in|can't make it/i })).toBeVisible({ timeout: 5000 });
  });

  test('RSVP flow: enter name and submit I\'m in', async ({ page, request }) => {
    const create = await request.post('http://localhost:8080/ideas', {
      data: { title: 'E2E RSVP Flow Plan' },
      headers: { 'Content-Type': 'application/json' },
    });
    expect(create.ok()).toBeTruthy();
    const slug = (await create.json()).slug;

    await page.goto(`/join/${slug}`);
    await expect(page.getByText(/E2E RSVP Flow Plan/i)).toBeVisible({ timeout: 10000 });

    // If name input is present (no token), fill it
    const nameInput = page.getByPlaceholder(/name|your name/i);
    if (await nameInput.isVisible()) {
      await nameInput.fill('Web E2E User');
    }

    await page.getByRole('button', { name: /i'm in/i }).click();
    await expect(page.getByText(/going|you're going|success/i)).toBeVisible({ timeout: 10000 });
  });
});
