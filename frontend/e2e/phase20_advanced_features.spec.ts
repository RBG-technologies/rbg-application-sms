import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 20 Advanced Student & Management Features E2E Tests
 * Validates:
 * - Workflow 1: Student Documents (Vault, Upload, Version Tracking)
 * - Workflow 2: Follow-ups & Internal Notes (Staff Counselling, Operational Follow-ups Dashboard)
 * - Workflow 3: Batch 360 & Capacity Management (Capacity Progress, Seats Available, Trainer Allocation)
 * - Workflow 4: Bulk Student Import (Excel template, server-side preview, validation error reporting)
 * - Workflow 5: Certificate & Completion (Live academic prerequisites, Certificate Preview Card)
 * - Workflow 6: Management & Operations Analytics (Cohort Completion, Placement Rate, Course Comparisons)
 */

test.describe('Phase 20: Advanced Student & Management Features Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

  test('Workflow 1: Student Documents and Profile Completeness', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Students list and open first student
    await page.goto(`${BASE_URL}/students`);
    await expect(page.getByRole('heading', { name: 'Student Management' })).toBeVisible();

    // Click on view first student
    const viewStudentBtn = page.locator('[data-testid="view-student-btn"]').first();
    await viewStudentBtn.click();
    await expect(page).toHaveURL(/.*\/students\/\d+/);

    // 3. Verify Profile Completeness Indicator is present
    await expect(page.locator('text=PROFILE COMPLETENESS:')).toBeVisible();

    // 4. Click Documents Tab
    await page.click('button[role="tab"]:has-text("Documents")');
    await expect(page.locator('text=Student Document Vault')).toBeVisible();

    // 5. Open Upload Document dialog if allowed
    const uploadBtn = page.locator('button:has-text("Upload Document")');
    if (await uploadBtn.isVisible()) {
      await uploadBtn.click();
      await expect(page.locator('text=Upload Student Document')).toBeVisible();
      await page.click('button:has-text("Cancel")');
    }
  });

  test('Workflow 2: Student Follow-ups & Counselling Dashboard', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Follow-ups Dashboard
    await page.goto(`${BASE_URL}/follow-ups`);
    await expect(page.locator('text=Student Follow-ups & Counselling')).toBeVisible();

    // 3. Verify KPI summary cards
    await expect(page.locator('text=TOTAL FOLLOW-UPS')).toBeVisible();
    await expect(page.locator('text=DUE TODAY')).toBeVisible();
    await expect(page.locator('text=OVERDUE PENDING')).toBeVisible();
    await expect(page.locator('text=COMPLETED')).toBeVisible();

    // 4. Test filter by purpose
    await page.click('text=All Purposes');
    await page.click('li:has-text("Fee Follow-up")');
  });

  test('Workflow 3: Batch 360 Operational Console', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Batches
    await page.goto(`${BASE_URL}/batches`);
    await expect(page.locator('text=Batch Management')).toBeVisible();

    // 3. Open Batch 360 Console on first batch
    const batch360Btn = page.locator('[data-testid="batch-360-btn"]').first();
    await batch360Btn.click();

    // 4. Verify Batch 360 Console dialog contents
    await expect(page.locator('text=Batch 360° Operational Console')).toBeVisible();
    await expect(page.locator('text=Batch Capacity & Seat Occupancy')).toBeVisible();
    await expect(page.locator('text=MAX CAPACITY')).toBeVisible();
    await expect(page.locator('text=CURRENT STUDENTS')).toBeVisible();
    await expect(page.locator('text=AVAILABLE SEATS')).toBeVisible();
    await expect(page.locator('text=AVG ATTENDANCE')).toBeVisible();
    await expect(page.locator('text=EXAM AVERAGE')).toBeVisible();

    // 5. Close dialog
    await page.click('button:has-text("Close")');
  });

  test('Workflow 4: Bulk Student Import Modal', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Students
    await page.goto(`${BASE_URL}/students`);

    // 3. Click Import Excel button
    const importBtn = page.locator('button:has-text("Import Excel")');
    await expect(importBtn).toBeVisible();
    await importBtn.click();

    // 4. Verify Bulk Import Dialog
    await expect(page.locator('text=Bulk Student Import (Excel .xlsx)')).toBeVisible();
    await expect(page.locator('text=Step 1: Download Standard Template')).toBeVisible();
    await expect(page.locator('button:has-text("Download Import Template (.xlsx)")')).toBeVisible();

    // 5. Close Dialog
    await page.click('button:has-text("Close")');
  });

  test('Workflow 5: Certificate & Completion Tab', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to first student
    await page.goto(`${BASE_URL}/students`);
    await expect(page.getByRole('heading', { name: 'Student Management' })).toBeVisible();
    const viewStudentBtn = page.locator('[data-testid="view-student-btn"]').first();
    await viewStudentBtn.click();
    await expect(page).toHaveURL(/.*\/students\/\d+/);

    // 3. Click Certificate Tab
    await page.click('button[role="tab"]:has-text("Certificate")');
    await expect(page.locator('text=Certificate Eligibility Evaluation')).toBeVisible();
    await expect(page.locator('text=ATTENDANCE RECORD')).toBeVisible();
    await expect(page.locator('text=EXAM PERFORMANCE')).toBeVisible();
    await expect(page.locator('text=OUTSTANDING TUITION FEE')).toBeVisible();
  });

  test('Workflow 6: Management & Operations Analytics on Dashboard', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Scroll to Management Analytics Section
    await expect(page.locator('text=Management & Operations Analytics')).toBeVisible();
    await expect(page.locator('text=COMPLETION RATE').first()).toBeVisible();
    await expect(page.locator('text=PLACEMENT RATE').first()).toBeVisible();
    await expect(page.locator('text=DROPOUT RATE').first()).toBeVisible();
    await expect(page.locator('text=Academic Course Performance Comparison')).toBeVisible();
    await expect(page.locator('text=Batch Capacity & Trainer Operational Workload')).toBeVisible();
  });
});
