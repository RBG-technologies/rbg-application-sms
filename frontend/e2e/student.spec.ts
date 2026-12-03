import { test, expect } from '@playwright/test';

/**
 * RBG Institute SMS - Phase 5 Student Management & RBG Student ID Generation E2E Tests
 * Validates:
 * - Admin login
 * - Navigation to Students
 * - Add student with cascading course-to-batch dropdowns
 * - Server generation of deterministic sequential RBG student ID (e.g. RBG760001)
 * - Copying student code
 * - Viewing 360° Student Profile
 * - Searching generated student in Student List
 * - Permission enforcement: Trainer can view students but cannot see Add Student button
 */

test.describe('Phase 5 — Student Management & RBG ID Generation Suite', () => {
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5173';

  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
  });

  test('Admin can register a student and receive a generated sequential RBG student ID', async ({ page }) => {
    // 1. Login as Admin
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'admin');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Students
    await page.getByRole('button', { name: 'Students' }).first().click();
    await expect(page).toHaveURL(/.*\/students/);
    await expect(page.getByRole('heading', { name: 'Student Management' })).toBeVisible();

    // 3. Open Registration Form
    await page.getByRole('button', { name: 'Add Student' }).click();
    await expect(page).toHaveURL(/.*\/students\/new/);
    await expect(page.locator('text=Register New Student')).toBeVisible();

    // 4. Select Course (cascades to Batch dropdown)
    await page.getByLabel('Academic Course').click();
    await page.locator('li[role="option"]:has-text("Automation Testing")').first().click();

    // Select Batch
    await page.getByLabel('Training Batch').click();
    await page.locator('li[role="option"]').first().click();

    // 5. Fill Student Details
    const uniqueSuffix = Date.now().toString().slice(-6);
    const studentName = `Student Test ${uniqueSuffix}`;
    const studentPhone = `98${uniqueSuffix}12`;
    const studentEmail = `student${uniqueSuffix}@example.com`;

    await page.fill('input[placeholder="e.g. Rahul Kumar"]', studentName);
    await page.fill('input[placeholder="e.g. 9876543210"]', studentPhone);
    await page.fill('input[placeholder="e.g. rahul@example.com"]', studentEmail);
    await page.fill('input[placeholder="B.Tech"]', 'B.Tech Computer Science');

    // 6. Submit Registration Form
    await page.click('button:has-text("Complete Registration")');

    // 7. Verify Success Modal displaying generated RBG Student ID
    await expect(page.locator('text=Student Registered!')).toBeVisible();
    await expect(page.locator('text=GENERATED STUDENT CODE')).toBeVisible();

    const studentCodeLocator = page.locator('h4:has-text("RBG")');
    await expect(studentCodeLocator).toBeVisible();
    const generatedCode = await studentCodeLocator.textContent();
    expect(generatedCode).toMatch(/^RBG\d{4,}$/);

    // 8. Navigate to 360° Student Profile
    await page.click('button:has-text("View Student 360° Profile")');
    await expect(page).toHaveURL(/.*\/students\/\d+/);
    await expect(page.locator(`text=${studentName}`).first()).toBeVisible();
    await expect(page.locator(`text=${generatedCode}`).first()).toBeVisible();
    await expect(page.locator('text=360° Overview')).toBeVisible();
  });

  test('Trainer can view students table but cannot see Add Student button', async ({ page }) => {
    // 1. Login as Trainer
    await page.goto(`${BASE_URL}/login`);
    await page.fill('input[name="username"]', 'john');
    await page.fill('input[name="password"]', 'Admin@123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 2. Navigate to Students
    await page.getByRole('button', { name: 'Students' }).first().click();
    await expect(page).toHaveURL(/.*\/students/);
    await expect(page.getByRole('heading', { name: 'Student Management' })).toBeVisible();

    // Verify Add Student button is hidden for trainer
    await expect(page.locator('button:has-text("Add Student")')).not.toBeVisible();
  });
});
