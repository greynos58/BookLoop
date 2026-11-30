# BookLoop – Student Book Exchange Platform

**BookLoop** is a full-stack campus book marketplace built with **React.js**, **Python Flask**, and **MongoDB**. It enables verified students to list textbooks they no longer need, search for course materials on campus, send simple or book-for-book exchange requests, and allows administrators to oversee users, listings, and platform activity.

---

## Features

- **Modern Marketplace Landing Page**: Warm cream, navy blue, and orange responsive UI featuring hero search, featured textbook cards, subject categories, and a 3-step onboarding walkthrough.
- **Role-Based Authentication**: Student registration and login with `bcrypt` password hashing, `PyJWT` HS256 tokens stored in `HttpOnly; SameSite=Lax` cookies (plus `Bearer` header support), and strict `student` default role assignment.
- **Book Management (CRUD)**: Create, browse, search (by title, author, subject, or course code), filter (by category, condition, and `Sell`/`Exchange`/`Free` type), view details, and edit/delete listings with owner-only authorization.
- **Dual Exchange Request System**:
  - **Simple Book Request**: Request a listing directly with an optional message.
  - **Book-for-Book Exchange**: Offer one of your own available books in return.
  - **My Requests Hub**: Separate **Received** and **Sent** views with status tracking (`Pending`, `Accepted`, `Rejected`) and owner Accept/Reject controls that automatically update book availability.
- **Protected Admin Dashboard (`/admin`)**: Role-protected console displaying live platform statistics, registered student inspection (without exposing password hashes or tokens), book listing moderation, and exchange request status monitoring.

---

## Technologies Used

- **Frontend**: React 18, Vite 6, JavaScript (ES Modules), CSS3
- **Backend**: Python 3, Flask 3, Flask-CORS, PyMongo, PyJWT, bcrypt, python-dotenv
- **Database**: MongoDB (`BookLoopDB` — collections: `users`, `books`, `exchange_requests`)

---

## Project Folder Structure

```text
bookloop/
├── backend/
│   ├── app/
│   │   ├── models/
│   │   │   ├── book_model.py
│   │   │   ├── request_model.py
│   │   │   └── user_model.py
│   │   ├── routes/
│   │   │   ├── admin_routes.py
│   │   │   ├── auth_routes.py
│   │   │   ├── book_routes.py
│   │   │   ├── health_routes.py
│   │   │   └── request_routes.py
│   │   ├── services/
│   │   │   ├── admin_service.py
│   │   │   ├── auth_service.py
│   │   │   ├── book_service.py
│   │   │   └── request_service.py
│   │   ├── utils/
│   │   │   ├── db.py
│   │   │   ├── decorators.py
│   │   │   └── validators.py
│   │   ├── __init__.py
│   │   ├── cli.py
│   │   ├── config.py
│   │   └── extensions.py
│   ├── tests/
│   │   ├── test_admin.py
│   │   └── test_integration_audit.py
│   ├── .env.example
│   ├── requirements.txt
│   ├── run.py
│   └── seed_admin.py
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── landing/
│   │   │   └── layout/
│   │   ├── constants/
│   │   ├── context/
│   │   ├── data/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Python**: 3.10 or higher (`python --version`)
- **Node.js & npm**: Node.js LTS 18+ (`node -v`, `npm -v`)
- **MongoDB**: Local MongoDB Community Server running on port `27017` (or a MongoDB Atlas connection string)

---

## Installation Instructions

### 1. Backend Setup

From the project root:

```bash
# Optional: create and activate a virtual environment
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r backend/requirements.txt
```

### 2. Frontend Setup

From the project root:

```bash
cd frontend
npm install
```

---

## MongoDB Setup

1. Start your local MongoDB server (`mongod`) so it listens on `mongodb://localhost:27017`.
2. BookLoop uses the database **`BookLoopDB`** and automatically initializes indexes for `users`, `books`, and `exchange_requests` on first use.
3. Verify connectivity once the backend is running by visiting `http://127.0.0.1:5000/api/health`.

---

## Environment Variable Setup

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and replace the placeholder values with your own configuration:

```bash
cp backend/.env.example backend/.env
```

Variables in `backend/.env`:
- `FLASK_ENV` — `development` or `production`
- `FLASK_DEBUG` — `True` for local development, `False` in production
- `PORT` — Flask port (default `5000`)
- `MONGO_URI` — MongoDB connection URI (e.g., `mongodb://localhost:27017/BookLoopDB`)
- `MONGO_DB_NAME` — Target database name (`BookLoopDB`)
- `CORS_ORIGINS` — Comma-separated allowed frontend origins (e.g., `http://localhost:5173,http://127.0.0.1:5173`)
- `JWT_SECRET_KEY` — Strong random secret (at least 32 characters; required in production)
- `JWT_EXPIRATION_HOURS` — JWT lifetime in hours (default `24`)
- `COOKIE_SECURE` — `False` for local HTTP, `True` for HTTPS production
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FULL_NAME`, `ADMIN_UNIVERSITY` — Credentials used only by the admin seed script/CLI

### Frontend (`frontend/.env`, optional)

By default, Vite proxies `/api/*` requests to `http://127.0.0.1:5000`. If deploying separately, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_BASE_URL`.

---

## Admin Account Seeding Instructions

Admin accounts cannot be created through the public registration form. After configuring `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` (or your shell environment), run **either**:

```bash
python backend/seed_admin.py
```

or via the Flask CLI:

```bash
flask --app backend/run.py seed-admin
```

---

## Running the Application

Open two terminals from the project root:

**Terminal 1 – Start Flask Backend (`http://127.0.0.1:5000`):**
```bash
python backend/run.py
```

**Terminal 2 – Start React Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

---

## Running Tests & Production Build

**Backend Unit & Integration Tests:**
```bash
python -m unittest discover -s backend/tests -v
```

**Frontend Production Build:**
```bash
cd frontend
npm run build
```
