# Phase 19 — Notifications & Communication Guide

## 1. Overview
The RBG Technologies Student Management System communication subsystem provides an in-app notification center and announcement broadcast system. It connects directly with academic events, examination schedules, fee tracking, and attendance analytics without external message brokers or third-party SMS/WhatsApp dependencies.

```text
React Frontend (Top Navbar Bell + Notification Center + Dashboard Widget)
       │
       ▼ REST (JWT Authenticated + Permission Gated)
Spring Boot Notification & Announcement Service
       │
       ▼ Idempotent & Non-Blocking Event Handlers
MySQL (notifications & announcements tables with Flyway V25)
```

---

## 2. Notification Types & Priorities

| Notification Type | Trigger Condition | Recipient | Default Priority | Action Target |
|---|---|---|---|---|
| `FEE_REMINDER` | Student has outstanding fee balance past due date | Student (and Accounts follow-up) | `HIGH` | `/my-fees` or `/fees` |
| `LOW_ATTENDANCE` | Student attendance falls below institute threshold (75%) | Student (and Trainer warning) | `HIGH` | `/attendance` |
| `EXAM_PUBLISHED` | Trainer/Admin publishes online assessment for a batch | Batch Students | `HIGH` | `/my-exams` |
| `RESULT_PUBLISHED` | Evaluation completed and exam results marked published | Attempting Student | `NORMAL` | `/my-results` |
| `GENERAL_ANNOUNCEMENT` | Authorized staff broadcasts notice (Institute/Course/Batch) | Targeted Users / Students | `NORMAL` / `URGENT` | `/notifications` |
| `PAYMENT_RECEIVED` | Successful fee installment payment recorded | Student | `NORMAL` | `/my-fees` |

---

## 3. Core Principles & Safety Boundaries

1. **Transaction Isolation & Fail-Safe Execution**:
   - Notifications are informational only.
   - Failures during notification dispatch (e.g. malformed user link, network blip) are caught and logged as warnings; **they never roll back underlying business transactions** (fee payments, exam publish, etc.).
2. **Idempotency & Anti-Spam Strategy**:
   - Every recurring alert uses an `idempotency_key` constraint.
   - Example format: `FEE_REMINDER_{feeId}_{date}` or `LOW_ATTENDANCE_{studentId}_{year}_{month}`.
   - Prevents duplicate alerts even if staff or batch tasks run multiple times within the same cycle.
3. **Strict Recipient Isolation**:
   - Students only see notifications addressed to their personal user account.
   - Unauthorized users cannot mark as read or inspect another user's notification by manipulating the ID.
4. **Zero Impact on Financial & Attendance Truth**:
   - Does not recalculate or modify fee discounts, final payable amounts, or attendance percentages. Consumes the authoritative rules established in previous phases.

---

## 4. Permissions & Role-Based Access

| Permission | Description | Assigned Roles |
|---|---|---|
| `NOTIFICATION_VIEW` | Access personal in-app notifications and unread badge count | `SUPER_ADMIN`, `ADMIN`, `TRAINER`, `ACCOUNTS`, `COUNSELLOR`, `VIEWER`, `STUDENT` |
| `NOTIFICATION_MANAGE` | Trigger automated fee reminders, attendance warnings, and alerts | `SUPER_ADMIN`, `ADMIN`, `ACCOUNTS` |
| `ANNOUNCEMENT_CREATE` | Create, draft, edit, publish, and deactivate institute announcements | `SUPER_ADMIN`, `ADMIN` |
| `ANNOUNCEMENT_VIEW` | View published institute broadcasts and target announcements | All authenticated roles |

---

## 5. API Reference

### Notifications API
- `GET /api/notifications`: Paginated list of notifications for the logged-in user (`unreadOnly`, `page`, `size`).
- `GET /api/notifications/unread-count`: Live count of unread notifications.
- `GET /api/notifications/recent`: Top 5 recent notifications for quick menu popover.
- `PATCH /api/notifications/{id}/read`: Mark a specific notification as read.
- `PATCH /api/notifications/read-all`: Mark all notifications as read for current user.
- `GET /api/notifications/fee-reminders`: Candidates list with outstanding balances.
- `POST /api/notifications/fee-reminders/send`: Dispatch customized fee reminder.
- `GET /api/notifications/low-attendance`: Candidates below configurable minimum attendance.
- `POST /api/notifications/low-attendance/send`: Dispatch attendance warning alert.

### Announcements API
- `GET /api/announcements`: Paginated list of all announcements.
- `GET /api/announcements/active`: Active announcements relevant to the current user's course/batch/role.
- `POST /api/announcements`: Create new announcement (`DRAFT` or immediate `PUBLISHED`).
- `PUT /api/announcements/{id}`: Update announcement details.
- `PATCH /api/announcements/{id}/publish`: Transition status to `PUBLISHED` and fan out in-app alerts.
- `PATCH /api/announcements/{id}/deactivate`: Deactivate/archive announcement.

---

## 6. Database Migration (Flyway V25)
- Script: `backend/src/main/resources/db/migration/V25__create_notifications_and_announcements.sql`
- Tables created:
  - `notifications`: stores recipient, student ID, type, title, message, priority, read status, timestamps, idempotency key.
  - `announcements`: stores title, content, target audience, course/batch links, status (`DRAFT`/`PUBLISHED`/`CANCELLED`), audit fields.
- Permissions seeded and mapped to all role groups.

---

## 7. Troubleshooting & Operations

### Common Issues:
1. **Unread count doesn't decrement**: Check that client sends `PATCH /api/notifications/{id}/read` with valid Bearer token.
2. **Duplicate alerts suppressed**: If staff attempts to send multiple low-attendance warnings in the same month, the idempotency check will skip generation to protect students from spam.
3. **Student has no user account**: If a student record exists without a linked user account, the notification is logged safely without throwing an exception.

---

## 8. Future Channels Backlog (Phase 20+)
The following external channels are planned for future phases under the `NotificationService` abstraction:
1. WhatsApp Gateway integration (via official WhatsApp Business API).
2. SMS Gateway integration (for critical OTPs and urgent attendance alerts).
3. Transactional SMTP Email notification delivery.
4. Mobile push notifications (Web Push / FCM).
