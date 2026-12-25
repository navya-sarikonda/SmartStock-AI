# SmartStock AI — Industrial Inventory Management System

A production-ready full-stack **MERN** industrial inventory management platform featuring real-time stock tracking, supplier management, automated low-stock alerts, PDF/Excel reporting, company-level data isolation, and an embedded **OpenAI** inventory assistant.

---

## Tech Stack

- **Frontend:** React 18, Vite 6, React Router v6, Axios, Recharts, jsPDF + AutoTable, SheetJS (`xlsx`), Lucide Icons, Modular CSS3
- **Backend:** Node.js (≥ 18, ES Modules), Express.js, Mongoose, JWT Auth, Bcrypt (12 rounds), Helmet, Strict CORS, Rate Limiting, Morgan
- **Database:** MongoDB Atlas (with multi-document transactions on replica sets + atomic fallback)
- **AI Integration:** OpenAI API (`openai` SDK) using predefined, validated, company-scoped read-only tool functions (never direct DB access by AI)
- **Testing:** Node.js Test Runner (`node:test` + `assert`) for backend; Vitest + jsdom for frontend

---

## Key Features

1. **Industrial SaaS Landing Page (`/`)** — Responsive navbar, hero with live control-room preview, 6 feature cards, How It Works workflow, About section, and footer.
2. **Secure Authentication** (`/login`, `/register`, `/forgot-password`) — Bcrypt password hashing (12 rounds), JWT sessions with Remember Me (`localStorage` 30d vs `sessionStorage` 1d), show/hide password, password strength meter, rate limiting, and SHA-256 hashed password reset tokens.
3. **Operations Dashboard (`/dashboard`)** — 6 dynamic KPI cards, 3 live Recharts graphs (Monthly Stock In/Out, Category Distribution, Inventory Overview), Recent Stock Activities, Low Stock Alerts, Recently Added Products, and Recent Transactions.
4. **Product Management (`/inventory`)** — Full CRUD with SKU, category, supplier, unit, quantity, min stock level, purchase & selling price, live unit margin preview, product detail modal, delete confirmation dialog, search, category/status filters, sorting, and server-side pagination.
5. **Categories (`/categories`) & Suppliers (`/suppliers`)** — Full CRUD, supplier details modal with linked products & transaction history, search, filters, and safe unassignment on delete.
6. **Stock In (`/stock-in`), Stock Out (`/stock-out`) & Movements (`/movements`)** — `StockTransaction` model with MongoDB transaction consistency, non-negative stock enforcement, live `previousStock → updatedStock` preview, automatic low-stock alert triggering, and paginated audit trail.
7. **Low Stock Alerts & Notifications (`/notifications`)** — Real persisted `Notification` records synced directly from MongoDB inventory, 2× minimum reorder suggestions, unread badge in topbar, mark-as-read & mark-all-read, auto-resolution on restock.
8. **Inventory Reports (`/reports`)** — 8 MongoDB aggregation reports (`Current Stock`, `Low Stock`, `Out of Stock`, `Stock In`, `Stock Out`, `Product-wise`, `Supplier-wise`, `Monthly`), filters, sorting, Recharts visualization, **Export PDF**, **Export Excel (`.xlsx`)**, and **Print**.
9. **AI Inventory Assistant (`/ai-assistant`)** — ChatGPT-style dark-blue & white chatbot with 8 suggested questions, animated typing indicator, persistent history (capped per user/company), copy reply button, polite off-topic scope guard, and live OpenAI + fallback support.

---

## Project Structure

```text
SmartStock-AI/
├── render.yaml                  # Render Blueprint config for backend
├── .gitignore
├── README.md
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── tests/smartstock.test.js # Automated backend tests
│   └── src/
│       ├── app.js               # Express app, Helmet, CORS, rate limiters, routes
│       ├── server.js            # Entry point, graceful shutdown, crash guards
│       ├── config/              # env.js, db.js, openai.js
│       ├── controllers/         # auth, dashboard, product, category, supplier, stockTransaction, stockMovement, notification, report, ai
│       ├── middleware/          # authMiddleware, errorMiddleware, rateLimitMiddleware, validateMiddleware
│       ├── models/              # User, Product, Category, Supplier, StockTransaction, Notification, ChatMessage
│       ├── routes/              # index.js + domain route modules (/api/v1/*)
│       ├── services/            # aiService, aiInventoryTools, inventoryService, analyticsService, notificationService, reportService
│       ├── utils/               # ApiError, ApiResponse, asyncHandler, companyScope, generateToken, logger
│       └── seed/seedData.js     # Sample industrial dataset
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── vercel.json              # Vercel SPA rewrites + security headers
    ├── index.html
    ├── .env.example
    └── src/
        ├── App.jsx, main.jsx
        ├── __tests__/smartstock.test.js
        ├── components/          # common/, layout/, landing/, auth/, dashboard/, inventory/, suppliers/, ai/
        ├── context/             # AuthContext, InventoryContext, ToastContext
        ├── hooks/               # useDebounce
        ├── layouts/             # MainLayout, AuthLayout
        ├── pages/               # Landing, Login, Register, ForgotPassword, Dashboard, Inventory, Categories, Suppliers, StockIn, StockOut, Movements, Notifications, InventoryReports, AIAssistant, Settings, NotFound
        ├── services/            # apiClient (Axios) + resource API services
        ├── styles/              # variables, reset, global, layout, components, pages, landing, auth, dashboard, inventory, reports, ai-assistant, enterprise
        └── utils/               # constants, formatters, tokenStorage, reportExports
```

---

## Environment Variables

### Backend (`backend/.env` — never commit this file)

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | Runtime environment | `production` |
| `PORT` | Yes | Server port (Render sets this automatically) | `5000` |
| `CLIENT_URL` | Yes | Comma-separated allowed CORS origins (no trailing slash) | `https://smartstock-ai.vercel.app` |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/smartstock_ai?retryWrites=true&w=majority` |
| `JWT_SECRET` | Yes | Long random secret key (required in production) | *(generate 64-byte hex string)* |
| `JWT_EXPIRES_IN` | No | Default JWT expiration | `7d` |
| `OPENAI_API_KEY` | Recommended | OpenAI API key (backend-only; never expose in frontend) | `sk-...` |
| `OPENAI_MODEL` | No | OpenAI chat model | `gpt-4o-mini` |

### Frontend (`frontend/.env` / Vercel Environment Variables)

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | Backend API base URL | Dev: `/api/v1` · Prod: `https://your-backend.onrender.com/api/v1` |

---

## Local Development

```powershell
# 1. Install dependencies
npm install --prefix backend
npm install --prefix frontend

# 2. Configure backend/.env (copy from backend/.env.example)

# 3. (Optional) Seed sample industrial data
npm run seed --prefix backend
# Demo login: admin@smartstock.ai / Password123!

# 4. Run backend (Terminal 1 -> http://localhost:5000)
npm run dev --prefix backend

# 5. Run frontend (Terminal 2 -> http://localhost:5173)
npm run dev --prefix frontend
```

### Tests & Production Build

```powershell
npm test --prefix backend
npm test --prefix frontend
npm run build --prefix frontend
```

---

## Production Deployment Guide

### Step 1: Database on MongoDB Atlas
1. Create a **MongoDB Atlas** account and launch an **M0 (Free)** or higher cluster (multi-document transactions are natively supported on Atlas replica sets).
2. Under **Database Access**, create a dedicated database user with a strong password and `Read and write to any database` (or scoped to `smartstock_ai`).
3. Under **Network Access**, add Render's outbound IPs (or `0.0.0.0/0` temporarily for initial setup, then restrict as appropriate).
4. Click **Connect → Drivers** and copy your SRV URI, replacing `<password>` and specifying the database name `smartstock_ai`:
   ```env
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/smartstock_ai?retryWrites=true&w=majority
   ```
5. *(Note)* In production `autoIndex` is disabled (`!env.isProduction`) for startup safety. Run `npm run seed` once against Atlas (or let Mongoose build indexes once during staging) to create compound unique indexes cleanly.

### Step 2: Backend on Render
1. Push this repository to GitHub/GitLab (verify `.env` and `node_modules/` are ignored via `.gitignore`).
2. In **Render Dashboard**, choose **New → Web Service** (or **New → Blueprint** to auto-import [render.yaml](render.yaml)).
3. Configure service settings:
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/v1/health`
4. Add environment variables in Render:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your Atlas URI>`
   - `JWT_SECRET=<generate a strong random secret>`
   - `JWT_EXPIRES_IN=7d`
   - `OPENAI_API_KEY=<your OpenAI API key>`
   - `OPENAI_MODEL=gpt-4o-mini`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app` *(update immediately after Step 3 if unknown)*
5. Deploy and verify `https://<your-render-service>.onrender.com/api/v1/health` returns:
   ```json
   {
     "success": true,
     "data": {
       "service": "SmartStock AI API",
       "status": "operational",
       "database": { "connected": true, "state": "connected" },
       "openaiConfigured": true
     }
   }
   ```

### Step 3: Frontend on Vercel
1. In **Vercel Dashboard**, click **Add New → Project** and import your repository.
2. Configure build settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add environment variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`
4. Deploy! [frontend/vercel.json](frontend/vercel.json) automatically handles SPA route rewrites (`/dashboard`, `/inventory`, `/reports`, `/ai-assistant`, etc.) and security headers.
5. Return to **Render → Environment** and confirm `CLIENT_URL` matches your exact Vercel domain (no trailing slash). If using multiple domains (preview + custom), separate them with commas:
   ```env
   CLIENT_URL=https://smartstock-ai.vercel.app,https://app.yourdomain.com
   ```

---

## REST API Reference (`/api/v1`)

| Module | Endpoints | Auth |
| --- | --- | --- |
| Health | `GET /health` | Public |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`, `PATCH /auth/profile` | Public / JWT |
| Dashboard | `GET /dashboard/overview` | JWT |
| Products | `GET/POST /products`, `GET/PATCH/DELETE /products/:id` | JWT (write: `admin`/`manager`) |
| Categories | `GET/POST /categories`, `PATCH/DELETE /categories/:id` | JWT (write: `admin`/`manager`) |
| Suppliers | `GET/POST /suppliers`, `GET/PATCH/DELETE /suppliers/:id` | JWT (write: `admin`/`manager`) |
| Transactions | `GET/POST /transactions`, `POST /transactions/stock-in`, `POST /transactions/stock-out` | JWT |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | JWT |
| Reports | `GET /reports/types`, `GET /reports?type=...` | JWT |
| AI Assistant | `GET /ai/history`, `POST /ai/chat`, `DELETE /ai/history` | JWT + AI rate limit |

---

## Post-Deployment Verification Checklist
- [ ] `GET /api/v1/health` shows `database.connected: true` and `openaiConfigured: true`.
- [ ] Registration, Login, Remember Me, Logout, and protected route redirects work on Vercel URL.
- [ ] Creating/editing/deleting Products, Categories, and Suppliers persists across browser refreshes in Atlas.
- [ ] Stock In increases qty, Stock Out decreases qty, negative Stock Out is blocked, and low-stock alerts appear in Topbar & `/notifications`.
- [ ] All 8 reports load real data and export clean PDF and Excel files.
- [ ] AI Assistant answers inventory questions from real MongoDB data and politely redirects off-topic questions.
- [ ] Confirm `.env` is NOT committed to Git history (`git status`).
