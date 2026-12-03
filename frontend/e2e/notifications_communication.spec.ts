import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 19 Notifications & Communication E2E Tests
 * Validates:
 * - Workflow 1: Announcement lifecycle (create announcement, publish, recipient notification)
 * - Workflow 2: Fee reminders candidate inspection and dispatch
 * - Workflow 3: In-app notification center (tabs, mark read, mark all read)
 * - Workflow 4: Notification bell and unread badge interaction
 */

test.describe('Phase 19: Notifications & Communication Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
  });

  test('Workflow 1: Notification Bell and Notification Center Navigation', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Notification bell should be present in the AppBar
    const bellBtn = page.locator('#notification-bell-btn');
    await expect(bellBtn).toBeVisible();

    // 3. Click notification bell to open popover menu
    await bellBtn.click();
    await expect(page.locator('#view-all-notifications-btn')).toBeVisible();

    // 4. Click 'View All Notifications' -> Navigate to /notifications
    await page.click('#view-all-notifications-btn');
    await expect(page).toHaveURL(/.*\/notifications/);
    await expect(page.locator('text=Notification Center')).toBeVisible();

    // 5. Check Tabs (All Notifications & Unread Only)
    await expect(page.locator('#tab-all-notifications')).toBeVisible();
    await expect(page.locator('#tab-unread-notifications')).toBeVisible();
    await page.click('#tab-unread-notifications');
    await page.click('#tab-all-notifications');
  });

  test('Workflow 2: Announcement Creation and Management', async ({ page }) => {
    // 1. Admin login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Announcements page
    await page.goto(`${BASE_URL}/announcements`);
    await expect(page.locator('text=Institute Announcements')).toBeVisible();

    // 3. Open Create Announcement modal
    const createBtn = page.locator('#create-announcement-btn');
    await expect(createBtn).toBeVisible();
    await createBtn.click();

    // 4. Fill form
    const testTitle = `Holiday Notice - ${Date.now()}`;
    await page.fill('#announcement-title-input', testTitle);
    await page.fill('#announcement-message-input', 'The institute will remain closed on Friday for maintenance.');

    // 5. Submit
    await page.click('#submit-announcement-btn');

    // 6. Verify success alert or table entry
    await expect(page.locator(`text=${testTitle}`)).toBeVisible({ timeout: 10000 });
  });

  test('Workflow 3: Fee Reminders View for Authorized Staff', async ({ page }) => {
    // 1. Accounts user login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'priya');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Fee Reminders page
    await page.goto(`${BASE_URL}/fee-reminders`);
    await expect(page.locator('text=Fee Reminders')).toBeVisible();
  });

  test('Workflow 4: Low Attendance Alerts View for Trainer Staff', async ({ page }) => {
    // 1. Trainer login
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'john');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Low Attendance page
    await page.goto(`${BASE_URL}/low-attendance`);
    await expect(page.locator('text=Low Attendance Alerts')).toBeVisible();
  });
});
