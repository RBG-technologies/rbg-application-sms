# RBG Technologies / RBG Institute Student Management System
## Post-v1.0 Product Enhancement Backlog

**Status**: `Planned for Future Iterations (Post-v1.0.0)`  
**Scope Notice**: These items represent high-value candidate features evaluated during Phases 1–23. They are deliberately held out of the v1.0.0 feature freeze to maintain absolute production stability and avoid scope creep.

---

### Category 1: User Experience & Mobility (UX)
| Feature ID | Item Title | Description | Target Version |
| :--- | :--- | :--- | :--- |
| `ENH-UX-01` | Progressive Web App (PWA) Offline Shell | Add PWA manifest and service worker caching for trainers marking attendance in low-connectivity classrooms | v1.1.0 |
| `ENH-UX-02` | Dark Mode Theme Toggle | Implement user-selectable dark/light aesthetic preference saved in browser local storage | v1.1.0 |
| `ENH-UX-03` | Drag-and-Drop Batch Calendar | Interactive visual calendar for scheduling batch session timings and classroom assignments | v1.2.0 |
| `ENH-UX-04` | Student Mobile Self-Service Portal | Responsive dedicated student view for reviewing personal attendance, exam schedules, and fee receipts | v1.2.0 |

---

### Category 2: Reporting & Advanced Analytics
| Feature ID | Item Title | Description | Target Version |
| :--- | :--- | :--- | :--- |
| `ENH-REP-01` | Automated PDF Report Generation | Server-side headless Chrome or OpenPDF engine rendering printable student transcripts and batch summaries | v1.1.0 |
| `ENH-REP-02` | Placement Analytics Funnel | Visual stage-by-stage funnel diagram tracking students from enrollment -> eligibility -> interviews -> placement offers | v1.2.0 |
| `ENH-REP-03` | Trainer Performance Metrics | Aggregate student feedback ratings correlated with batch exam passing percentages | v1.3.0 |

---

### Category 3: Communications & External Integrations
| Feature ID | Item Title | Description | Target Version |
| :--- | :--- | :--- | :--- |
| `ENH-COM-01` | WhatsApp Business Notifications | Integrate official WhatsApp Cloud API for automated fee receipt delivery and critical attendance warnings | v1.2.0 |
| `ENH-COM-02` | Payment Gateway Webhook Integration | Direct Razorpay / Stripe webhook processing for automated online fee collections without manual staff entry | v1.3.0 |
| `ENH-COM-03` | Biometric Attendance Hardware Sync | TCP/REST daemon capturing punch-in/out records from classroom biometric devices directly into daily attendance | v2.0.0 |

---

### Category 4: Performance & Architecture (Scale-Up)
| Feature ID | Item Title | Description | Target Version |
| :--- | :--- | :--- | :--- |
| `ENH-PERF-01` | Redis L2 Cache Provider | Introduce Redis distributed caching if horizontal multi-instance backend scaling is adopted in multi-campus expansion | v2.0.0 |
| `ENH-PERF-02` | S3-Compatible Object Storage | Option to store uploaded student compliance documents in AWS S3 or MinIO rather than local filesystem volumes | v2.0.0 |
