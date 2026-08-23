# 🏢 Society Maintenance Tracker

> A complete, production-ready full-stack apartment maintenance complaint lifecycle and society notice portal. Built with **FastAPI**, **Next.js 15 (App Router)**, **PostgreSQL / SQLite**, **TypeScript**, and **Tailwind CSS**.

## Live Demo

- **Frontend (Vercel):** [https://society-maintenance-tracker.vercel.app](https://society-maintenance-tracker.vercel.app)
- **Backend API (Render):** [https://society-maintenance-backend-0e6u.onrender.com](https://society-maintenance-backend-0e6u.onrender.com)

---

##  Features Overview

### 1. Resident Portal
- **Secure Authentication:** JWT-based registration and login with apartment flat number tracking.
- **Raise Complaints:** Submit maintenance issues with category, description, and optional photo attachment (with client & server-side validation).
- **Full Lifecycle Status History:** Interactive timeline displaying every status transition (`Open` $\rightarrow$ `In Progress` $\rightarrow$ `Resolved`), timestamp, actor identity, and administrative notes.
- **Notice Board:** View society announcements with pinned priority notices.

### 2. Admin Management Suite
- **Triage & Management:** View all complaints society-wide with category, status, priority, and date range filters.
- **Dynamic Overdue Pinning:** Any complaint remaining `Open` beyond an admin-configured threshold of days is dynamically flagged overdue and surfaced at the **top** of the admin triage interface.
- **Status Transitions & Notes:** Move complaints through `Open` $\rightarrow$ `In Progress` $\rightarrow$ `Resolved`. Every transition records an immutable audit record and triggers asynchronous resident email updates.
- **Configurable Settings:** Adjust the overdue threshold in days via the UI/API with instant dynamic recalculation.
- **Notice Publishing:** Post circulars with an option to mark them as **Important** (which pins them to the top and broadcasts email alerts to all residents).
- **Analytics Dashboard:** Visual KPI cards, status distribution metrics, and category breakdown bars.

---

##  Tech Stack

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Backend** | Python 3.12, FastAPI | Asynchronous RESTful API, Pydantic v2 schemas |
| **Database** | PostgreSQL / SQLite | Async SQLAlchemy 2.0 (`asyncpg` / `aiosqlite`) |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript | Tailwind CSS, Lucide Icons, responsive mobile-friendly UI |
| **Authentication** | JWT (JSON Web Tokens) | Role-Based Access Control (`resident`, `admin`) |
| **File Storage** | Pluggable Storage Service | Local static file serving + S3/Cloudinary presigned URLs |
| **Email Service** | Pluggable Email Providers | Async background tasks via `Console`, `SMTP`, `Resend` |
| **Testing** | Pytest, Pytest-Asyncio, HTTPX | 100% passing integration tests for auth, lifecycle, and overdue logic |

---

##  Demo Login Credentials

The system includes a database seeder with ready-to-use accounts:

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@society.com` | `AdminPass123!` | Society Secretary / Management Committee |
| **Resident 1** | `alice@society.com` | `ResidentPass123!` | Alice Johnson (Flat A-101) |
| **Resident 2** | `bob@society.com` | `ResidentPass123!` | Bob Smith (Flat B-402) |
| **Resident 3** | `charlie@society.com` | `ResidentPass123!` | Charlie Davis (Flat C-305) |

*(One-click autofill buttons for these credentials are built directly into the login page!)*

---

##  Quick Start & Local Setup

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables (defaults to SQLite for zero-config local run)
cp .env.example .env

# Seed initial admin, demo residents, sample complaints, and notices
python -m app.seed

# Start the FastAPI server
uvicorn app.main:app --reload --port 8000
```
Backend API will be accessible at: `http://localhost:8000`
Interactive Swagger API docs at: `http://localhost:8000/docs`

---

### 2. Frontend Setup

```bash
# Navigate to frontend directory (in a new terminal)
cd frontend

# Install npm dependencies
npm install

# Configure environment variables
cp .env.example .env.local

# Run the development server
npm run dev
```
Frontend Web Portal will be accessible at: `http://localhost:3000`

---

### 3. Running with Docker Compose

To launch the complete stack with PostgreSQL, FastAPI, and Next.js in containers:

```bash
docker-compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`

---

##  Running Automated Tests

The test suite validates authentication, role enforcement, status history recording, dynamic overdue detection, and email triggers:

```bash
cd backend
.\venv\Scripts\pytest -v
```

---

##  Database Schema & ER Diagram

```
+------------------------------------+          +--------------------------------------------+
|               users                |          |                 complaints                 |
+------------------------------------+          +--------------------------------------------+
| id             VARCHAR(36) [PK]    |<----+    | id             VARCHAR(36) [PK]            |
| name           VARCHAR(100)        |     |    | title          VARCHAR(200)                |
| email          VARCHAR(255) [UQ]   |     |    | category       VARCHAR(50) [ENUM]          |
| hashed_password VARCHAR(255)       |     |    | description    TEXT                        |
| role           VARCHAR(20) [ENUM]  |     |    | photo_url      VARCHAR(500)                |
| flat_number    VARCHAR(50)         |     |    | status         VARCHAR(30) [ENUM]          |
| phone_number   VARCHAR(30)         |     |    | priority       VARCHAR(20) [ENUM]          |
| created_at     TIMESTAMP           |     +--->| resident_id    VARCHAR(36) [FK -> users.id]|
| updated_at     TIMESTAMP           |     |    | created_at     TIMESTAMP                   |
+------------------------------------+     |    | updated_at     TIMESTAMP                   |
                  |                        |    | resolved_at    TIMESTAMP                   |
                  |                        |    +--------------------------------------------+
                  |                        |                          |
                  |                        |                          | 1:N
                  |                        |                          v
                  |                        |    +--------------------------------------------+
                  |                        |    |          complaint_status_history          |
                  |                        |    +--------------------------------------------+
                  |                        |    | id             VARCHAR(36) [PK]            |
                  |                        +--->| complaint_id   VARCHAR(36) [FK]            |
                  |                             | from_status    VARCHAR(30) [ENUM]          |
                  |                             | to_status      VARCHAR(30) [ENUM]          |
                  +---------------------------->| actor_id       VARCHAR(36) [FK -> users.id]|
                  |                             | note           TEXT                        |
                  |                             | created_at     TIMESTAMP                   |
                  |                             +--------------------------------------------+
                  v
+------------------------------------+          +--------------------------------------------+
|              notices               |          |              system_settings               |
+------------------------------------+          +--------------------------------------------+
| id             VARCHAR(36) [PK]    |          | key            VARCHAR(100) [PK]           |
| title          VARCHAR(255)        |          | value          TEXT                        |
| body           TEXT                |          | description    VARCHAR(255)                |
| is_important   BOOLEAN             |          | updated_at     TIMESTAMP                   |
| posted_by      VARCHAR(36) [FK]    |          +--------------------------------------------+
| created_at     TIMESTAMP           |
| updated_at     TIMESTAMP           |
+------------------------------------+
```

---

## 📡 API Endpoints Reference

Base URL: `/api/v1`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new resident account |
| `POST` | `/auth/login` | Public | Log in with credentials to receive JWT token |
| `GET` | `/auth/me` | Authenticated | Get current authenticated user profile |
| `POST` | `/complaints/` | Resident | Raise a new maintenance complaint |
| `GET` | `/complaints/my` | Resident | List complaints filed by current resident |
| `GET` | `/complaints/` | Admin | List all complaints (with filters, overdue sorted to top) |
| `GET` | `/complaints/{id}` | Resident/Admin | View single complaint with full status history timeline |
| `PATCH` | `/complaints/{id}/status` | Admin | Transition status (`Open` $\rightarrow$ `In Progress` $\rightarrow$ `Resolved`) + note |
| `PATCH` | `/complaints/{id}/priority` | Admin | Update complaint priority (`Low`, `Medium`, `High`) |
| `GET` | `/notices/` | Authenticated | View notices (important pinned to top) |
| `POST` | `/notices/` | Admin | Post a notice (with optional `is_important` email broadcast) |
| `DELETE`| `/notices/{id}` | Admin | Delete a notice |
| `GET` | `/dashboard/stats` | Admin | Get metrics summary, category & status breakdown |
| `GET` | `/settings/overdue-threshold` | Admin | Read current overdue threshold in days |
| `PUT` | `/settings/overdue-threshold` | Admin | Update overdue threshold in days |
| `POST` | `/uploads/photo` | Authenticated | Upload photo attachment for complaints |

---

## 🌐 Deployment Architecture

### 1. Backend on Render / Railway
- Deploy using the provided `Dockerfile` or `render.yaml` blueprint.
- Set `DATABASE_URL` to a managed PostgreSQL instance (e.g. Neon, Supabase, or Render Postgres).
- Set `EMAIL_PROVIDER=resend` with `RESEND_API_KEY` or `EMAIL_PROVIDER=smtp` for live email delivery.

### 2. Frontend on Vercel
- Import repository into Vercel.
- Framework Preset: **Next.js**.
- Environment Variable: `NEXT_PUBLIC_API_URL=https://your-backend.onrender.com`.
