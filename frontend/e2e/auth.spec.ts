import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 3 Authentication & Authorization E2E Tests
 * Validates:
 * - Login with valid credentials
 * - Login with invalid credentials
 * - Protected route without login (redirect to /login)
 * - Successful logout
 * - Role-based / permission-based sidebar navigation
 * - 403 handling (unauthorized access)
 */

test.describe('Authentication & Authorization Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
  });

  test('Unauthenticated user redirect to /login when visiting protected route', async ({ page }) => {
    await page.goto(`${BASE_URL}/dashboard`);
    await expect(page).toHaveURL(/.*\/login/);
    await expect(page.locator('text=Sign in to your RBG Institute staff portal')).toBeVisible();
  });

  test('Login fails with invalid credentials', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'wronguser');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    const alert = page.locator('.MuiAlert-message');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(/Invalid username or password/i);
  });

  test('Admin user logs in successfully and sees Dashboard & Admin Navigation', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    // Should redirect to dashboard
    await expect(page).toHaveURL(/.*\/dashboard/);
    await expect(page.locator('text=RBG Institute Student Management System')).toBeVisible();
    await expect(page.locator('text=System Overview & Quick Navigation')).toBeVisible();

    // Admin should see Users management navigation
    await expect(page.locator('text=Users')).toBeVisible();
    await expect(page.locator('text=Settings')).toBeVisible();
  });

  test('Trainer user sees restricted navigation matching TRAINER permissions', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'john'); // Trainer John Doe
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/.*\/dashboard/);

    // Trainer should see Students, Attendance, Exams, Coding
    await expect(page.locator('text=Students')).toBeVisible();
    await expect(page.locator('text=Attendance')).toBeVisible();
    await expect(page.locator('text=Exams')).toBeVisible();
    await expect(page.locator('text=Coding Tests')).toBeVisible();

    // Trainer should NOT see Users management in sidebar
    await expect(page.locator('nav >> text=Users')).not.toBeVisible();
    await expect(page.locator('nav >> text=Fees')).not.toBeVisible();
  });

  test('Trainer directly accessing /users is redirected to /unauthorized (403)', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'john');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Attempt direct access to forbidden route
    await page.goto(`${BASE_URL}/users`);
    await expect(page).toHaveURL(/.*\/unauthorized/);
    await expect(page.locator('text=Access Denied')).toBeVisible();
    await expect(page.locator('text=You do not have permission to access this resource')).toBeVisible();
  });

  test('User can log out successfully', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Click profile menu and logout
    await page.locator('button[aria-label="account menu"]').click();
    await page.locator('text=Logout').click();

    // Should redirect back to /login
    await expect(page).toHaveURL(/.*\/login/);
  });
});
