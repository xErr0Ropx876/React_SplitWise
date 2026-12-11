# SplitWise+ — Smart Expense Splitting & Group Financial Management Platform

**Tagline:** *Split Expenses. Simplify Settlements. Stay in Balance.*

SplitWise+ is a production-ready MERN-stack web application for managing shared expenses, splitting bills accurately in integer paise (INR ₹), calculating net balances, simplifying group debts, tracking settlements, and visualizing financial analytics in real time.

---

## 1. Key Features

- **Authentication & Security:** JWT authentication, bcrypt password hashing, password strength validation, forgot/reset password flow, profile image upload, Helmet security headers, CORS, and rate limiting.
- **Group Management & Invitations:** Create groups with categories (`Friends`, `Travel`, `Home`, `Roommates`, `Family`, `College`, `Work`, `Other`), role-based access (`admin` / `member`), secure email + QR code invitations, member management with unsettled-balance protection, and group archiving.
- **Smart Expense Splitting Engine (Integer Paise):**
  - **Equal Split** with deterministic remainder-paise allocation (e.g., ₹100 / 3 = ₹33.34, ₹33.33, ₹33.33).
  - **Exact Amount Split** with strict sum validation.
  - **Percentage Split** with largest-remainder (Hamilton) allocation.
  - **Share-Based Split** with proportional integer-paise allocation.
- **Balance & Debt Simplification Engine:**
  - Authoritative net balance calculation (`paid - owed + settlementsPaid - settlementsReceived`).
  - Greedy two-pointer debt simplification heuristic (`calculateSimplifiedSettlements`) to reduce transfer count. *(Note: greedy matching is a practical heuristic and does not guarantee the globally minimum transaction count for every arbitrary input.)*
- **Settlement Management:** Partial and full settlements, overpayment & self-payment prevention, `idempotencyKey` duplicate protection, and auditable settlement reversal.
- **Real-Time Updates & Notifications:** Authenticated Socket.IO rooms (`group:<groupId>`, `user:<userId>`) for live expense, settlement, and notification delivery.
- **Dashboard & Financial Analytics:** Interactive Recharts visualizations (monthly trend, category doughnut, group spending bar chart, paid vs owed) with date-range filters.
- **Light & Dark Theme:** Responsive Tailwind CSS interface for desktop, tablet, and mobile.

---

## 2. Architecture & Folder Structure

```
splitWise/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB & Cloudinary configuration
│   │   ├── controllers/     # Route request handlers
│   │   ├── middleware/      # Auth, RBAC, validation, upload, error handling
│   │   ├── models/          # User, Group, Expense, Settlement, Invitation, Notification, ActivityLog
│   │   ├── routes/          # Express REST routers
│   │   ├── services/        # Splitting, balance, debt simplification, analytics, email, notifications
│   │   ├── sockets/         # Socket.IO server & JWT socket authentication
│   │   ├── tests/           # Jest unit & Supertest integration tests
│   │   ├── utils/           # Integer paise helpers, tokens, ApiError
│   │   ├── validators/      # express-validator schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/      # Common, dashboard, groups, expenses
    │   ├── context/         # AuthContext, ThemeContext, NotificationContext
    │   ├── hooks/           # useAuth, useSocket
    │   ├── pages/           # Login, Register, Dashboard, Groups, GroupDetails, Expenses, Settlements, Analytics, Notifications, Profile, Settings
    │   ├── services/        # Axios API clients
    │   ├── test/            # Vitest + React Testing Library tests
    │   └── utils/           # INR currency & date formatters
    ├── .env.example
    ├── vite.config.js
    └── package.json
```

---

## 3. Installation & Local Setup

### Prerequisites
- Node.js 18+ (tested with v22.16.0)
- MongoDB (local `mongod` or MongoDB Atlas URI)

### Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env and set MONGODB_URI and JWT_SECRET
npm install
npm run dev
```

### Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and backend runs at `http://localhost:5000`.

---

## 4. Running Tests

### Backend Unit & Integration Tests (Jest + Supertest + MongoDB Memory Server)
```bash
cd backend
npm test
```

### Frontend Component Tests & Production Build (Vitest + Vite)
```bash
cd frontend
npm test
npm run build
```

---

## 5. Deployment

- **Database:** Create a cluster on MongoDB Atlas and set `MONGODB_URI`.
- **Backend (Render / Railway):** Deploy `backend/` with `npm start`, setting `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and optional `CLOUDINARY_*` / `SMTP_*` environment variables. Health check endpoint: `GET /api/health`.
- **Frontend (Vercel / Netlify):** Deploy `frontend/` with build command `npm run build` and output directory `dist/`, setting `VITE_API_URL` and `VITE_SOCKET_URL` to your deployed backend URL.
