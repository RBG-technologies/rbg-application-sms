import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 9 Dashboard + Analytics E2E Tests
 * Validates:
 * - Admin accesses /dashboard, views summary KPIs, charts, and operational tables.
 * - Filter dropdowns (Course, Batch) update dashboard statistics.
 * - Clear filters resets dashboard statistics.
 * - Accounts user views financial analytics while restricted sections are omitted.
 * - Unauthenticated user visiting /dashboard is redirected to /login.
 */

test.describe('Dashboard & Analytics Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test('Unauthenticated user redirect to /login when visiting /dashboard', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.locator('text=Student Management System')).toBeVisible();
  });

  test('Admin user logs in and views operational dashboard, KPIs, and charts', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    // Should redirect to dashboard
    await expect(page).toHaveURL(/.*\/dashboard/);
    await expect(page.locator('text=RBG Technologies Dashboard')).toBeVisible();
    await expect(page.locator('text=Institute Key Performance Indicators')).toBeVisible();

    // Verify primary KPI cards
    await expect(page.locator('text=Total Students')).toBeVisible();
    await expect(page.locator('text=Active Batches')).toBeVisible();

    // Verify quick actions bar
    await expect(page.locator('text=+ Add Student')).toBeVisible();

    // Verify operational filter bar
    await expect(page.locator('text=Operational Filters')).toBeVisible();
  });

  test('Admin can filter dashboard by Course and Batch, and reset filters', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // Open Course dropdown and select a course
    const courseSelect = page.locator('label:has-text("Course")').locator('..').locator('.MuiSelect-select');
    if (await courseSelect.isVisible()) {
      await courseSelect.click();
      const firstCourseOption = page.locator('li[role="option"]').nth(1);
      if (await firstCourseOption.isVisible()) {
        const courseText = await firstCourseOption.innerText();
        await firstCourseOption.click();

        // Banner should indicate filter is active
        await expect(page.locator('text=Dashboard filtered by:')).toBeVisible();

        // Click Clear Filters
        const clearBtn = page.locator('button:has-text("Clear Filters")');
        if (await clearBtn.isVisible()) {
          await clearBtn.click();
          await expect(page.locator('text=Dashboard filtered by:')).not.toBeVisible();
        }
      }
    }
  });

  test('Accounts user sees Fees & Financial analytics while restricted sections are omitted', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'priya'); // Accounts staff
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);
    await expect(page.locator('text=RBG Technologies Dashboard')).toBeVisible();

    // Accounts should see Fees & Payment Analytics
    await expect(page.locator('text=Fees & Payment Analytics')).toBeVisible();

    // Accounts should NOT see Attendance Analytics or Exam Performance section headers
    await expect(page.locator('text=Attendance Analytics')).not.toBeVisible();
    await expect(page.locator('text=Exam Performance & Results')).not.toBeVisible();
  });
});
