import { test, expect } from '@playwright/test';

const adminUser = {
  id: 1,
  username: 'admin',
  fullName: 'Super Admin',
  email: 'admin@rbgtechnologies.com',
  roles: ['SUPER_ADMIN'],
  permissions: ['MATERIAL_MANAGE', 'SUPPORT_MANAGE', 'CLASS_SESSION_MANAGE', 'ASSIGNMENT_CREATE', 'NOTIFICATION_VIEW', 'ANNOUNCEMENT_VIEW', 'ANNOUNCEMENT_CREATE'],
};

const studentUser = {
  id: 2,
  username: 'student01',
  fullName: 'Aarav Kumar',
  email: 'student01@rbgtechnologies.com',
  roles: ['STUDENT'],
  permissions: ['STUDENT_PORTAL_VIEW', 'MATERIAL_VIEW', 'ASSIGNMENT_VIEW', 'ASSIGNMENT_SUBMIT', 'STUDENT_SUPPORT_CREATE', 'NOTIFICATION_VIEW', 'ANNOUNCEMENT_VIEW'],
};

async function installApiMocks(page: import('@playwright/test').Page, user: typeof adminUser) {
  await page.addInitScript((u) => {
    localStorage.setItem('rbg_access_token', 'test-jwt-token');
    localStorage.setItem('rbg_refresh_token', 'test-refresh-token');
    localStorage.setItem('rbg_user', JSON.stringify(u));
  }, user);

  await page.route('**/api/**', async (route) => {
    const url = route.request().url();
    const ok = (data: unknown) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });

    if (url.includes('/api/auth/me')) return ok(user);
    if (url.includes('/api/notifications/unread-count')) return ok({ unreadCount: 2 });
    if (url.includes('/api/notifications')) return ok({ content: [], totalElements: 0, totalPages: 0, number: 0, size: 10 });
    if (url.includes('/api/courses/active')) return ok([{ id: 1, courseName: 'Java Full Stack' }]);
    if (url.includes('/api/batches')) {
      return ok({ content: [{ id: 10, batchNumber: 101, batchName: 'Morning Java Batch', courseId: 1 }], totalElements: 1 });
    }
    if (url.includes('/api/students')) {
      return ok({ content: [{ id: 50, studentCode: 'RBG-001', fullName: 'Aarav Kumar', batchId: 10 }], totalElements: 1 });
    }
    if (url.includes('/api/admin/materials/categories') || url.includes('/api/student/materials/categories')) {
      return ok([{ id: 1, name: 'Core Java Notes', description: 'Notes', colorHex: '#1e40af', active: true }]);
    }
    if (url.includes('/api/admin/materials/access-logs')) {
      return ok({ content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 });
    }
    if (url.includes('/api/admin/materials')) {
      return ok({
        content: [{
          id: 100,
          title: 'Spring Security Guide',
          description: 'Reference PDF',
          categoryId: 1,
          categoryName: 'Core Java Notes',
          courseId: 1,
          courseName: 'Java Full Stack',
          batchId: 10,
          batchNumber: 101,
          batchName: 'Morning Java Batch',
          subject: 'Spring Boot',
          topic: 'JWT Auth',
          materialType: 'PDF',
          fileName: 'spring-security.pdf',
          fileSize: 204800,
          isPublished: true,
          isEnabled: true,
          versionNumber: 1,
          viewCount: 12,
          accessRulesSummary: 'Batch #101',
          bookmarked: false,
          completedByMe: false,
        }],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 15,
      });
    }
    if (url.includes('/api/student/materials/recently-viewed')) return ok([]);
    if (url.includes('/api/student/materials')) {
      return ok({
        content: [{
          id: 100,
          title: 'Spring Security Guide',
          description: 'Reference PDF',
          categoryId: 1,
          categoryName: 'Core Java Notes',
          courseId: 1,
          courseName: 'Java Full Stack',
          batchId: 10,
          batchNumber: 101,
          batchName: 'Morning Java Batch',
          subject: 'Spring Boot',
          topic: 'JWT Auth',
          materialType: 'PDF',
          fileName: 'spring-security.pdf',
          fileSize: 204800,
          isPublished: true,
          isEnabled: true,
          versionNumber: 1,
          viewCount: 12,
          bookmarked: false,
          completedByMe: false,
        }],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 50,
      });
    }
    if (url.includes('/api/student/portal/overview')) {
      return ok({
        studentName: 'Aarav Kumar',
        studentCode: 'RBG-001',
        courseName: 'Java Full Stack',
        batchNumber: 101,
        batchName: 'Morning Java Batch',
        trainerName: 'Ravi',
        courseProgressPercent: 60,
        completedMaterialsCount: 3,
        totalAssignedMaterialsCount: 5,
        attendancePercent: 92.5,
        upcomingExamsCount: 1,
        pendingAssignmentsCount: 1,
        completedTopics: ['Core Java'],
        pendingTopics: ['Spring Security'],
        recentMaterials: [],
        bookmarkedMaterials: [],
        recentlyViewedMaterials: [],
        upcomingClasses: [],
        recentAnnouncements: [],
        examPerformanceTrends: [],
        unreadNotificationsCount: 2,
        previewMode: user.roles.includes('SUPER_ADMIN'),
        previewStudents: user.roles.includes('SUPER_ADMIN')
          ? [{ studentId: 50, studentCode: 'RBG-001', fullName: 'Aarav Kumar', courseName: 'Java Full Stack', batchNumber: 101, batchName: 'Morning Java Batch' }]
          : [],
      });
    }
    if (url.includes('/api/student/portal/assignments')) return ok([]);
    if (url.includes('/api/student/portal/support')) return ok([]);
    if (url.includes('/api/staff/portal/classes')) return ok([]);
    if (url.includes('/api/staff/portal/assignments')) return ok([]);
    if (url.includes('/api/staff/portal/support')) {
      return ok({
        content: [{
          id: 9,
          ticketNumber: 'SUP-MXIT1E55',
          studentId: 50,
          studentCode: 'RBG-001',
          studentName: 'Aarav Kumar',
          category: 'OTHER',
          subject: 'Leave Request',
          description: 'i want leave for 2 days so please grant me leave',
          status: 'OPEN',
          priority: 'NORMAL',
          createdAt: new Date().toISOString(),
          replies: [],
        }],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 20,
      });
    }
    if (url.includes('/api/announcements/active')) {
      return ok([{
        id: 1,
        title: 'Holiday Notice',
        message: 'Institute will reopen on 27th.',
        priority: 'HIGH',
        targetAudience: 'ALL',
        status: 'PUBLISHED',
        createdAt: new Date().toISOString(),
      }]);
    }
    if (url.includes('/api/announcements')) {
      return ok({
        content: [{
          id: 1,
          title: 'Holiday Notice',
          message: 'Institute will reopen on 27th.',
          priority: 'HIGH',
          targetAudience: 'ALL',
          status: 'CANCELLED',
          createdByUsername: 'admin',
          createdAt: new Date().toISOString(),
        }],
        totalElements: 1,
        totalPages: 1,
        number: 0,
        size: 50,
      });
    }

    return ok({});
  });
}

test('Super Admin /materials-admin and /staff-learning-hub render cleanly without crashes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await installApiMocks(page, adminUser);

  await page.goto('/materials-admin', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Material Management' })).toBeVisible();
  await expect(page.getByText('Spring Security Guide')).toBeVisible();
  await page.getByRole('button', { name: 'Upload Material' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();

  await page.goto('/staff-learning-hub', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Classes, Assignments & Support Desk' })).toBeVisible();

  await page.goto('/student-dashboard', { waitUntil: 'networkidle' });
  await expect(page.getByText('Super Admin Preview Mode')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Welcome back, Aarav Kumar!' })).toBeVisible();

  await page.goto('/announcements', { waitUntil: 'networkidle' });
  await expect(page.getByRole('button', { name: 'Create Announcement' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Delete' })).toBeVisible();

  await page.goto('/support-desk', { waitUntil: 'networkidle' });
  await expect(page.getByText('Leave Request')).toBeVisible();
  await expect(page.getByRole('button', { name: /View & Reply/i })).toBeVisible();

  // Verify Light <-> Dark mode toggle and persistence across reload
  await page.getByRole('button', { name: 'toggle color mode' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(11, 17, 32)');
  await expect.poll(() => page.evaluate(() => {
    const img = document.querySelector('img[alt="RBG Technologies Logo"]');
    const toolbar = img?.closest('.MuiToolbar-root');
    return toolbar ? getComputedStyle(toolbar).backgroundColor : '';
  })).toBe('rgb(15, 23, 42)');
  await expect.poll(() => page.evaluate(() => {
    const chip = Array.from(document.querySelectorAll('.MuiChip-label')).find(el => el.textContent === 'SUPER_ADMIN');
    return chip ? getComputedStyle(chip).color : '';
  })).toBe('rgb(241, 245, 249)');
  await page.reload({ waitUntil: 'networkidle' });
  await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
  await page.getByRole('button', { name: 'toggle color mode' }).click();
  await expect.poll(() => page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('light');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/materials-admin', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Material Management' })).toBeVisible();
  const adminOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(adminOverflow).toBe(false);

  expect(errors).toEqual([]);
});

test('Student portal pages render cleanly on desktop and mobile with view-only restrictions', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await installApiMocks(page, studentUser);

  await page.goto('/student-dashboard', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Welcome back, Aarav Kumar!' })).toBeVisible();

  await page.goto('/materials', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Course Materials' })).toBeVisible();
  await expect(page.getByText('Spring Security Guide')).toBeVisible();
  await expect(page.getByRole('button', { name: /Upload Material/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Download/i })).toHaveCount(0);

  await page.goto('/my-assignments', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'My Assignments' })).toBeVisible();

  await page.goto('/support', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Help & Student Support' })).toBeVisible();

  await page.goto('/announcements', { waitUntil: 'networkidle' });
  await expect(page.getByText('Holiday Notice')).toBeVisible();
  await expect(page.getByText('Institute will reopen on 27th.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Create Announcement/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Delete/i })).toHaveCount(0);
  await expect(page.getByText('Target Audience')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/student-dashboard', { waitUntil: 'networkidle' });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);

  expect(errors).toEqual([]);
});
