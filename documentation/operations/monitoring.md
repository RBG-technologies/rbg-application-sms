# RBG Technologies — Production Monitoring & Health Verification

## 1. Overview

The monitoring subsystem provides lightweight, real-time visibility into server health, Docker container stability, application layers, storage capacity, and backup recency without introducing complex third-party infrastructure.

---

## 2. Monitored Layers & Thresholds

| Metric / Service | Warning Threshold | Critical Threshold | Check Command / Probe |
| :--- | :--- | :--- | :--- |
| **Root Disk Storage** | **>= 70%** | **>= 90%** | `df /` |
| **Host Free RAM** | **< 500 MB** | **< 250 MB** | `free -m` |
| **Docker Containers** | Restarting > 3 times | Container Stopped | `docker compose ps` |
| **Backend Actuator** | Latency > 5s | Status != UP | `/actuator/health` |
| **MySQL Service** | High connection pool | Connection refused | `mysqladmin ping` |
| **Backup Freshness** | Age > 24 Hours | Age > 26 Hours or Missing | `stat backups/*.sql.gz` |

---

## 3. Monitoring Scripts

### Automated Continuous Monitoring Daemon
```bash
bash deployment/scripts/monitor-system.sh
```
Monitors Docker containers, disk usage, memory, backup freshness, and application health. Dispatches alerts via `send-alert.sh` when thresholds are breached.

### End-to-End Health Probe
```bash
bash deployment/scripts/health-check.sh
```
Probes Nginx -> React Frontend -> Spring Boot API -> MySQL and returns structured exit code (`0 = PASS`, `1 = FAIL`).

---

## 4. Scheduling Automated Health Checks

Add continuous 5-minute health monitoring to system cron:

```bash
crontab -e
```

```cron
# RBG Technologies System & Health Monitor (Runs every 5 minutes)
*/5 * * * * cd /home/ubuntu/app && bash deployment/scripts/monitor-system.sh >> /var/log/rbg_monitor.log 2>&1
```

---

## 5. Alerting & Notifications

The alert dispatcher (`deployment/scripts/send-alert.sh`) supports multi-channel dispatch with automatic 60-minute deduplication to prevent notification storms.

### Notification Channels
1. **Webhook (Slack / Discord / Teams)**:
   Set `ALERT_WEBHOOK_URL` in `.env.production`.
2. **Email (`mail` or `sendmail`)**:
   Set `ALERT_EMAIL` in `.env.production`.
3. **Local Audit Log**:
   Written to `deployment/logs/alerts.log`.

---

## 6. Manual Operational Diagnostic Commands

```bash
# Check Docker container status and health
docker compose -f docker-compose.prod.yml ps

# Live container resource utilization (CPU, RAM, Network I/O)
docker stats --no-stream

# Check disk space
df -h

# Check available memory
free -h

# Inspect recent backend logs
docker compose -f docker-compose.prod.yml logs --tail 50 backend

# Inspect Nginx access & error logs
docker compose -f docker-compose.prod.yml logs --tail 50 frontend
```
