# MedCube — Quick Start Guide

## Prerequisites
- MySQL 8.x running on localhost:3306
- Python 3.11+
- Node.js 18+

---

## 1. Create MySQL Database
```sql
-- In MySQL CLI or Workbench:
CREATE DATABASE medcube_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
Or run: `mysql -u root -p < create_db.sql`

## 2. Configure Database Password
Edit `backend/.env` and update:
```
DATABASE_URL=mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/medcube_db
```

## 3. Start the Backend
```powershell
cd "d:\Self Project\medcube\backend"
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

## 4. Seed the Database (first time only)
```powershell
# In the backend directory with venv activated:
python seed_data.py
```
Demo accounts:
- `demo@medcube.com` / `demo123`
- `jane@example.com` / `password123`

## 5. Start the Frontend
```powershell
cd "d:\Self Project\medcube\frontend"
npm run dev
```

## 6. Open the App
- **Frontend**: http://localhost:5173
- **API Docs**: http://localhost:8000/docs

---

## Project Structure
```
medcube/
├── backend/          # FastAPI Python API
│   ├── app/
│   │   ├── main.py      ← Entry point
│   │   ├── models/      ← SQLAlchemy ORM models
│   │   ├── routers/     ← API endpoints
│   │   ├── schemas/     ← Pydantic validation
│   │   ├── auth/        ← JWT auth
│   │   └── database.py  ← DB connection
│   ├── seed_data.py     ← Sample data seeder
│   ├── create_db.sql    ← MySQL init
│   └── .env             ← Environment config
│
└── frontend/         # React + Vite app
    ├── src/
    │   ├── pages/       ← 10 page components
    │   ├── components/  ← Navbar, Footer
    │   ├── store/       ← Zustand state
    │   └── api/         ← Axios client
    └── tailwind.config.js
```
