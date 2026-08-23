# System Design & Architecture Write-Up

## Society Maintenance Tracker — Technical Architecture

This document details the architectural decisions and system design for the Society Maintenance Tracker, focusing on audit integrity, real-time overdue computation, photo asset storage, and decoupled asynchronous notifications.

---

### 1. Complaint Status History Model (Audit Ledger)

Traditional systems mutate a single `status` column, destroying historical context. In society operations, disputes frequently arise over when an issue was reported, when technicians were dispatched, and what notes were communicated.

To achieve complete transparency and compliance, we implemented an **append-only event ledger** design:
* **Primary Entity (`complaints`):** Maintains the current state (`status`, `priority`, `resolved_at`, `resident_id`) for fast single-row lookups and indexing.
* **Audit History Entity (`complaint_status_history`):** Every transition creates an immutable record capturing:
  * `from_status` & `to_status` (Enum: `Open`, `In Progress`, `Resolved`)
  * `actor_id` (Foreign Key referencing `users.id`, identifying whether an action was initiated by a resident or admin)
  * `note` (Free-text notes explaining actions, diagnostic details, or technician assignments)
  * `created_at` (UTC timestamp)

**Lifecycle Invariants:**
1. **Initial Creation:** Upon complaint submission by a resident, the system atomically inserts both the complaint and its initial transition (`None` $\rightarrow$ `Open`) with note `"Complaint raised by resident."`
2. **Terminal State:** Once a complaint transitions to `Resolved`, `resolved_at` is stamped and the complaint becomes immutable. Status update attempts on resolved tickets are rejected with HTTP 400 Bad Request to guarantee resolved tickets cannot be silently reopened or altered without formal committee procedures.

---

### 2. Overdue Detection Logic: Dynamic Computation vs. Scheduled Sync

The prompt specifies an admin-configurable overdue threshold where `Open` complaints exceeding this threshold automatically surface at the top of the admin list.

#### Architectural Choice: Dynamic On-Read Evaluation
Rather than running an asynchronous cron job that mutates an `is_overdue` database boolean flag every $N$ hours, our system computes `is_overdue` **dynamically at query time**:

$$\text{is\_overdue} = (\text{status} == \text{Open}) \quad \land \quad (\text{current\_utc\_timestamp} - \text{created\_at} \ge \text{threshold\_days})$$

#### Why This Is Superior:
1. **Zero Configuration Desync:** When an admin adjusts the overdue threshold in settings (e.g., from 3 days to 5 days), all active complaints immediately reflect the updated overdue status across the dashboard and complaints list without requiring a batch database migration or waiting for the next cron cycle.
2. **Elimination of Race Conditions:** No risk of background worker locks or stale data flags if an issue is updated right as a cron job runs.
3. **Admin Sorting Rule:** Complaints are queried with database-level filtering (category, status, priority, date range) and sorted via a deterministic 3-tier comparator:
   $$\text{Primary: } \text{is\_overdue DESC} \longrightarrow \text{Secondary: } \text{priority DESC (High > Med > Low)} \longrightarrow \text{Tertiary: } \text{created\_at DESC}$$
   This guarantees that critical overdue complaints always surface at the absolute top of the admin triage interface.

---

### 3. Photo Handling & Storage Strategy

Complaint photos require strict validation, tamper-proofing, and scalable storage:

1. **Pluggable Storage Abstraction (`StorageService`):**
   * Encapsulated behind an abstract interface allowing zero-downtime switching between **Local Static Storage** (default for self-contained deployments) and **Cloud Object Storage (S3 / Cloudinary / Supabase Storage)** using presigned upload URLs.
2. **Validation & Security Controls:**
   * **MIME Validation:** Validated on the backend against strict allowlists (`image/jpeg`, `image/png`, `image/webp`).
   * **Payload Size Limits:** Max 5MB per upload to protect storage quotas and bandwidth.
   * **Collision-Proof File Hashing:** Files are renamed to UUIDv4 strings (e.g., `550e8400-e29b-41d4-a716-446655440000.jpg`), preventing directory traversal vulnerabilities and file overwrites.

---

### 4. Decoupled Asynchronous Notification Pipeline

Email notifications are critical for resident engagement:
1. **Complaint Status Transitions:** Resident receives an automated status change notification containing previous status, new status, and the admin's note.
2. **Priority Announcements:** When an admin posts a notice with `is_important=True`, a priority broadcast email is dispatched to all registered residents.

```
Client HTTP Request (e.g., PATCH /status or POST /notices)
   │
   ▼
FastAPI Handler (Commits DB Transaction & Prepares Payload)
   │
   ├──► Fast HTTP 200/201 Response returned to Client (< 30ms)
   │
   └──► FastAPI BackgroundTasks Queue (Asynchronous Worker Execution)
          │
          ▼
       EmailService (ConsoleProvider / SMTPEmailProvider / ResendProvider)
          │
          ▼
       Formatted HTML & Plaintext Email Dispatched to Residents
```

By offloading email generation and network transmission to `BackgroundTasks`, API request latency remains under 30ms regardless of third-party SMTP response times. In development/testing, the system uses `ConsoleEmailProvider` or `MockEmailProvider` to print formatted email previews and allow unit test assertions without external credentials.
