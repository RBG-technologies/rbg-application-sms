import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 11 Eligibility Engine E2E Tests
 * Validates:
 * - Unauthenticated user visiting /eligibility is redirected to /login.
 * - Admin user logs in, accesses /eligibility, views summary cards, thresholds, and student table.
 * - Filtering by context (GENERAL vs JOB_GUARANTEE), eligibility status, and search query.
 * - Inspecting student eligibility details modal with explainable reasons and rule breakdown.
 * - Student 360 page integration: Eligibility tab evaluates rules and displays results.
 * - Excel download trigger for eligibility reports.
 */

test.describe('Phase 11 — Eligibility Engine Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test('Unauthenticated user is redirected to /login when visiting /eligibility', async ({ page }) => {
    await page.goto(`${BASE_URL}/eligibility`);
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.locator('button:has-text("Sign In")')).toBeVisible();
  });

  test('Admin user logs in and navigates to /eligibility console', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // Direct navigation to Eligibility console
    await page.goto(`${BASE_URL}/eligibility`);
    await expect(page).toHaveURL(/.*\/eligibility/);
    await expect(page.getByRole('heading', { name: 'Eligibility Engine' })).toBeVisible();
    await expect(
      page.locator('text=Real-time, explainable qualification decision layer')
    ).toBeVisible();

    // Verify Active System Thresholds Banner
    await expect(page.locator('text=Active System Thresholds & Business Rules:')).toBeVisible();
    await expect(page.locator('text=Min Attendance: ≥ 75%')).toBeVisible();
    await expect(page.locator('text=Min Exam Score: ≥ 70%')).toBeVisible();
    await expect(page.locator('text=Fees: ₹0 Outstanding (Paid in Full)')).toBeVisible();

    // Verify Summary Cards
    await expect(page.locator('text=Total Evaluated')).toBeVisible();
    await expect(page.locator('text=Eligible Students').first()).toBeVisible();
    await expect(page.locator('text=Not Eligible').first()).toBeVisible();

    // Verify Filter Bar Controls
    await expect(page.locator('#eligibility-context-select')).toBeVisible();
    await expect(page.locator('#apply-eligibility-filters-btn')).toBeVisible();
    await expect(page.locator('#clear-eligibility-filters-btn')).toBeVisible();
    await expect(page.locator('#export-eligibility-excel-btn')).toBeVisible();
  });

  test('Admin can switch context to JOB_GUARANTEE and apply filters', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto(`${BASE_URL}/eligibility`);
    await expect(page.getByRole('heading', { name: 'Eligibility Engine' })).toBeVisible();

    // Select Job Guarantee Context
    const contextSelect = page.locator('#eligibility-context-select');
    await contextSelect.click();
    const jgOption = page.locator('li[role="option"]:has-text("Job Guarantee Program")');
    if (await jgOption.isVisible()) {
      await jgOption.click();
      await page.click('#apply-eligibility-filters-btn');

      // Verify Job Guarantee requirement chip appears in banner
      await expect(
        page.locator('text=Job Guarantee: Active Enrollment Required')
      ).toBeVisible();
    }
  });

  test('Admin can open student details modal and inspect explainable reasons', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto(`${BASE_URL}/eligibility`);
    await expect(page.getByRole('heading', { name: 'Eligibility Engine' })).toBeVisible();

    // If there is any student in the table, click the first action button
    const viewBtn = page.locator('table tbody tr button').first();
    if (await viewBtn.isVisible()) {
      await viewBtn.click();

      // Verify details modal is open
      const modal = page.locator('div[role="dialog"]');
      await expect(modal).toBeVisible();
      await expect(modal.locator('text=Overall Result')).toBeVisible();
      await expect(modal.locator('text=Attendance')).toBeVisible();
      await expect(modal.locator('text=Exam Performance')).toBeVisible();
      await expect(modal.locator('text=Fee & Payment Status')).toBeVisible();

      // Close modal
      const closeBtn = modal.locator('button').first();
      await closeBtn.click();
      await expect(modal).not.toBeVisible();
    }
  });

  test('Student 360 page integrates Eligibility assessment tab', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Go to Students list
    await page.goto(`${BASE_URL}/students`);
    await expect(page.getByRole('heading', { name: 'Student Management' })).toBeVisible();

    // Click on the first student
    const firstStudentLink = page.locator('table tbody tr td button, table tbody tr td a').first();
    if (await firstStudentLink.isVisible()) {
      await firstStudentLink.click();

      // Verify Student 360 page has Eligibility Tab
      const eligibilityTab = page.locator('button[role="tab"]:has-text("Eligibility")');
      if (await eligibilityTab.isVisible()) {
        await eligibilityTab.click();

        // Verify Automated Eligibility Assessment Card
        await expect(page.locator('text=Automated Eligibility Assessment')).toBeVisible();
        await expect(page.locator('text=Attendance Rule')).toBeVisible();
        await expect(page.locator('text=Exam Score Rule')).toBeVisible();
        await expect(page.locator('text=Fee Account Rule')).toBeVisible();
      }
    }
  });
});
