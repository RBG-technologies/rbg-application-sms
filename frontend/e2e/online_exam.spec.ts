import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Online Exams & Question Bank E2E Tests (Flow 4)
 * Validates:
 * - Admin/Trainer access to Question Bank and Exam Management
 * - Verification of Question Bank controls and filters
 * - Online Exam listing, filters, and action controls
 * - Student access to "My Exams" and "My Results" portals
 * - RBAC enforcement: Student directly visiting /exams/create is blocked (redirect to /unauthorized)
 */

test.describe('Flow 4: Online Exams & Assessment Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test('Admin logs in and inspects Question Bank and Exam Management consoles', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Question Bank
    await page.goto(`${BASE_URL}/question-bank`);
    await expect(page.getByRole('heading', { name: 'Question Bank' })).toBeVisible();
    await expect(page.locator('button:has-text("Create Question")')).toBeVisible();

    // 3. Navigate to Online Exam Management
    await page.goto(`${BASE_URL}/exams`);
    await expect(page.getByRole('heading', { name: 'Online Examinations' })).toBeVisible();
    await expect(page.locator('button:has-text("Create Exam")')).toBeVisible();

    // Verify search or filter controls exist
    await expect(page.locator('input[placeholder*="Search exam name"]')).toBeVisible();
  });

  test('Trainer logs in and verifies access to academic exams and question bank', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'john');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Trainer should see Exams and Question Bank
    await page.goto(`${BASE_URL}/exams`);
    await expect(page.getByRole('heading', { name: 'Online Examinations' })).toBeVisible();

    await page.goto(`${BASE_URL}/question-bank`);
    await expect(page.getByRole('heading', { name: 'Question Bank' })).toBeVisible();
  });

  test('Student logs in, views My Exams portal and is prevented from administrative exam creation', async ({ page }) => {
    // 1. Student login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'student01');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.includes('/login'));

    // 2. Student visits My Exams portal
    await page.goto(`${BASE_URL}/my-exams`);
    await expect(page.getByRole('heading', { name: 'My Online Examinations' })).toBeVisible();

    // Student must NOT see administrative "Create Exam" or "Create Question" buttons
    await expect(page.locator('button:has-text("Create Exam")')).not.toBeVisible();
    await expect(page.locator('button:has-text("Create Question")')).not.toBeVisible();

    // 3. Student visits My Results
    await page.goto(`${BASE_URL}/my-results`);
    await expect(page.getByRole('heading', { name: 'My Assessment Results' })).toBeVisible();

    // 4. Security Check: Direct access to admin exam creation URL is blocked
    await page.goto(`${BASE_URL}/exams/create`);
    await expect(page).toHaveURL(/.*\/unauthorized/);
    await expect(page.locator('text=Access Denied')).toBeVisible();
  });
});
