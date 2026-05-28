# Mahidol University — Graduate Student Profile & Thesis Management System

A production-ready monorepo for managing graduate student profiles, thesis records, defense examinations, and audit logs.

---

## 🗂 Repository Structure

```
mahidol-grad-system/
├── database/
│   └── schema.sql               # DDL + seed data
├── backend/                     # Node.js · Express · TypeScript · MySQL2 · ExcelJS
│   ├── src/
│   │   ├── server.ts            # Entry point
│   │   ├── app.ts               # Express app, CORS, routes
│   │   ├── types/index.ts       # Shared TS types
│   │   ├── middleware/auth.ts   # Mock RBAC (X-Mock-Role header)
│   │   ├── controllers/
│   │   │   ├── studentController.ts   # CRUD + Excel upload
│   │   │   ├── thesisController.ts    # Thesis + exam CRUD
│   │   │   └── logController.ts       # Audit log reader
│   │   ├── routes/
│   │   │   ├── studentRoutes.ts
│   │   │   ├── thesisRoutes.ts
│   │   │   └── logRoutes.ts
│   │   └── utils/
│   │       ├── db.ts            # MySQL2 connection pool
│   │       └── logger.ts       # writeLog() helper
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/                    # Next.js 14 · TypeScript · Tailwind · TanStack Query · Axios
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx           # Root layout (sidebar + topbar)
│   │   │   ├── page.tsx             # Dashboard
│   │   │   ├── students/page.tsx    # Student registry
│   │   │   ├── thesis-management/   # Thesis + exam split-panel
│   │   │   ├── exams/page.tsx       # Exam schedules table
│   │   │   └── logs/page.tsx        # Admin audit log viewer
│   │   ├── components/
│   │   │   ├── layout/Sidebar.tsx
│   │   │   ├── layout/Topbar.tsx    # Role switcher
│   │   │   ├── ui/index.tsx         # Modal, Badge, Pagination, Skeleton…
│   │   │   ├── students/
│   │   │   │   ├── StudentFormModal.tsx
│   │   │   │   ├── StudentDetailModal.tsx
│   │   │   │   └── ExcelUploadModal.tsx
│   │   │   └── thesis/ThesisFormModal.tsx
│   │   ├── hooks/
│   │   │   ├── useStudents.ts       # TanStack Query hooks
│   │   │   └── useThesis.ts         # Thesis + exam + log hooks
│   │   ├── lib/
│   │   │   ├── apiClient.ts         # Axios instance (X-Mock-Role injected)
│   │   │   └── roleContext.tsx      # React context for RBAC role
│   │   └── types/index.ts
│   ├── .env.local.example
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── tsconfig.json
└── package.json                 # Monorepo root (concurrently)
```

---

## ⚙️ Prerequisites

| Tool    | Minimum Version |
|---------|----------------|
| Node.js | 18.x           |
| MySQL   | 8.0            |
| npm     | 9.x            |

---

## 🚀 Quick Start

### 1. Database

```bash
mysql -u root -p < database/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env          # fill in DB_PASSWORD
npm install
npm run dev                   # http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev                   # http://localhost:3000
```

### 4. Run both at once (from repo root)

```bash
npm install         # installs concurrently
npm run dev
```

---

## 🔐 Role-Based Access Control (RBAC)

| Feature                        | Staff | Admin |
|-------------------------------|:-----:|:-----:|
| View / Search students        | ✅    | ✅    |
| Create / Edit students        | ✅    | ✅    |
| View / Edit thesis & exams    | ✅    | ✅    |
| Import Excel (Upload)         | ❌    | ✅    |
| View Audit Logs               | ❌    | ✅    |

**Testing:** Use the **role switcher dropdown** in the top-right corner of the UI to toggle between `Admin` and `Staff`. Each request sends an `X-Mock-Role` header picked up by the mock auth middleware.

---

## 📋 API Endpoints

### Students
| Method | Endpoint                   | Auth  | Description              |
|--------|---------------------------|-------|--------------------------|
| GET    | `/api/students`           | Any   | Paginated list + filters |
| GET    | `/api/students/refs`      | Any   | Reference dropdown data  |
| GET    | `/api/students/:id`       | Any   | Single student           |
| POST   | `/api/students`           | Any   | Create student           |
| PUT    | `/api/students/:id`       | Any   | Update student           |
| POST   | `/api/students/upload`    | Admin | Excel import + validation|

### Thesis & Exams
| Method | Endpoint                          | Auth | Description       |
|--------|----------------------------------|------|-------------------|
| GET    | `/api/theses`                    | Any  | Paginated list    |
| GET    | `/api/theses/:studentId`         | Any  | Thesis detail     |
| POST   | `/api/theses`                    | Any  | Create thesis     |
| PUT    | `/api/theses/:studentId`         | Any  | Update thesis     |
| GET    | `/api/theses/:studentId/exam`    | Any  | Exam detail       |
| POST   | `/api/theses/:studentId/exam`    | Any  | Create exam       |
| PUT    | `/api/theses/:studentId/exam`    | Any  | Update exam       |

### Logs
| Method | Endpoint      | Auth  | Description           |
|--------|--------------|-------|-----------------------|
| GET    | `/api/logs`  | Admin | Paginated audit logs  |
| GET    | `/api/logs/:id` | Admin | Single log entry   |

---

## 📊 Excel Import Rules (Business Validation)

| Rule   | Description                                           |
|--------|-------------------------------------------------------|
| VR-01  | ID must be exactly **7 numeric digits**               |
| VR-02  | No duplicate IDs **within the uploaded file**         |
| VR-03  | IDs must not already exist **in the database**        |
| VR-11  | MU email must end with `@student.mahidol.ac.th`       |
| VR-12  | Non-MU email must **NOT** use Mahidol domain          |
| REF    | Title, Gender, Curriculum Code/Type must match ref data |

---

## 🎨 Design System

- **Primary:** Deep Blue `#003A70`
- **Accent:** Elegant Gold `#D4AF37`
- **Font (display):** Outfit
- **Font (body):** Inter
- **Component classes:** `.card`, `.btn-primary`, `.btn-gold`, `.badge-*`, `.form-input`, `.data-table`, `.modal-panel` (defined in `globals.css`)
