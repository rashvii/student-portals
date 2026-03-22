# Student & Faculty Portal

A full-stack web application for managing student and faculty applications. Students can submit multi-step applications, track their status, and upload documents. Faculty can submit their own applications. Admins can review, approve, reject, or request corrections on all applications through a real-time dashboard.

## Tech Stack

| Layer      | Technology                                      |
|------------|--------------------------------------------------|
| Frontend   | React 19, Vite, Tailwind CSS, React Router       |
| Backend    | Python, Django 6, Django REST Framework           |
| Database   | PostgreSQL                                        |
| Storage    | Local filesystem / PostgreSQL (binary)            |

---

## Prerequisites

Make sure the following are installed on your system before starting:

- **Node.js** (v18 or later) — [Download](https://nodejs.org/)
- **Python** (v3.10 or later) — [Download](https://www.python.org/)
- **PostgreSQL** (v14 or later) — [Download](https://www.postgresql.org/download/)

> **Note:** After installing PostgreSQL, make sure the PostgreSQL service is running. On Windows, it usually starts automatically.

---

## Setup Guide

### Step 1: Clone the Repository

```bash
git clone https://github.com/rashvii/student-portals.git
cd student-portals
```

---

### Step 2: Frontend Setup

Install the Node.js dependencies:

```bash
npm install
```

---

### Step 3: Backend Setup

#### 3.1 Install Python Dependencies

```bash
cd backend
pip install -r requirements.txt
```

#### 3.2 Configure Environment Variables

Create a `.env` file inside the `backend/` directory with your PostgreSQL credentials:

```env
DB_NAME=student_portal_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432
```

> **Important:** Replace `your_postgres_password` with the actual password you set during PostgreSQL installation.

---

### Step 4: Database Setup

#### 4.1 Create the PostgreSQL Database

Run the database creation script (from the `backend/` directory):

```bash
python create_database.py
```

This will connect to your local PostgreSQL server and create a database named `student_portal_db` if it doesn't already exist.

#### 4.2 Run Django Migrations

Apply all database migrations to create the necessary tables:

```bash
python manage.py makemigrations
python manage.py migrate
```

---

### Step 5: Create the Initial Admin User

Run the admin creation script to set up the first administrator account:

```bash
python create_admin.py
```

This creates a superuser with the following credentials:

| Field    | Value               |
|----------|---------------------|
| Username | `admin`             |
| Email    | `admin@example.com` |
| Password | `admin123`          |

---

### Step 6: Seed Sample Data (Optional)

If you want to populate the database with sample students and faculty for testing:

```bash
python seed_data.py
```

This creates:
- **5 Student accounts** with profiles and application data
- **3 Faculty accounts** with profiles

All seeded users have the password: `password123`

---

### Step 7: Run the Application

You need **two separate terminals** to run both the backend and frontend.

#### Terminal 1 — Start the Backend Server

```bash
cd backend
python manage.py runserver 0.0.0.0:8000
```

Wait until you see: `Starting development server at http://0.0.0.0:8000/`

#### Terminal 2 — Start the Frontend Server

```bash
npm run dev
```

The frontend will be available at: **http://localhost:5173**

---

## Login Credentials

### Default Admin

| Field    | Value               |
|----------|---------------------|
| Email    | `admin@example.com` |
| Password | `admin123`          |

### Default Student (after seeding)

| Field    | Value                  |
|----------|------------------------|
| Email    | `student@example.com`  |
| Password | `password123`          |

### Default Faculty (after seeding)

| Field    | Value                  |
|----------|------------------------|
| Email    | `faculty@example.com`  |
| Password | `password123`          |

---

## Features

### Student Portal
- Multi-step application form: Student Details → Admission → Education → Activities → Submit
- Track application status in real-time
- Receive correction requests from admin
- Secure file uploads stored locally or in PostgreSQL

### Faculty Portal
- Faculty application submission with academic, employment, and publication details
- Track application status and respond to correction requests
- View assigned students (mentor system)

### Admin Dashboard
- Real-time analytics with live data refresh
- View, review, approve, reject, or request corrections on applications
- Switch between Student and Faculty views
- Invite students and faculty via email
- Course breakdown and status distribution charts
- Download application reports

---

## Project Structure

```
student-portals/
├── public/                  # Static assets
├── src/                     # React frontend source
│   ├── components/
│   │   ├── admin/           # Admin dashboard & management components
│   │   ├── faculty/         # Faculty portal components
│   │   ├── Login.jsx        # Login page (Student/Faculty/Admin roles)
│   │   ├── StudentDashboard.jsx
│   │   └── ...
│   ├── context/             # React context (Auth)
│   ├── services/            # API service layer
│   └── utils/               # Utility functions
├── backend/                 # Django backend
│   ├── api/                 # Django app (models, views, serializers, urls)
│   ├── student_portal/      # Django project settings
│   ├── manage.py
│   ├── create_admin.py      # Script to create initial admin user
│   ├── create_database.py   # Script to create PostgreSQL database
│   ├── seed_data.py         # Script to populate sample data
│   └── requirements.txt     # Python dependencies
├── package.json             # Node.js dependencies
├── vite.config.js           # Vite configuration
└── README.md                # This file
```

---

## Troubleshooting

| Problem                                  | Solution                                                                                   |
|------------------------------------------|--------------------------------------------------------------------------------------------|
| `ENOENT: no such file or directory`      | Make sure you are running `npm` commands from the root project folder (where `package.json` is). |
| `OperationalError: connection refused`   | Ensure PostgreSQL is running and your `.env` credentials are correct.                      |
| `no password supplied`                   | Create the `.env` file in the `backend/` directory with your DB credentials.               |
| Port 5173 already in use                 | Another Vite instance might be running. Kill it or use a different port.                   |
| Admin login fails                        | Run `python create_admin.py` from the `backend/` directory.                                |
| Dashboard shows empty data               | Run `python seed_data.py` from the `backend/` directory to populate sample data.           |
