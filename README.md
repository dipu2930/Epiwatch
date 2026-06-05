# 🏥 EpiWatch — Epidemic Outbreak Prediction & Surveillance System

> AI-powered epidemic surveillance platform for Indian government health authorities.
> Monitors, predicts, and responds to disease outbreaks using NLP, ML, and real-time analytics.

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Vite + React 18 + TypeScript + Tailwind CSS + Framer Motion |
| **State/Data** | TanStack Query v5 + Zustand |
| **Charts** | Recharts |
| **Backend** | Node.js + Express + TypeScript |
| **Database** | PostgreSQL 15 |
| **Real-time** | WebSockets (ws) |
| **Auth** | JWT + bcrypt |
| **AI/NLP** | Custom keyword detection engine (11 Indian languages) |
| **ML** | Holt's exponential smoothing forecast model |
| **Jobs** | node-cron (auto predictions, NLP ingestion) |
| **Containerization** | Docker + Docker Compose |

---

## 📁 Project Structure

```
epiwatch/
├── frontend/                   # Vite + React SPA
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/          # Login page
│   │   │   ├── layout/        # Sidebar + topbar + ticker
│   │   │   ├── dashboard/     # Main dashboard
│   │   │   ├── alerts/        # Alert center
│   │   │   ├── map/           # India heatmap
│   │   │   ├── nlp/           # NLP surveillance
│   │   │   ├── predict/       # ML forecasting
│   │   │   ├── weather/       # Climate correlation
│   │   │   ├── cases/         # Patient case management
│   │   │   ├── reports/       # Reports & CSV export
│   │   │   └── ui/            # Reusable components
│   │   ├── hooks/
│   │   │   └── useWebSocket.ts # Real-time WS hook
│   │   ├── services/
│   │   │   └── api.ts          # Axios API layer
│   │   └── store/
│   │       └── authStore.ts    # Zustand auth store
│   ├── Dockerfile
│   └── nginx.conf
│
├── backend/                    # Express + TypeScript API
│   ├── src/
│   │   ├── routes/             # REST API routes
│   │   │   ├── auth.ts
│   │   │   ├── dashboard.ts
│   │   │   ├── alerts.ts
│   │   │   ├── outbreaks.ts
│   │   │   ├── cases.ts
│   │   │   ├── nlp.ts
│   │   │   ├── predictions.ts
│   │   │   ├── weather.ts
│   │   │   ├── states.ts
│   │   │   └── reports.ts
│   │   ├── nlp/
│   │   │   └── nlpService.ts   # Multi-language NLP engine
│   │   ├── ml/
│   │   │   └── mlService.ts    # Holt's forecasting model
│   │   ├── services/
│   │   │   └── realtimeService.ts # WS broadcaster + cron jobs
│   │   ├── middleware/
│   │   │   ├── auth.ts         # JWT middleware + RBAC
│   │   │   └── errorHandler.ts
│   │   ├── config/
│   │   │   └── database.ts     # PostgreSQL pool
│   │   ├── utils/
│   │   │   └── logger.ts
│   │   └── index.ts            # Express + WS server entry
│   └── Dockerfile
│
├── database/
│   ├── schema.sql              # Full PostgreSQL schema + views + triggers
│   └── seed.sql                # Realistic seed data (states, districts, outbreaks)
│
└── docker-compose.yml
```

---

## ⚡ Quick Start — Local Development

### Prerequisites
- Node.js 20+
- PostgreSQL 15+ (or use Docker)
- npm 9+

### Option A: Docker (Recommended)

```bash
# Clone and start everything
git clone <repo-url>
cd epiwatch

docker-compose up -d

# App runs at:
# Frontend: http://localhost:5173
# Backend API: http://localhost:3001
# Database: localhost:5432
```

### Option B: Manual Setup

#### 1. Setup PostgreSQL

```bash
psql -U postgres

CREATE DATABASE epiwatch_db;
CREATE USER epiwatch_user WITH PASSWORD 'epiwatch_pass';
GRANT ALL PRIVILEGES ON DATABASE epiwatch_db TO epiwatch_user;
\q

# Run schema and seed
psql -U epiwatch_user -d epiwatch_db -f database/schema.sql
psql -U epiwatch_user -d epiwatch_db -f database/seed.sql
```

#### 2. Backend

```bash
cd backend

# Copy env
cp .env.example .env
# Edit .env with your DB credentials and JWT secret

npm install
npm run dev
# API starts at http://localhost:3001
```

#### 3. Frontend

```bash
cd frontend

cp .env.example .env

npm install
npm run dev
# App starts at http://localhost:5173
```

---

## 🔐 Authentication

| Role | Email | Password | Access |
|------|-------|----------|--------|
| Admin | admin@epiwatch.gov.in | Admin@123 | Full control |
| Analyst | analyst@epiwatch.gov.in | Admin@123 | Data insights |
| Viewer | viewer@epiwatch.gov.in | Admin@123 | Read-only |

---

## 📡 API Endpoints

### Auth
```
POST   /api/auth/login              Login → JWT token
GET    /api/auth/me                 Current user profile
POST   /api/auth/change-password    Change password
```

### Dashboard
```
GET    /api/dashboard/metrics           Live KPIs
GET    /api/dashboard/trend?days=30     Case trend time-series
GET    /api/dashboard/disease-distribution
GET    /api/dashboard/state-summary
GET    /api/dashboard/activity-feed
```

### Alerts
```
GET    /api/alerts?severity=critical&page=1
GET    /api/alerts/unread-count
PATCH  /api/alerts/:id/read
PATCH  /api/alerts/:id/resolve
POST   /api/alerts                  [admin/analyst]
```

### Outbreaks
```
GET    /api/outbreaks?state_id=&risk_level=&active=true
GET    /api/outbreaks/:id
POST   /api/outbreaks               [admin/analyst]
```

### Cases
```
GET    /api/cases?status=hospitalized&page=1
POST   /api/cases                   [admin/analyst]
PATCH  /api/cases/:id               [admin/analyst]
```

### NLP
```
GET    /api/nlp/signals?source=news&min_score=0.7
GET    /api/nlp/keyword-frequency?hours=24
GET    /api/nlp/language-distribution
POST   /api/nlp/analyze             Analyze raw text
GET    /api/nlp/stats
```

### Predictions
```
GET    /api/predictions?horizon=14
GET    /api/predictions/forecast-chart
POST   /api/predictions/run         Trigger ML run
```

### Weather
```
GET    /api/weather?state_id=1&days=7
GET    /api/weather/correlation
GET    /api/weather/risk-matrix
```

### States
```
GET    /api/states
GET    /api/states/:id/districts
GET    /api/states/:id/outbreaks
```

### Reports
```
GET    /api/reports/summary?from=2024-01-01&to=2024-12-31
GET    /api/reports/export/cases    → CSV download
```

---

## 🔌 WebSocket Real-Time Events

Connect to `ws://localhost:3001/ws`

**Subscribe to channels:**
```json
{ "type": "subscribe", "channels": ["dashboard", "alerts", "nlp", "predictions"] }
```

**Incoming event types:**
| Event | Channel | Frequency | Payload |
|-------|---------|-----------|---------|
| `metrics_update` | dashboard | 30s | KPI metrics |
| `new_alerts` | alerts | 2m | Alert array |
| `nlp_signals` | nlp | 5m | NLP signal array |
| `prediction_update` | predictions | 15m | ML run result |
| `outbreak_update` | outbreaks | 1h | Refresh notice |

---

## 🧠 AI/ML Architecture

### NLP Engine (`nlpService.ts`)
- **11 languages**: English, Hindi, Bengali, Tamil, Telugu, Punjabi, Marathi, Kannada, Malayalam, Gujarati, Odia
- **Disease keyword dictionaries** per language
- **Outbreak amplifier detection** (surge, epidemic, outbreak, etc.)
- **Geographic entity recognition** for Indian states/cities
- **Relevance scoring**: 0.000–1.000 using weighted keyword matching + source trust + geographic boost
- **Auto-alert triggering** when score ≥ 0.65

### ML Forecasting (`mlService.ts`)
- **Algorithm**: Holt's double exponential smoothing (level + trend)
- **Damped trend** to avoid over-forecasting
- **Weekly seasonality component** (sinusoidal)
- **95% confidence intervals** using Poisson-based uncertainty expansion
- **Horizons**: 14-day and 30-day forecasts
- **Auto-runs every 15 minutes** via cron
- **Risk classification**: critical/high/moderate/low based on predicted volume + trend %

---

## 🗄️ Database Schema

### Core Tables
- `users` — Auth + RBAC
- `states` (20 seeded), `districts` (25 seeded)
- `diseases` (9 seeded with multi-language NLP keywords)
- `outbreak_reports` — Central outbreak tracking
- `cases` — Individual patient records
- `alerts` — Generated alerts with severity
- `nlp_signals` — Processed surveillance signals
- `predictions` — ML forecast outputs
- `weather_data` — Climate correlation data
- `audit_logs` — Full audit trail

### Views
- `v_state_outbreak_summary` — Aggregated per-state stats
- `v_dashboard_metrics` — Single-row KPI view

### Triggers
- Auto `updated_at` on UPDATE
- Auto-generate `case_ref` (EW-YYNNNNN format)

---

## 🎨 Features Checklist

- [x] Real-time dashboard with live WS updates
- [x] Interactive India state map with drill-down
- [x] Alert Center with severity scoring + CRUD
- [x] NLP surveillance engine (11 languages)
- [x] ML 14/30-day outbreak forecasting with CI bands
- [x] Weather correlation heatmap
- [x] Case management with pagination + CSV export
- [x] Role-based access control (Admin/Analyst/Viewer)
- [x] JWT authentication with refresh
- [x] WebSocket real-time broadcasts
- [x] Cron jobs (NLP ingestion, ML predictions, metrics)
- [x] Framer Motion page transitions + micro-interactions
- [x] Skeleton loaders throughout
- [x] PostgreSQL with views, triggers, indexes
- [x] Docker Compose full-stack deployment
- [x] Nginx reverse proxy with WS support

---

## 🏆 Hackathon Highlights

1. **Live AI scoring** — Every NLP signal gets a 0–1 relevance score in real-time
2. **Multi-language NLP** — Processes Hindi/Bengali/Tamil/Telugu surveillance natively
3. **Statistical forecasting** — Holt's smoothing with CI bands, auto-updated every 15 min
4. **Real-time WS** — Dashboard updates every 30s without polling
5. **Full RBAC** — Three role tiers enforced at route level
6. **Production-ready** — Docker, Nginx, PostgreSQL views, proper error handling, rate limiting

---

## 📞 API Health Check

```bash
curl http://localhost:3001/health
# → { "status": "ok", "version": "1.0.0", "uptime": 123.4 }
```
