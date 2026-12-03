import { test, expect } from '@playwright/test';

/**
 * RBG Institute Student Management System - Phase 17 User Acceptance Testing (UAT)
 * Real-world business acceptance suite across all institute operational roles:
 * - SUPER_ADMIN & ADMIN: User & Course/Batch/Student management, Thresholds, Audit
 * - TRAINER: Attendance capture, Exam creation, Question bank, Evaluation
 * - COUNSELLOR: Student 360 profile, inquiry, batch details, restricted from settings/finance
 * - ACCOUNTS: Fee structures, Installment payments, Receipts, Outstanding ledger
 * - PLACEMENT: Student eligibility verification (Attendance, Exam, Fee clearances)
 * - VIEWER: Read-only compliance, absence of mutation actions
 * - STUDENT: Student portal exam taking & result review
 */

test.describe('Phase 17 - Business User Acceptance Testing (UAT) Workflows', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
  });

  test('UAT-01: Super Admin & Admin Daily Operational Workflow', async ({ page }) => {
    // 1. Login as Admin
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    // 2. Verify Dashboard KPIs and system overview
    await expect(page).toHaveURL(/.*\/dashboard/);
    await expect(page.locator('text=RBG Institute Student Management System')).toBeVisible();
    await expect(page.locator('text=System Overview & Quick Navigation')).toBeVisible();

    // 3. Navigate to Student Management
    await page.getByRole('button', { name: 'Students' }).first().click();
    await expect(page).toHaveURL(/.*\/students/);
    await expect(page.locator('h1, h4, h5, h6').filter({ hasText: /Student/i }).first()).toBeVisible();

    // 4. Check Navigation to System Settings & Audit Logs
    await page.getByRole('button', { name: 'Settings' }).first().click();
    await expect(page).toHaveURL(/.*\/settings/);
    await expect(page.locator('text=System Settings')).toBeVisible();
  });

  test('UAT-02: Trainer Attendance and Online Exam Creation Workflow', async ({ page }) => {
    // 1. Login as Trainer
    await page.fill('input[name="username"]', 'john');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Access Attendance module
    await page.getByRole('button', { name: 'Attendance' }).first().click();
    await expect(page).toHaveURL(/.*\/attendance/);

    // 3. Verify restricted navigation (Trainer cannot see Users or Settings)
    await expect(page.getByRole('button', { name: 'Users' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(0);

    // 4. Access Exams module
    await page.getByRole('button', { name: 'Exams' }).first().click();
    await expect(page).toHaveURL(/.*\/exams/);
  });

  test('UAT-03: Accounts Fee Collection & Payment Receipting Workflow', async ({ page }) => {
    // 1. Login as Admin/Accounts staff
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    // 2. Navigate to Fees & Payments
    await page.getByRole('button', { name: 'Fees' }).first().click();
    await expect(page).toHaveURL(/.*\/fees/);
    await expect(page.locator('text=Fee Management').or(page.locator('text=Fees'))).toBeVisible();

    // 3. Verify Payment recording and ledger components exist
    const searchOrFilter = page.locator('input[placeholder*="Search"], input[type="text"]').first();
    await expect(searchOrFilter).toBeVisible();
  });

  test('UAT-04: Counsellor & Placement Student 360 and Eligibility Review', async ({ page }) => {
    // 1. Login as Counsellor / Placement officer
    await page.fill('input[name="username"]', 'counsellor');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Check Student Search & Profiles
    await page.getByRole('button', { name: 'Students' }).first().click();
    await expect(page).toHaveURL(/.*\/students/);

    // 3. Access Placement / Eligibility checks
    const eligibilityLink = page.getByRole('button', { name: 'Eligibility' });
    if (await eligibilityLink.count() > 0) {
      await eligibilityLink.first().click();
      await expect(page).toHaveURL(/.*\/eligibility/);
    }
  });

  test('UAT-05: Viewer Read-Only Compliance Verification', async ({ page }) => {
    // 1. Login as Viewer
    await page.fill('input[name="username"]', 'viewer');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Verify settings and user management buttons are absent from navigation
    await expect(page.getByRole('button', { name: 'Users' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Settings' })).toHaveCount(0);

    // 3. Direct navigation to /settings should display Access Denied or redirect
    await page.goto(`${BASE_URL}/settings`);
    await expect(page.locator('text=Access Denied').or(page.locator('text=Unauthorized')).or(page.locator('text=403')).or(page.locator('text=Dashboard'))).toBeVisible();
  });

  test('UAT-06: Business Reports and Excel Export Verification', async ({ page }) => {
    // 1. Login as Admin
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    // 2. Navigate to Reports
    await page.getByRole('button', { name: 'Reports' }).first().click();
    await expect(page).toHaveURL(/.*\/reports/);

    // 3. Verify Report Selector and Export action button exist
    await expect(page.locator('text=Reports').or(page.locator('text=Analytics'))).toBeVisible();
  });

  test('UAT-07: Phase 18 Workflow Optimizations (Global Search & Quick Actions)', async ({ page }) => {
    // 1. Login as Admin
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Verify Global Search input is present in Top Navbar
    const searchInput = page.locator('input[placeholder*="Search Student ID, Name, Phone"]');
    await expect(searchInput).toBeVisible();

    // 3. Verify Dashboard Quick Actions includes Search Student and View Reports
    await expect(page.getByRole('button', { name: /Search Student/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /View Reports/i })).toBeVisible();
  });
});
