# SynapseSupply

AI-powered supply chain management platform built entirely on free-tier services. Demonstrates CrewAI multi-agent workflows, demand forecasting, supplier risk analysis, and autonomous procurement recommendations.

![Tech Stack](https://img.shields.io/badge/React-TypeScript-61DAFB?style=flat-square)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?style=flat-square)
![CrewAI](https://img.shields.io/badge/CrewAI-Agents-6366F1?style=flat-square)

## Features

- **Authentication** — Supabase Auth with sign up, login, logout, protected routes
- **Dashboard** — Real-time KPIs, inventory trends, supplier performance charts
- **Inventory Management** — CRUD, search, filter, CSV upload
- **Supplier Management** — CRUD, analytics, risk scoring
- **AI Agent Pipeline** — CrewAI workflow: Demand Forecast → Supplier Risk → Procurement
- **Demand Forecasting** — Prophet + scikit-learn with confidence scores
- **AI Chat Assistant** — LangChain + Groq + ChromaDB RAG
- **Reports** — Inventory, supplier, and forecast reports (JSON, CSV, PDF)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Vite, TailwindCSS, Shadcn UI, React Query, Recharts |
| Backend | FastAPI, SQLAlchemy, Alembic, PostgreSQL |
| AI | CrewAI, LangChain, Groq API, ChromaDB, Prophet, scikit-learn |
| Auth | Supabase Auth |
| Deployment | Vercel (frontend), Render (backend), Supabase (database) |

## Project Structure

```
synapse-supply/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI route handlers
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Business logic
│   │   └── auth.py       # JWT validation
│   ├── alembic/          # Database migrations
│   ├── tests/            # Unit tests
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── pages/        # Route pages
│   │   ├── contexts/     # Auth context
│   │   └── lib/          # API client, utils
│   └── vercel.json
├── sample-data/          # Sample CSV for import
├── docker-compose.yml
└── render.yaml
```

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.11+
- PostgreSQL (or use Docker)
- [Supabase](https://supabase.com) account (free)
- [Groq](https://console.groq.com) API key (free)

### 1. Clone and Configure

```bash
git clone <repo-url>
cd synapse-supply
```

### 2. Supabase Setup

1. Create a new Supabase project
2. Go to **Settings → API** and copy:
   - Project URL
   - Anon public key
   - JWT Secret (under JWT Settings)
3. Go to **Settings → Database** and copy the connection string

### 3. Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your credentials
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### 4. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with Supabase URL and anon key
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### 5. Seed Sample Data (Optional)

After signing up, seed demo inventory and suppliers:

```bash
cd backend
python scripts/seed_data.py
```

## Docker

Run the full stack with Docker Compose:

```bash
# Set environment variables in .env at project root
docker-compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## API Documentation

Once the backend is running, visit:

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## AI Agent Pipeline

The multi-agent workflow runs sequentially:

```
Demand Forecast Agent
        ↓
Supplier Risk Agent
        ↓
Procurement Agent
        ↓
CrewAI Final Synthesis
```

Each agent produces structured output stored in the database. The UI displays real-time execution logs and results.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_JWT_SECRET` | JWT secret for token validation |
| `GROQ_API_KEY` | Groq API key for LLM |
| `CORS_ORIGINS` | Allowed frontend origins |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key |
| `VITE_API_URL` | Backend API URL |

## Testing

```bash
# Backend tests
cd backend
pytest

# Frontend build
cd frontend
npm run build
```

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions to Vercel, Render, and Supabase free tiers.

## License

MIT — Portfolio project for demonstration purposes.
