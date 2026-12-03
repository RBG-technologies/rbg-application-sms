# RBG Technologies / RBG Institute Student Management System
## Long-Term Maintenance Plan & Operational Schedule (v1.0.0)

**Document ID**: `MNT-OPS-001`  
**Classification**: `Operational Maintenance Protocol`

---

### 1. Overview & Objective
This maintenance plan defines standard, disciplined routines to preserve high availability, data integrity, system security, and predictable performance for the **RBG Technologies Student Management System** without introducing excessive administrative burden.

---

### 2. Operational Maintenance Schedule

```
┌────────────────────────────────────────────────────────┐
│                   MAINTENANCE CADENCE                  │
├─────────────┬─────────────┬─────────────┬──────────────┤
│    DAILY    │   WEEKLY    │   MONTHLY   │  QUARTERLY   │
├─────────────┼─────────────┼─────────────┼──────────────┤
│ Automated   │ Backup      │ Dependency  │ DR Drill     │
│ Backup      │ Integrity   │ Updates     │              │
│             │             │             │              │
│ Health      │ Disk & Log  │ Index       │ Security     │
│ Probes      │ Rotation    │ Statistics  │ Audit        │
│             │             │             │              │
│ Error Rate  │ Audit Log   │ DB Growth   │ Access & RBAC│
│ Triage      │ Volume      │ Review      │ Permissions  │
└─────────────┴─────────────┴─────────────┴──────────────┘
```

---

### 3. Detailed Maintenance Tasks

#### 3.1 Daily Tasks (Automated / Continuous)
| Activity | Description | Tool / Script | Owner |
| :--- | :--- | :--- | :--- |
| **Automated Database Backup** | Full mysqldump generated at 02:00 UTC, gzipped, and stored in `/backups/daily/` | `cron` + `backup.sh` | Automated |
| **System Health Probes** | Actuator endpoint `/actuator/health` polling database connectivity, disk space, and memory | Health daemon / Nginx | Automated |
| **Error Rate Monitoring** | Monitor application error rate for spikes in HTTP 5xx responses or consecutive login locks | Log viewer / Alerting | DevOps On-Call |

#### 3.2 Weekly Tasks (Every Monday 09:00 AM)
| Activity | Description | Action Required |
| :--- | :--- | :--- |
| **Backup Verification** | Verify SHA256 checksums and file sizes of daily backup archives | Run `bash deployment/scripts/verify-backup.sh` |
| **Disk Space & Resource Review** | Confirm host storage has at least 25% free headroom; prune old dangling Docker images | Run `df -h` and `docker image prune -f` |
| **Log Rotation Review** | Ensure application logs in `backend/logs` and Nginx access logs are rotating properly | Check log file timestamps and sizes |
| **Failed Notification Review** | Review `notifications` table for failed delivery or unread status anomalies | Review notification counts in admin console |

#### 3.3 Monthly Tasks (1st of Every Month)
| Activity | Description | Action Required |
| :--- | :--- | :--- |
| **Security Dependency Review** | Scan frontend (`npm audit`) and backend (`mvn versions:display-dependency-updates`) for CVEs | Apply patch-level dependency updates |
| **Database Index & Statistics Optimization** | Update MySQL table index statistics for optimizer performance | Run `OPTIMIZE TABLE students, student_fees, attendance, audit_logs;` |
| **Database Growth Analysis** | Track storage trajectory to forecast disk requirements for upcoming academic batches | Inspect table data and index sizes in information schema |
| **Non-Destructive Restore Test** | Execute isolated database restore drill in a test container | Run `bash deployment/scripts/test-restore.sh` |

#### 3.4 Quarterly Tasks (End of Q1, Q2, Q3, Q4)
| Activity | Description | Action Required |
| :--- | :--- | :--- |
| **Disaster Recovery (DR) Drill** | Full simulation of server failover from raw backup to a clean Docker environment | Measure exact RTO and document drill outcome |
| **Role & Permission Audit** | Review all staff user accounts and ensure inactive/resigned personnel are deactivated | Cross-check active staff list with HR records |
| **Security Configuration Review** | Review SSL certificate validity, cipher suites, CORS rules, and Nginx security headers | Check `certbot certificates` and run SSL Labs check |
| **Technical Debt & Performance Review** | Review API response latency percentiles ($p95$, $p99$) and review slow query log | Tune composite indexes or optimize repository queries if needed |

---

### 4. Semantic Versioning & Patching Policy

The system strictly adheres to [Semantic Versioning 2.0.0](https://semver.org/):
- **PATCH Releases (e.g., v1.0.1)**: Reserved for urgent bug fixes, security patches, or minor configuration improvements. Zero database schema breaking changes.
- **MINOR Releases (e.g., v1.1.0)**: Backward-compatible enhancements, new reports, or optimized query routines. Migrations must follow the expand-contract pattern.
- **MAJOR Releases (e.g., v2.0.0)**: Substantial architectural upgrades or major workflow restructuring. Requires scheduled maintenance window and comprehensive regression testing.
