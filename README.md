# StorePulse — Store Rating Platform

Full-stack web application for submitting and managing store ratings (1 to 5), with role-based access control for **System Administrators**, **Normal Users**, and **Store Owners**.

## Tech Stack

- **Backend:** Express.js + TypeScript + Zod + JWT + bcryptjs
- **Database:** MySQL 8.0 (`mysql2/promise`)
- **Frontend:** React 19 + TypeScript + Vite + React Router

## Features & Roles

### Single Authentication System
- Single `/login` page for all user roles, routing users automatically to their role workspace.
- Public `/signup` registration page for Normal Users.
- Authenticated password update (`PATCH /api/auth/password`) and logout.

### System Administrator (`/admin`)
- Dashboard metrics: Total Users, Total Stores, Total Submitted Ratings.
- Add Normal Users, System Administrators, and Store Owners.
- Add Stores (optionally linking an existing Store Owner or creating a new Store Owner login).
- View & filter Stores (`Name`, `Email`, `Address`) and Users (`Name`, `Email`, `Address`, `Role`).
- View detailed User modal including average Store Rating & owned stores when the user is a Store Owner.
- Ascending/descending sorting on all table columns.

### Normal User (`/stores`)
- Sign up, log in, update password, and log out.
- Search stores by **Name** and **Address**.
- View Store Name, Address, Overall Rating, and User's Submitted Rating.
- Submit a rating (1–5) or modify an existing rating.
- Ascending/descending sorting on key columns.

### Store Owner (`/owner`)
- Log in, update password, and log out.
- View overall average rating and store summary.
- View sortable list of users who submitted ratings for their store(s).

## Form Validation Rules (Frontend & Backend)

- **Name:** 20–60 characters
- **Address:** 1–400 characters
- **Password:** 8–16 characters, including at least 1 uppercase letter and 1 special character
- **Email:** Standard email validation
- **Rating:** Integer from 1 to 5

## Setup & Running Locally

### 1. Backend
```bash
cd backend
cp .env.example .env   # Configure DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET
npm install
npm run db:init        # Creates schema and seeds demo data
npm run dev            # Runs on http://localhost:5000
```

> Note: `npm run dev` / `npm start` also runs schema initialization & idempotent seeding on startup.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev            # Runs on http://localhost:5173 (proxies /api to localhost:5000)
```

## Seeded Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| System Administrator | `admin@roxiler.com` | `Admin@123` |
| Normal User | `user1@roxiler.com` | `User@1234` |
| Store Owner | `owner1@roxiler.com` | `Owner@123` |
