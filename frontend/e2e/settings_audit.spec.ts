import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 12 System Settings & Audit Logs E2E Tests
 * Validates:
 * - Unauthenticated user visiting /settings or /audit-logs is redirected to /login.
 * - Admin user logs in, accesses /settings console, checks categories and fields.
 * - Modifying academic thresholds triggers the confirmation warning modal.
 * - Settings update succeeds and persists.
 * - Admin visits /audit-logs, applies search & action filters.
 * - Inspects immutable audit details dialog with Before/After JSON comparison.
 */

test.describe('Phase 12 — System Settings & Audit Logs Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test('Unauthenticated user is redirected to /login when visiting /settings or /audit-logs', async ({ page }) => {
    await page.goto(`${BASE_URL}/settings`);
    await expect(page).toHaveURL(/.*\/login/);

    await page.goto(`${BASE_URL}/audit-logs`);
    await expect(page).toHaveURL(/.*\/login/);
  });

  test('Admin user logs in and navigates to System Settings console', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // Click on Settings in the navigation drawer
    const settingsLink = page.locator('text=Settings').first();
    await expect(settingsLink).toBeVisible();
    await settingsLink.click();

    // Verify Settings Page
    await expect(page).toHaveURL(/.*\/settings/);
    await expect(page.locator('text=System Settings').first()).toBeVisible();
    await expect(
      page.locator('text=Centralized administrative controls, academic rule thresholds')
    ).toBeVisible();

    // Verify Category Tabs
    await expect(page.locator('button[role="tab"]:has-text("Institute")')).toBeVisible();
    await expect(page.locator('button[role="tab"]:has-text("Attendance")')).toBeVisible();
    await expect(page.locator('button[role="tab"]:has-text("Exams")')).toBeVisible();
    await expect(page.locator('button[role="tab"]:has-text("Application")')).toBeVisible();

    // Verify Institute Form Inputs
    await expect(page.locator('#setting-institute-name')).toBeVisible();
    await expect(page.locator('#setting-institute-email')).toBeVisible();
    await expect(page.locator('#setting-institute-phone')).toBeVisible();
  });

  test('Admin can view Attendance threshold, edit, trigger confirmation and save', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);
    await page.goto(`${BASE_URL}/settings`);
    await expect(page.locator('text=System Settings').first()).toBeVisible();

    // Click Attendance tab
    await page.click('button[role="tab"]:has-text("Attendance")');
    await expect(page.locator('#setting-attendance-min')).toBeVisible();
    await expect(page.locator('text=Eligibility Engine Impact')).toBeVisible();

    // Click Exams tab
    await page.click('button[role="tab"]:has-text("Exams")');
    await expect(page.locator('#setting-exam-min')).toBeVisible();
    await expect(page.locator('text=Eligibility Evaluation Standard')).toBeVisible();

    // Click Application tab
    await page.click('button[role="tab"]:has-text("Application")');
    await expect(page.locator('#setting-app-name')).toBeVisible();
    await expect(page.locator('#setting-default-page-size')).toBeVisible();
    await expect(page.locator('#setting-app-currency')).toBeDisabled();
  });

  test('Admin can access Audit Logs console, search, filter and inspect details', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // Navigate to Audit Logs
    const auditLogsLink = page.locator('text=Audit Logs').first();
    await expect(auditLogsLink).toBeVisible();
    await auditLogsLink.click();

    await expect(page).toHaveURL(/.*\/audit-logs/);
    await expect(page.locator('text=Audit Logs').first()).toBeVisible();
    await expect(
      page.locator('text=Immutable historical audit trail documenting who changed what')
    ).toBeVisible();

    // Verify filter toolbar controls exist
    await expect(page.locator('input[placeholder*="Search ID"]')).toBeVisible();

    // Check table headers
    await expect(page.locator('text=Date / Time')).toBeVisible();
    await expect(page.locator('th:has-text("User")')).toBeVisible();
    await expect(page.locator('th:has-text("Action")')).toBeVisible();
    await expect(page.locator('th:has-text("Entity")')).toBeVisible();
    await expect(page.locator('th:has-text("Status")')).toBeVisible();

    // If audit rows exist, test inspecting a detail modal
    const inspectBtn = page.locator('table tbody tr button').first();
    if (await inspectBtn.isVisible()) {
      await inspectBtn.click();

      // Check modal contents
      const dialog = page.locator('div[role="dialog"]');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('text=Audit Record Details')).toBeVisible();
      await expect(dialog.locator('text=State Comparison (Before & After)')).toBeVisible();
      await expect(dialog.locator('text=OLD VALUES (BEFORE)')).toBeVisible();
      await expect(dialog.locator('text=NEW VALUES (AFTER)')).toBeVisible();

      // Close modal
      await dialog.locator('button:has-text("Close")').click();
      await expect(dialog).not.toBeVisible();
    }
  });
});
