# 🚔 CrimeGPT

> **AI-Powered Crime Documentation & Investigation Platform**

CrimeGPT is an AI-powered web application that helps law enforcement agencies generate structured crime reports, manage cases, and reduce manual paperwork using Google Gemini AI.

## ✨ Features

### Implemented
- Secure Officer Authentication (JWT)
- AI-Powered Crime Report Generation
- Case Management Dashboard
- Incident Documentation
- FastAPI REST API
- React + Vite Frontend
- SQLite Database

### Planned
- AI Crime Classification
- BNS/IPC Section Recommendation
- Evidence Upload & Management
- Audio-to-Text Statements
- PDF Export
- Audit Logs
- Cloud Deployment

## 🛠 Technology Stack

**Frontend**
- React.js
- Vite
- Tailwind CSS
- JavaScript

**Backend**
- FastAPI
- Python
- SQLAlchemy

**Database**
- SQLite

**AI**
- Google Gemini API

## 🚀 Installation

```bash
git clone https://github.com/ayushm24922-stack/CrimeGPT.git
cd CrimeGPT
```

### Backend
```bash
cd backend
python -m venv venv
venv\\Scripts\\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Backend: http://127.0.0.1:8000

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## 👥 Team
- Ayush Chunara
- Kavyasree Bagati
- Tirth Choksi
- Mohith Neravati

## 📄 License
MIT License
