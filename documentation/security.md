# RBG Institute Student Management System — Security Architecture

## 1. Executive Summary

Phase 3 establishes the enterprise security, multi-user authentication, and granular authorization foundation for the **RBG Institute Student Management System**. 

The backend acts as the authoritative gatekeeper for all actions. Frontend permission guards provide responsive user experience, while Spring Security ensures zero unauthorized API access.

---

## 2. Authentication Architecture

```
React Frontend                         Spring Boot Backend                     MySQL Database
      │                                         │                                      │
      │── 1. POST /api/auth/login ─────────────▶│                                      │
      │      { username, password }             │── 2. Find by username ──────────────▶│
      │                                         │◀─ 3. User, Roles, Permissions ───────│
      │                                         │                                      │
      │                                         │── 4. Verify password (BCrypt)        │
      │                                         │── 5. Check active == true            │
      │                                         │── 6. Log LOGIN_SUCCESS to audit      │
      │                                         │── 7. Generate JWT & Refresh Token    │
      │                                         │── 8. Persist Refresh Token ─────────▶│
      │◀─ 9. { accessToken, refreshToken, ──────│                                      │
      │        user: { roles, permissions } }   │                                      │
      │                                         │                                      │
      │── 10. API Request + Bearer JWT ────────▶│── 11. JwtAuthenticationFilter        │
      │                                         │       Validates claims & signature   │
      │                                         │       Sets SecurityContext           │
      │◀─ 12. 200 OK Response ──────────────────│── 12. Controller execution           │
```

### Key Highlights:
1. **Access Tokens**: Short-lived (default 30 minutes) stateless JWT signed with HMAC-SHA256 containing user ID, username, and role claims.
2. **Refresh Tokens**: Long-lived (default 7 days) unique tokens stored in the `refresh_tokens` database table, linked to the user account with expiration timestamps and revocation status (`revoked = false`).
3. **Token Refresh Flow**: When the access token expires, `POST /api/auth/refresh` issues a fresh access token without requiring re-entry of user credentials.
4. **Logout**: `POST /api/auth/logout` explicitly revokes the associated refresh token in the database and clears the user's client session.

---

## 3. Password Security & Storage

- **Hashing Algorithm**: Spring Security's `BCryptPasswordEncoder` (work factor 10+).
- **Zero Plain-Text Policy**:
  - Passwords are encrypted before persisting to the `users.password_hash` column.
  - Passwords are never returned in DTOs or JSON responses (`@JsonProperty(access = Access.WRITE_ONLY)` and DTO sanitization).
  - Passwords and token secrets are excluded from logs, error messages, and audit trail tables.
- **Password Policy**:
  - Minimum 8 characters.
  - Separate operations for user profile update vs password change.
  - Password change endpoint (`/api/auth/change-password`) enforces verification of the current password before applying a new encoded hash.
  - Password reset endpoint (`/api/users/{id}/reset-password`) allows authorized administrators (`USER_UPDATE`) to reset a temporary password.

---

## 4. Role & Permission Architecture

The authorization model is decoupled into a 5-tier relational structure:

```
USER ────▶ USER_ROLES ────▶ ROLE ────▶ ROLE_PERMISSIONS ────▶ PERMISSION
```

### Seeded Roles:
1. **`SUPER_ADMIN`**: Full institute governance and all permissions. Protected against accidental deactivation or deletion.
2. **`ADMIN`**: Operational management across students, courses, batches, attendance, exams, reports, and user administration.
3. **`TRAINER`**: Academic permissions — viewing students/batches, submitting attendance, grading exams, managing coding tests and assignments.
4. **`COUNSELLOR`**: Student inquiry handling, admissions, student records, batch schedules, and interview viewing.
5. **`ACCOUNTS`**: Fee structure management, payment receipts recording, outstanding dues tracking, financial exports.
6. **`PLACEMENT`**: Hiring partner companies, job opening postings, student interview scheduling, and placement tracking.
7. **`VIEWER`**: Institute-wide read-only access for auditors and observers.

### Method-Level Permission Checks:
Controllers use declarative Spring Security `@PreAuthorize("hasAuthority('...')")`:

```java
@PreAuthorize("hasAuthority('USER_VIEW')")
@GetMapping
public ResponseEntity<ApiResponse<Page<UserDto>>> getUsers(...)

@PreAuthorize("hasAuthority('USER_CREATE')")
@PostMapping
public ResponseEntity<ApiResponse<UserDto>> createUser(...)

@PreAuthorize("hasAuthority('USER_DELETE')")
@DeleteMapping("/{id}")
public ResponseEntity<ApiResponse<Void>> deleteUser(...)
```

---

## 5. Super Administrator Safeguards

To prevent accidental administrative lockout:
1. The system checks active counts before deleting any user: if the user holds the `SUPER_ADMIN` role and is the sole active super administrator, deletion is rejected with HTTP 409 Conflict.
2. Similarly, deactivating or stripping the `SUPER_ADMIN` role from the last active super administrator is blocked at the service layer.

---

## 6. Audit Logging

All security-sensitive operations generate immutable audit records stored in `audit_logs`:
- `LOGIN_SUCCESS`: Records username and IP address.
- `LOGIN_FAILURE`: Records attempted username and reason without storing submitted password.
- `LOGOUT`: Records user token invalidation.
- `PASSWORD_CHANGED`: Records self-service password update.
- `PASSWORD_RESET`: Records administrative password reset.
- `USER_CREATED`: Records new employee account creation.
- `USER_UPDATED`: Records profile changes.
- `USER_DEACTIVATED`: Records account suspension.
- `USER_ROLE_CHANGED`: Records changes in assigned roles.
- `ROLE_CREATED`, `ROLE_UPDATED`, `ROLE_PERMISSIONS_CHANGED`: Records role/permission updates.

---

## 7. Configuration & Environment Variables

| Variable | Default | Description |
|:---|:---|:---|
| `JWT_SECRET` | *(64-character base64 secret)* | Cryptographic HMAC secret for signing access tokens |
| `JWT_EXPIRATION_MINUTES` | `30` | Access token lifespan in minutes |
| `REFRESH_TOKEN_EXPIRATION_DAYS` | `7` | Refresh token lifespan in days |
| `FRONTEND_URL` | `http://localhost:5173,http://localhost:3000` | Allowed CORS origins for browser fetch/axios |

---

## 8. Default Development Accounts

During development initialization, seed accounts are created with password: `Admin@123`

| Username | Full Name | Primary Role | Key Permissions |
|:---|:---|:---|:---|
| `admin` | Super Administrator | `SUPER_ADMIN` | All System Permissions |
| `john` | John Trainer | `TRAINER` | Student/Batch view, Attendance, Exams, Coding |
| `priya` | Priya Counsellor | `COUNSELLOR` | Student view/create/update, Courses, Batches |
| `rahul` | Rahul Accounts | `ACCOUNTS` | Fee and Payment view/create/update |

---

## 9. Error Handling & Standard Responses

- **401 Unauthorized**: Missing, expired, or invalid JWT token (`{"success": false, "message": "Authentication required: ...", "timestamp": ...}`).
- **403 Forbidden**: Authenticated user lacking the specific required permission (`{"success": false, "message": "Access denied: You do not have permission...", "timestamp": ...}`).
- **400 Bad Request**: Input validation violations (`@Valid` field constraints).
- **409 Conflict**: Duplicate username, duplicate email, or attempting to disable the last super administrator.
