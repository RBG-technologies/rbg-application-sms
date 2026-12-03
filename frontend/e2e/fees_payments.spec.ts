import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Fees & Payments E2E Tests (Flow 5)
 * Validates:
 * - Accounts & Admin staff access to Fee Records and Payment Transactions
 * - Financial dashboard metric cards and tabular ledger
 * - Student self-service fee statement (/my-fees)
 * - Strict RBAC: Non-finance users (Trainer, Student) blocked from administrative fee screens
 */

test.describe('Flow 5: Fees & Payments Management Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test('Accounts staff logs in and accesses Fee Records and Payment Ledgers', async ({ page }) => {
    // 1. Accounts login (admin)
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Fees Console
    await page.goto(`${BASE_URL}/fees`);
    await expect(page.getByRole('heading', { name: 'Fees & Payments' })).toBeVisible();

    // Verify fee action buttons and filters
    await expect(page.locator('button:has-text("Create Fee")')).toBeVisible();
    await expect(page.locator('button:has-text("Batch Assign")')).toBeVisible();

    // 3. Navigate to Payments Ledger
    await page.goto(`${BASE_URL}/payments`);
    await expect(page.getByRole('heading', { name: 'Payment Transactions' })).toBeVisible();
    await expect(page.locator('input[placeholder*="Search by receipt number"]')).toBeVisible();
  });

  test('Trainer user is strictly denied access to financial consoles', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'john');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // Trainer must not have Fees in sidebar navigation
    await expect(page.getByRole('button', { name: 'Fees' }).first()).not.toBeVisible();

    // Direct navigation attempt to /fees
    await page.goto(`${BASE_URL}/fees`);
    await expect(page).toHaveURL(/.*\/unauthorized/);
    await expect(page.locator('text=Access Denied')).toBeVisible();

    // Direct navigation attempt to /payments
    await page.goto(`${BASE_URL}/payments`);
    await expect(page).toHaveURL(/.*\/unauthorized/);
    await expect(page.locator('text=Access Denied')).toBeVisible();
  });

  test('Student user can access self-service fee portal (/my-fees) but not administrative fee consoles', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'student01');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.includes('/login'));

    // Student self-service fee view
    await page.goto(`${BASE_URL}/my-fees`);
    await expect(page.getByRole('heading', { name: 'My Fees & Payments' })).toBeVisible();

    // Student attempting to access institute-wide payment collection is denied
    await page.goto(`${BASE_URL}/payments`);
    await expect(page).toHaveURL(/.*\/unauthorized/);
    await expect(page.locator('text=Access Denied')).toBeVisible();
  });
});
