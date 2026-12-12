# Sweety — Blood Glucose Tracker

Sweety is a full-stack personal health monitoring web application built for registered diabetes patients to log up to four daily blood glucose readings and review daily, month-to-date, and previous monthly statistical reports.

Built with **React, Express.js, Node.js, and PostgreSQL**.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Main Features](#3-main-features)
4. [Technology Stack](#4-technology-stack)
5. [Application Architecture](#5-application-architecture)
6. [Project Folder Structure](#6-project-folder-structure)
7. [Database Schema](#7-database-schema)
8. [Installation Instructions](#8-installation-instructions)
9. [PostgreSQL Database Setup](#9-postgresql-database-setup)
10. [Environment Configuration](#10-environment-configuration)
11. [Database Schema & Seed Scripts](#11-database-schema--seed-scripts)
12. [Running the Application](#12-running-the-application)
13. [Demo Account Details](#13-demo-account-details)
14. [API Endpoint Documentation](#14-api-endpoint-documentation)
15. [Running Automated Tests](#15-running-automated-tests)
16. [Screenshots](#16-screenshots)
17. [Known Assumptions and Limitations](#17-known-assumptions-and-limitations)
18. [Future Improvements](#18-future-improvements)

---

## 1. Project Overview
Managing diabetes requires consistent daily glucose monitoring across key times of day—fasting morning and post-meal windows. Sweety provides a calm, healthcare-oriented SaaS dashboard where authenticated patients record readings, review historical logs, and inspect summary statistics computed directly from PostgreSQL.

## 2. Problem Statement
Patients need a reliable, private system that:
- Enforces clinical tracking boundaries (whole numbers between `40` and `600 mg/dL`, no future dates, maximum 1 reading per time slot, maximum 4 readings per day).
- Isolates health records strictly per authenticated patient.
- Calculates accurate daily, month-to-date, and previous calendar month reports—including leap years and year boundaries—without misleading zero statistics on empty days.

## 3. Main Features
- **Secure Authentication & Authorization**: Registration, login, `bcrypt` password hashing, JWT Bearer authentication, protected routes, and strict per-user ownership checks (`req.user.id`).
- **Daily Dashboard**: Personalized greeting, date selector, daily KPI cards (`Readings Logged X / 4`, `Highest`, `Lowest`, `Average`), 4 clearly separated reading slot cards (`Morning (Fasting)`, `After Breakfast`, `After Lunch`, `After Dinner`), quick-add actions, and recent history.
- **Complete Reading CRUD**: Add, filter by date or slot, paginate, edit, and delete readings (with confirmation modal).
- **Mandatory Backend & Database Validation**:
  - Missing glucose value → `"Please enter a glucose value."`
  - Non-integer or outside `40–600` → `"Value must be between 40 and 600 mg/dl."`
  - Duplicate slot on the same date → `"You already have a Morning / an After breakfast / an After lunch / an After dinner reading for this date."`
  - More than 4 readings on the same date → `"You can add only 4 readings per day."`
  - Future date → `"Date cannot be in the future."`
- **Reports**:
  - **Daily Report**: All readings for the selected date ordered by slot, plus highest, lowest, average (rounded to 1 decimal place), and count.
  - **Month-to-Date Report**: 1st day of the selected month through the selected date.
  - **Previous Monthly Report**: Entire previous calendar month (handling 28/29/30/31-day months and January → December year rollovers).
- **Responsive Healthcare UI**: Desktop sidebar navigation, tablet/mobile navigation drawer, and stacked mobile reading cards.

## 4. Technology Stack
- **Frontend**: React 18, JavaScript, Vite, React Router DOM, Axios, Tailwind CSS, Lucide React icons
- **Backend**: Node.js, Express.js, REST API, Helmet, CORS, dotenv
- **Database**: PostgreSQL 17 with `pg` (`Pool`) parameterized queries
- **Authentication**: `bcrypt` password hashing + `jsonwebtoken` (JWT)
- **Testing**: Jest + Supertest (backend integration against isolated `sweety_test` DB), Vitest + React Testing Library (frontend component/form tests)

## 5. Application Architecture
Sweety follows a 3-tier architecture:

```text
React UI (client/)
  └── Axios Service Layer (attaches Authorization: Bearer <JWT>)
        └── Express Router (server/src/routes/)
              └── authMiddleware (verifies JWT, sets req.user.id)
                    └── Controller & Validators (transactions & business rules)
                          └── PostgreSQL Pool (parameterized SQL $1, $2...)
```

- **Timezone-Safe Calendar Dates**: `server/src/config/db.js` overrides node-postgres OID `1082` (`DATE`) parsing so PostgreSQL returns pure `'YYYY-MM-DD'` strings instead of local JS `Date` objects.
- **Database-Level Integrity**: Business rules are enforced in Express transactions and backed by PostgreSQL `CHECK` and `UNIQUE` constraints to prevent race-condition violations.

## 6. Project Folder Structure
```text
sweety-blood-sugar-tracker/
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── components/
│       │   ├── common/      # Alert, Button, ConfirmModal, Input, Layout, LoadingSpinner, ProtectedRoute, ToastContainer
│       │   ├── dashboard/   # SlotOverviewCard, StatCard
│       │   ├── readings/    # ReadingFormModal, ReadingTable
│       │   └── reports/     # ReportSummaryCards, ReportTable
│       ├── context/         # AuthContext, ToastContext
│       ├── hooks/           # useAuth, useToast
│       ├── pages/           # Login, Register, Dashboard, Readings, Reports, Profile
│       ├── services/        # api, authService, readingService, reportService
│       ├── tests/           # Vitest + React Testing Library test suite
│       └── utils/           # dateUtils, slotUtils
└── server/
    ├── .env.example
    ├── jest.config.js
    ├── package.json
    ├── scripts/
    │   ├── initDb.js
    │   └── seed.js
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── config/db.js
    │   ├── controllers/     # authController, readingController, reportController
    │   ├── db/schema.sql
    │   ├── middleware/      # authMiddleware, errorMiddleware
    │   ├── routes/          # authRoutes, readingRoutes, reportRoutes
    │   └── utils/           # dateUtils, validators
    └── tests/               # Jest + Supertest API test suite
```

## 7. Database Schema
Defined in `server/src/db/schema.sql`:

### `users`
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` |
| `name` | `VARCHAR(120)` | `NOT NULL` |
| `email` | `VARCHAR(255)` | `NOT NULL UNIQUE` |
| `password_hash` | `TEXT` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

### `glucose_readings`
| Column | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `SERIAL` | `PRIMARY KEY` |
| `user_id` | `INTEGER` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| `reading_date` | `DATE` | `NOT NULL` |
| `time_slot` | `VARCHAR(20)` | `NOT NULL CHECK (time_slot IN ('MORNING','AFTER_BREAKFAST','AFTER_LUNCH','AFTER_DINNER'))` |
| `glucose_value` | `INTEGER` | `NOT NULL CHECK (glucose_value >= 40 AND glucose_value <= 600)` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |

- **Unique Constraint**: `uq_user_date_slot UNIQUE (user_id, reading_date, time_slot)` — guarantees at most one reading per slot per day (and at most 4 readings/day) per user.
- **Index**: `idx_readings_user_date ON glucose_readings (user_id, reading_date DESC)` — optimizes per-user history and report date-range queries.

## 8. Installation Instructions
Prerequisites: **Node.js 18+ (verified on v20.20.0)**, **npm**, and **PostgreSQL 14+ (verified on PostgreSQL 17)**.

```bash
git clone <your-repo-url>
cd "sweety blood sugar tracker"

cd server
npm install

cd ../client
npm install
```

## 9. PostgreSQL Database Setup
Create two databases in PostgreSQL (`psql` or `pgAdmin 4`):
```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test;
```

## 10. Environment Configuration
1. Copy `server/.env.example` to `server/.env`:
   ```env
   PORT=5000
   DATABASE_URL=postgresql://postgres:your_postgres_password@localhost:5432/sweety_db
   TEST_DATABASE_URL=postgresql://postgres:your_postgres_password@localhost:5432/sweety_test
   JWT_SECRET=replace_with_a_long_random_secret_string
   JWT_EXPIRES_IN=7d
   BCRYPT_SALT_ROUNDS=10
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   ```
2. *(Optional)* Copy `client/.env.example` to `client/.env` if your API runs on a custom URL (defaults to `http://localhost:5000/api`).

> **Security Note:** Never commit `.env` files or real credentials. Both `.env` and `server/.env` are excluded in `.gitignore`.

## 11. Database Schema & Seed Scripts
From `server/`:
```bash
# Initialize tables, constraints, and indexes in sweety_db
npm run db:init

# Populate demo patient account and sample multi-month readings (idempotent)
npm run db:seed
```

## 12. Running the Application
Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## 13. Demo Account Details
Created idempotently by `npm run db:seed` (fictional demo patient data):
- **Email:** `demo@sweety.health`
- **Password:** `DemoPassword123!`

You can click **Use Demo** on the Login page to populate these credentials automatically.

## 14. API Endpoint Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new patient (`{ name, email, password }`) → `201 { token, user }` |
| `POST` | `/api/auth/login` | Public | Authenticate patient (`{ email, password }`) → `200 { token, user }` |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user profile → `200 { user }` |

### Glucose Readings (`/api/readings`) — All Protected
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/readings` | List user's readings. Supports `?date=YYYY-MM-DD`, `?startDate=`, `?endDate=`, `?slot=`, `?page=1&limit=10` |
| `POST` | `/api/readings` | Create reading (`{ reading_date, time_slot, glucose_value }`) → `201 { reading }` |
| `GET` | `/api/readings/:id` | Fetch single owned reading → `200 { reading }` (`403` if owned by another user) |
| `PUT` | `/api/readings/:id` | Update owned reading (`{ reading_date, time_slot, glucose_value }`) → `200 { reading }` |
| `DELETE` | `/api/readings/:id` | Delete owned reading → `200 { message }` |

### Reports (`/api/reports`) — All Protected
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/reports/daily?date=YYYY-MM-DD` | Summary (`highest`, `lowest`, `average`, `totalReadings`) + ordered slot readings for that date |
| `GET` | `/api/reports/month-to-date?date=YYYY-MM-DD` | Summary + readings from the 1st of the selected month through `date` |
| `GET` | `/api/reports/monthly?date=YYYY-MM-DD` | Summary + readings for the entire previous calendar month |

## 15. Running Automated Tests

### Backend Integration Tests (Jest + Supertest + PostgreSQL `sweety_test`)
```bash
cd server
npm test
```
Covers registration, bcrypt hashing verification, login, JWT protection, all 5 reading validation rules, CRUD operations, cross-user `403` isolation, daily/MTD/monthly reports, leap years, year boundaries, and empty report states.

### Frontend Component & Form Tests (Vitest + React Testing Library)
```bash
cd client
npm test
```
Covers Login, Register, `ReadingFormModal` validation alerts & submission, `Reports` tab switching & empty states, and `ProtectedRoute` redirects.

## 16. Screenshots
Actual screenshots captured from the running local application (`http://localhost:5173`):

- **Login Page:** ![Sweety Login](docs/screenshots/01-login.png)
- **Main Dashboard (4 Reading Slots & Daily KPIs):** ![Sweety Dashboard](docs/screenshots/02-dashboard.png)
- **Add Reading Modal & Validation:** ![Sweety Add Reading Modal](docs/screenshots/03-add-reading-modal.png)
- **Reading History & Pagination:** ![Sweety Reading History](docs/screenshots/04-readings-history.png)
- **Month-to-Date Report:** ![Sweety Reports](docs/screenshots/05-reports.png)
- **Mobile Responsive Dashboard (375px):** ![Sweety Mobile Dashboard](docs/screenshots/06-mobile-dashboard.png)

## 17. Known Assumptions and Limitations
- **JWT Storage (`localStorage`)**: To match the stateless Bearer-token REST API, the React client stores the JWT in `localStorage`. While simple for an SPA, `localStorage` is accessible to JavaScript if an XSS vulnerability occurred; production deployments should migrate to `HttpOnly; Secure; SameSite` cookies.
- **Date Evaluation**: Future-date validation compares `YYYY-MM-DD` strings against the server's local calendar date (`getTodayDateString()`).
- **Single Role**: Designed strictly for personal patient tracking (no multi-role doctor/admin portal).

## 18. Future Improvements
- Migrate JWT transport to `HttpOnly` cookies with CSRF protection.
- Add interactive trend visualization using Recharts on the Reports page.
- Add CSV/PDF export for doctor visits.
- Add Docker Compose configuration for one-command local PostgreSQL + API + UI startup.
