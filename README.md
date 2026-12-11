# AgriGrade — Smart Crop Quality & Pricing Management System

**AgriGrade** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application that connects farmers and buyers through verified quality inspections, standardized Grade A/B/C certification, fair price discovery, and transparent order tracking.

---

## Key Features

- **Role-Based Access Control (RBAC)**: Dedicated dashboards and protected routes for **Farmer**, **Admin**, and **Buyer** using HttpOnly JWT cookies and bcrypt password hashing.
- **Farmer Module**: Submit crops (with multi-image upload via Multer / Cloudinary), edit pending/rejected lots, view 5-parameter quality scorecards, compare expected vs approved prices, track buyer orders, and view sales analytics.
- **Admin Module**: Manage users (activate/deactivate), inspect pending crops across 5 quality parameters (Freshness, Appearance, Size & Uniformity, Physical Damage, Cleanliness) with configurable grade thresholds, manage approved pricing & `PriceHistory`, publish/unpublish marketplace listings, manage crop categories, update order statuses, and export CSV/print-ready reports.
- **Buyer Module**: Browse & filter quality-verified marketplace listings, inspect full quality reports, manage shopping cart with atomic stock protection against overselling, checkout with Cash on Delivery or verified Razorpay test mode, manage delivery addresses, and track/cancel eligible orders.
- **In-App Notifications**: Real-time unread notification count and panel for Farmers, Buyers, and Admins.

---

## Project Structure

```text
agrigrade/
├── backend/
│   ├── config/          # MongoDB & Cloudinary configuration
│   ├── controllers/     # Route business logic
│   ├── middleware/      # Auth, RBAC, Multer upload, sanitization, error handling
│   ├── models/          # 11 Mongoose schemas (User, Profiles, Crop, QualityReport, etc.)
│   ├── postman/         # Postman API collection
│   ├── routes/          # Express REST API routers
│   ├── scripts/         # Seed script & controlled Admin setup CLI
│   ├── services/        # Email (Nodemailer), Notifications, Payment (Razorpay)
│   ├── uploads/         # Local crop image storage fallback
│   ├── utils/           # AppError, asyncHandler, unitConverter
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # BrandLogo, NotificationBell, StatCard, OrderTimeline, EmptyState
│   │   ├── context/     # AuthContext, CartContext, NotificationContext, ToastContext
│   │   ├── layouts/     # Role-aware DashboardLayout
│   │   ├── pages/       # Landing, Auth, Farmer, Admin, Buyer pages
│   │   ├── routes/      # ProtectedRoute
│   │   ├── services/    # Axios API client
│   │   └── utils/       # Currency, date, badge, CSV export helpers
│   ├── .env.example
│   └── vite.config.js
└── README.md
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** running locally (`mongodb://127.0.0.1:27017/agrigrade`) or a MongoDB Atlas URI

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `.env` from `.env.example` and configure your values:

```bash
cp .env.example .env
```

Seed sample data (optional, recommended for demo):

```bash
npm run seed
```

Start the backend development server:

```bash
npm run dev
```

The API server runs at `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The React application runs at `http://localhost:5173`.

---

## Secure Admin Creation Process

Public registration (`/api/auth/register`) only permits **Farmer** and **Buyer** accounts. To create an Admin account securely:

```bash
cd backend
npm run create-admin
```

You will be prompted for `ADMIN_SETUP_SECRET` (configured in `backend/.env`), Admin name, email, phone, address, and password.

---

## Sample Seeded Accounts

After running `npm run seed` in `backend/`:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@agrigrade.com` | `Admin@123` |
| **Farmer 1** | `farmer1@agrigrade.com` | `Farmer@123` |
| **Farmer 2** | `farmer2@agrigrade.com` | `Farmer@123` |
| **Buyer 1** | `buyer1@agrigrade.com` | `Buyer@123` |
| **Buyer 2** | `buyer2@agrigrade.com` | `Buyer@123` |

---

## Optional Integrations

- **Cloudinary**: Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`. When omitted, images are stored safely under `backend/uploads/crops`.
- **Nodemailer**: Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS` in `backend/.env`. When omitted, password reset links are logged to the backend console in development mode.
- **Razorpay**: Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env`. When omitted, AgriGrade runs a safe server-verified Razorpay test mode using HMAC-SHA256 signature verification.
