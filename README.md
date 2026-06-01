# ValuEnable ERP — Operations Management System

A full-stack ERP built with **Node.js + Express + MongoDB Atlas** backend and **Vite + React + Tailwind CSS** frontend.

---

## 🗂 Project Structure

```
valuenable/
├── backend/                  ← Express API server
│   ├── middleware/
│   │   └── auth.js           ← JWT auth + RBAC middleware
│   ├── models/               ← Mongoose schemas
│   │   ├── Member.js
│   │   ├── Product.js
│   │   ├── Task.js
│   │   ├── Call.js
│   │   └── Leave.js
│   ├── routes/               ← REST API routes
│   │   ├── auth.js           ← Login / register
│   │   ├── members.js
│   │   ├── products.js
│   │   ├── tasks.js
│   │   ├── calls.js
│   │   ├── leaves.js
│   │   └── excel.js          ← Import/export engine
│   ├── public/               ← Built frontend (auto-generated)
│   ├── server.js             ← Entry point
│   ├── seed.js               ← DB seeder (creates Manager account)
│   ├── .env                  ← Environment variables
│   └── package.json
│
├── frontend/                 ← Vite + React app
│   ├── src/
│   │   ├── context/
│   │   │   ├── AppContext.jsx    ← Global state + polling
│   │   │   └── AuthContext.jsx   ← Auth state provider
│   │   ├── components/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Topbar.jsx
│   │   │   ├── Avatar.jsx
│   │   │   ├── MetricCard.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── StatusSelect.jsx
│   │   │   └── ExcelIO.jsx       ← Upload/download UI
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Members.jsx
│   │   │   ├── Leaves.jsx
│   │   │   ├── Tasks.jsx
│   │   │   ├── SASProducts.jsx
│   │   │   ├── ProductDetail.jsx
│   │   │   ├── Delayed.jsx
│   │   │   └── Calls.jsx
│   │   ├── utils/
│   │   │   ├── api.js            ← Axios wrapper with JWT interceptor
│   │   │   └── helpers.js        ← Formatters, matchers
│   │   ├── App.jsx               ← Router + layout
│   │   ├── main.jsx
│   │   └── index.css             ← Tailwind + custom classes
│   └── package.json
│
└── package.json              ← Root scripts
```

---

## ⚡ Quick Start

### Prerequisites

- **Node.js** >= 18
- **MongoDB Atlas** cluster (or local MongoDB instance)
- **npm** >= 9

### 1. Clone & install

```bash
cd valuenable
npm run install:all
```

### 2. Configure environment

Create **backend/.env**:

```
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/valuenable
PORT=5000
NODE_ENV=development
```

Create **frontend/.env** (optional, defaults to `/api`):

```
VITE_API_URL=/api
```

### 3. Seed the database (first time only)

```bash
npm run seed
```

Creates the default Manager account:
- Email: `manager@valuenable.com`
- Password: `manager123`

### 4. Run in development (two terminals)

**Terminal 1 — Backend:**
```bash
npm run dev:backend
# Runs on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
npm run dev:frontend
# Runs on http://localhost:3000
# Auto-proxies /api → :5000
```

### 5. Production build (single server)

```bash
npm run build        # builds frontend → backend/public
npm start            # serves everything on :5000
```

Open http://localhost:5000

---

## 🔐 Authentication & RBAC

The app uses **JWT-based authentication** with two access levels:

| Role | Description |
|------|-------------|
| **Manager** | Full access — create, edit, delete all records |
| **Member** | Read-only access — view data, apply for own leaves |

- Login stores the JWT token and role in `localStorage`
- Backend enforces access via `requireAccess('Manager')` middleware on all POST/PUT/DELETE routes
- Frontend gates action buttons using `localStorage.getItem('role') === 'Manager'`
- Login failures display an inline error banner on the login form

### Auth Endpoints

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| POST | `/api/auth/login` | None | `{ email, password }` → `{ token, user }` |
| POST | `/api/auth/register` | Manager | `{ name, email, password }` → register new member |

---

## 🌐 API Reference

### CRUD Endpoints

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| GET | `/api/members` | Any | List all members |
| POST | `/api/members` | Manager | Create member |
| PUT | `/api/members/:id` | Manager | Update member |
| DELETE | `/api/members/:id` | Manager | Delete member |
| GET | `/api/products` | Any | List all products |
| POST | `/api/products` | Manager | Create product |
| PUT | `/api/products/:id` | Manager | Update product |
| DELETE | `/api/products/:id` | Manager | Delete product |
| GET | `/api/tasks?pid=X&mid=Y` | Any | List tasks (filterable) |
| POST | `/api/tasks` | Manager | Create task |
| PUT | `/api/tasks/:id` | Manager | Update task |
| DELETE | `/api/tasks/:id` | Manager | Delete task |
| GET | `/api/leaves` | Any | List all leaves |
| PUT | `/api/leaves/:id` | Manager | Update leave status |
| DELETE | `/api/leaves/:id` | Manager | Delete leave |
| GET | `/api/calls` | Any | List all calls |
| POST | `/api/calls` | Manager | Create call |
| PUT | `/api/calls/:id` | Manager | Update call |
| DELETE | `/api/calls/:id` | Manager | Delete call |

### Excel Engine

| Method | URL | Auth | Description |
|--------|-----|------|-------------|
| POST | `/api/excel/upload` | Manager | `{ collection, rows[] }` → bulk upsert |
| GET | `/api/excel/download/:collection` | Any | Download .xlsx |

### Excel Upload Format

Send JSON body: `{ "collection": "tasks", "rows": [...] }`

Each row must match the schema. Rows with matching `id` are updated; new rows are inserted.

---

## 🗃 MongoDB Schemas

All IDs are stored as **String** to prevent type-mismatch issues across Excel imports and UI forms.

```
members:  { id, name, role, avc, email, access, password, createdon, updatedat }
products: { id, name, desc, icon, st, createdOn, updatedAt }
tasks:    { id, title, type, pid, mid, prio, st, due, desc, createdon, updatedat }
calls:    { id, client, purpose, type, date, time, dur, mid }
leaves:   { id, mid, type, from, to, days, st, createdon, updatedat }
```

---

## 📊 Features

- **Role-based access** — Manager vs Member permissions enforced on every action
- **Dashboard** — Live metrics: open tasks, overdue tasks, members on leave today, calls today
- **Team members** — CRUD with avatar color selection, role assignment
- **Leave management** — Apply, approve/reject workflow with status badges
- **Task tracker** — Filter by type/product/member/priority, inline status updates
- **SAS Products** — Product cards with per-product task/bug/overdue counts, add/edit/delete
- **Product detail** — Drill-down view for each product's tasks
- **Delayed items** — Overdue report with delay duration tracking
- **Client calls** — Schedule and track POC/Walkthrough/Query calls
- **Excel import** — Upload any collection sheet, auto-detects table from headers, auto-upserts by row ID
- **Excel export** — Download any collection as formatted .xlsx
- **SweetAlert2** — All confirmations, errors, and success toasts
- **Auto-refresh** — Global state polling every 30 seconds
- **Invisible scrollbars** — Clean UI with hidden scrollbar tracks on all scrollable areas

---

## 🔧 Environment Variables

**backend/.env**
```
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/valuenable
PORT=5000
NODE_ENV=production
JWT_SECRET=valuenable_jwt_secret_change_in_prod
```

**frontend/.env**
```
VITE_API_URL=/api
```

---

## 🛠 Troubleshooting

| Problem | Likely Cause | Fix |
|---------|--------------|-----|
| 401 "Invalid credentials" on login | Email case mismatch (saved as "John@gmail.com" but typing "john@gmail.com") | Backend lowercases email on save now; re-create the member |
| 401 "Invalid credentials" on login | Password stored as plain text (old data) | Delete member and re-create; backend now hashes passwords with bcrypt |
| 403 Forbidden on POST/PUT/DELETE | User is a Member, not a Manager | Login with a Manager account (`manager@valuenable.com` / `manager123`) |
| 403 Forbidden on POST/PUT/DELETE | Old account has `access: 'admin'` instead of `'Manager'` | Update the member's access to `'Manager'` in the database |
| "On Leave Today" shows 0 | Date/timezone mismatch | Fixed — app now uses local date strings instead of UTC ISO strings |

---

## 📄 License

MIT
