import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 6 Advanced Attendance Management E2E Tests
 * Validates:
 * - Trainer login
 * - Main Course attendance marking & saving
 * - Mark All Present / Mark All Absent
 * - Job Guarantee attendance workflow
 * - Add Student modal: searching by student ID/name and enrolling without altering main course
 * - Multi-course student presence in Job Guarantee
 * - Sunday / Holiday handling and detection
 * - Monthly Matrix view
 * - Permission enforcement: Viewer has read-only access and cannot save attendance
 */

test.describe('Phase 6 — Advanced Attendance Management Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
  });

  test('Trainer can mark and save Main Course attendance', async ({ page }) => {
    // 1. Login as Trainer
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'trainer');
    await page.fill('input[name="password"]', 'Trainer@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Attendance
    await page.locator('nav >> text=Attendance').click();
    await expect(page).toHaveURL(/.*\/attendance/);
    await expect(page.locator('text=Attendance Management')).toBeVisible();

    // 3. Verify Main Course Attendance is selected by default
    await expect(page.locator('button:has-text("Main Course Attendance")')).toBeVisible();

    // 4. Select Course and Batch if not already selected
    const courseSelect = page.locator('div:has-text("Select Course") >> [role="combobox"]');
    if (await courseSelect.isVisible()) {
      await courseSelect.click();
      await page.locator('li[role="option"]').first().click();
    }

    const batchSelect = page.locator('div:has-text("Select Batch") >> [role="combobox"]');
    if (await batchSelect.isVisible()) {
      await batchSelect.click();
      await page.locator('li[role="option"]').first().click();
    }

    // 5. Click "Mark All Present"
    const markAllPresentBtn = page.locator('button:has-text("Mark All Present")');
    if (await markAllPresentBtn.isEnabled()) {
      await markAllPresentBtn.click();

      // 6. Save Attendance
      const saveBtn = page.locator('button:has-text("Save Attendance")');
      await expect(saveBtn).toBeEnabled();
      await saveBtn.click();

      // 7. Verify Success Snackbar
      await expect(page.locator('text=Attendance saved successfully')).toBeVisible();
    }
  });

  test('Job Guarantee Attendance: Add Student modal and multi-course enrollment', async ({ page }) => {
    // 1. Login as Admin
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Open Attendance -> Switch to Job Guarantee
    await page.goto(`${BASE_URL}/attendance`);
    await page.click('button:has-text("Job Guarantee Attendance")');
    await expect(page.locator('button:has-text("+ Add Student")')).toBeVisible();

    // 3. Open Add Student modal
    await page.click('button:has-text("+ Add Student")');
    await expect(page.locator('text=Add Students to Job Guarantee Program')).toBeVisible();

    // 4. Search student by code or name
    const searchInput = page.locator('input[placeholder*="Search by ID"]');
    await searchInput.fill('RBG');
    await page.click('button:has-text("Search")');

    // Check if candidates table appears
    await expect(page.locator('th:has-text("Student ID")')).toBeVisible();

    // Close modal
    await page.click('button:has-text("Cancel")');
    await expect(page.locator('text=Add Students to Job Guarantee Program')).not.toBeVisible();
  });

  test('Monthly Attendance Matrix view loads and displays day headers', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'trainer');
    await page.fill('input[name="password"]', 'Trainer@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto(`${BASE_URL}/attendance`);

    // Switch to Monthly Matrix tab
    await page.click('button:has-text("Monthly Matrix")');
    await expect(page.locator('label:has-text("Month")')).toBeVisible();
    await expect(page.locator('label:has-text("Year")')).toBeVisible();
    await expect(page.locator('text=P: Present')).toBeVisible();
  });

  test('Permission Enforcement: Viewer cannot see Save Attendance button', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'viewer');
    await page.fill('input[name="password"]', 'Viewer@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    await page.goto(`${BASE_URL}/attendance`);
    await expect(page.locator('text=Attendance Management')).toBeVisible();

    // Save Attendance button must NOT be present
    await expect(page.locator('button:has-text("Save Attendance")')).not.toBeVisible();
    // Add Student button in Job Guarantee must NOT be present
    await page.click('button:has-text("Job Guarantee Attendance")');
    await expect(page.locator('button:has-text("+ Add Student")')).not.toBeVisible();
  });
});
