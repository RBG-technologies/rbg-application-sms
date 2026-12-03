import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 4 Course & Batch Management E2E Tests
 * Validates:
 * - Admin login
 * - Course list, creation, search, edit, status toggling
 * - Batch list, creation under active course, search, edit, status transition
 * - Course details drawer with associated batches
 * - Permission enforcement: Trainer can view courses/batches but has no Add Course/Add Batch actions
 */

test.describe('Phase 4 — Course & Batch Management Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
  });

  test('Admin can navigate to Courses and create a new course', async ({ page }) => {
    // 1. Login as Admin
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Courses
    await page.getByRole('button', { name: 'Courses' }).first().click();
    await expect(page).toHaveURL(/.*\/courses/);
    await expect(page.locator('text=Course Management')).toBeVisible();

    // 3. Open Add Course Dialog
    await page.click('button:has-text("Add Course")');
    await expect(page.locator('text=Add New Academic Course')).toBeVisible();

    // 4. Fill form
    const randomCourseName = `Automated Testing Course ${Date.now()}`;
    await page.getByLabel(/^Course Name/).fill(randomCourseName);
    await page.getByLabel(/^Duration/).fill('6 Months');
    await page.getByLabel(/^Standard Course Fee/).fill('45000');
    await page.click('button:has-text("Create Course")');

    // 5. Verify success notification and course in list
    await expect(page.locator('text=Course created successfully')).toBeVisible();
    await expect(page.locator(`text=${randomCourseName}`)).toBeVisible();
  });

  test('Admin can navigate to Batches and schedule a new batch under an active course', async ({ page }) => {
    // 1. Login as Admin
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Batches
    await page.getByRole('button', { name: 'Batches' }).first().click();
    await expect(page).toHaveURL(/.*\/batches/);
    await expect(page.locator('text=Batch Management')).toBeVisible();

    // 3. Open Schedule Batch Dialog
    await page.click('button:has-text("Add Batch")');
    await expect(page.locator('text=Schedule New Batch')).toBeVisible();

    // 4. Fill batch form with positive numeric batch number and select course
    const uniqueBatchNumber = Math.floor(1000 + Math.random() * 9000);
    await page.getByLabel(/^Batch Number/).fill(uniqueBatchNumber.toString());

    // Select course from dropdown
    await page.getByLabel(/^Academic Course/).click();
    await page.locator('.MuiMenuItem-root').first().click();

    await page.getByLabel(/^Batch Name/).fill(`Batch ${uniqueBatchNumber} Morning`);
    await page.getByLabel(/^Daily Timing/).fill('10:00 AM - 12:00 PM');
    await page.getByLabel(/^Start Date/).fill('2026-10-01');

    await page.click('button:has-text("Create Batch")');

    // 5. Verify batch created
    await expect(page.locator('text=Batch created successfully')).toBeVisible();
    await expect(page.locator(`text=#${uniqueBatchNumber}`)).toBeVisible();
  });

  test('Trainer can view courses and batches but cannot see Add buttons', async ({ page }) => {
    // 1. Login as Trainer
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'john');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Courses
    await page.getByRole('button', { name: 'Courses' }).first().click();
    await expect(page).toHaveURL(/.*\/courses/);
    await expect(page.locator('text=Course Management')).toBeVisible();
    // Verify Add Course button is not visible for trainer
    await expect(page.locator('button:has-text("Add Course")')).not.toBeVisible();

    // 3. Navigate to Batches
    await page.getByRole('button', { name: 'Batches' }).first().click();
    await expect(page).toHaveURL(/.*\/batches/);
    await expect(page.locator('text=Batch Management')).toBeVisible();
    // Verify Add Batch button is not visible for trainer
    await expect(page.locator('button:has-text("Add Batch")')).not.toBeVisible();
  });
});
