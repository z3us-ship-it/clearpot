# ClearPot — USSD Turnover Tax Pot & Consent Credit Record

> **Production-ready platform** for informal traders to build verifiable tax payment records and access credit through consented data sharing.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Docker & Docker Compose (for PostgreSQL/pgAdmin)
- Git

### Development (SQLite - Zero Setup)

```bash
# 1. Clone and install
git clone <repo-url> clearpot
cd clearpot
npm install

# 2. Start development server
npm start
# Server runs at http://localhost:3000
```

### Production (PostgreSQL + pgAdmin)

```bash
# 1. Copy environment template
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# 2. Start database stack
docker-compose up -d
# PostgreSQL: localhost:5432
# pgAdmin: http://localhost:5050 (admin@clearpot.local / clearpot2024)

# 3. Run migrations & seed
npm run db:migrate
npm run db:seed

# 4. Start server
npm start
```

## 📁 Project Structure

```
clearpot/
├── public/                 # Static frontend assets
│   ├── index.html          # Landing page
│   ├── phone.html          # USSD phone simulator (EN/BEM/NYA)
│   ├── lender.html         # Lender consent view + AI credit score
│   ├── zra.html            # ZRA officer dashboard + credit scores
│   ├── zamtel.html         # Zamtel Money dashboard + top savers
│   ├── layout.js           # Shared layout & navigation
│   ├── common.js           # Shared utilities
│   ├── phone.js            # USSD simulator logic
│   ├── lender.js           # Lender view logic
│   ├── zra.js              # ZRA dashboard logic
│   └── zamtel.js           # Zamtel dashboard logic
├── src/
│   └── db/
│       └── database.js     # Dual SQLite/PostgreSQL driver
├── scripts/
│   ├── migrate.js          # Database migration runner
│   └── seed.js             # Demo data seeder
├── docker-compose.yml      # PostgreSQL 16 + pgAdmin 4
├── pgadmin-servers.json    # Pre-configured pgAdmin connection
├── server.js               # Express API server
├── package.json
├── .env.example
└── clearpot.code-workspace # VS Code workspace
```

## 🌐 Frontend Views

| Route | Description |
|-------|-------------|
| `/` | Professional landing page with animated stats |
| `/phone` | USSD simulator with **English, Bemba, Nyanja** support |
| `/lender` | Lender consent verification + **AI Credit Score (300-850, Tiers A-E)** |
| `/zra` | ZRA compliance dashboard with **credit scores per taxpayer** |
| `/zamtel` | Zamtel Money ops with **top savers & monthly trends** |

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/ussd` | POST | Africa's Talking USSD callback |
| `/api/traders` | GET | List all traders |
| `/api/trader/:phone` | GET | Trader details + credit score |
| `/api/lender/verify` | POST | Verify share code + credit report |
| `/api/zra/dashboard` | GET | ZRA dashboard with analytics |
| `/api/zra/verify` | GET | Verify taxpayer by TPIN |
| `/api/zamtel/dashboard` | GET | Zamtel dashboard + top savers |
| `/api/zamtel/simulate-payment` | POST | Simulate customer payment |
| `/api/analytics/overview` | GET | Platform analytics |
| `/api/webhooks/register` | POST | Register webhook |
| `/health` | GET | Health check |
| `/api/docs` | GET | API documentation |
| `/api/events` | GET | SSE real-time updates |
| `/api/reset` | POST | Reset demo data |

## 🤖 AI Credit Scoring Algorithm

**Score Range:** 300–850  
**Risk Tiers:** A (750+) → B (700+) → C (650+) → D (600+) → E (<600)

| Factor | Weight | Description |
|--------|--------|-------------|
| Payment History | 35% | On-time ZRA payment rate |
| Consecutive Months | 20% | 3+ months on-time |
| Savings Discipline | 15% | Months with 3+ set-aside entries |
| Pot Ratio | 15% | Tax pot / total sales |
| No Early Withdrawal | 10% | Zero flagged withdrawals |
| Market Stability | 5% | Established market location |

**Visible Lender Rule:** Approve up to **K2,000** if 3+ consecutive on-time months AND no flagged withdrawal.

## 🗄️ Database Schema

- **traders** — Phone, name, TPIN, market, sector, preferred_lang
- **setasides** — Daily 5% tax savings (sales_amount, setaside_amount, date)
- **payments** — Monthly ZRA remittances (amount, zra_ref, paid_on_time)
- **withdrawals** — Early releases (amount, flagged_month)
- **share_codes** — Single-use 6-digit consent codes (24hr expiry)
- **view_log** — Audit trail of every lender view

## 🐳 Docker Services

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: clearpot
      POSTGRES_USER: clearpot
      POSTGRES_PASSWORD: clearpot2024
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]
    healthcheck: pg_isready

  pgadmin:
    image: dpage/pgadmin4:8
    environment:
      PGADMIN_DEFAULT_EMAIL: admin@clearpot.local
      PGADMIN_DEFAULT_PASSWORD: clearpot2024
    ports: ["5050:80"]
    volumes: [pgadmin-data:/var/lib/pgadmin, ./pgadmin-servers.json:/pgadmin4/servers.json]
```

## 🛠️ VS Code Setup

1. Open the workspace: `File → Open Workspace → clearpot.code-workspace`
2. Recommended extensions auto-prompt on open
3. Press `F5` to launch debugger attached to server
4. Tasks: `npm start`, `db:migrate`, `db:seed`, `db:reset` via `Terminal → Run Task`

## 📦 NPM Scripts

```json
{
  "start": "node server.js",
  "dev": "node --watch server.js",
  "db:migrate": "node scripts/migrate.js",
  "db:seed": "node scripts/seed.js",
  "db:reset": "node -e \"require('./scripts/seed.js').seedDatabase()\"",
  "pg:admin": "docker-compose up -d pgadmin",
  "pg:db": "docker-compose up -d postgres",
  "docker:up": "docker-compose up -d",
  "docker:down": "docker-compose down"
}
```

## 🔐 Security Notes

- **Demo mode:** No authentication, no rate limiting
- **Production:** Add API keys, HTTPS, rate limiting (100 req/min/IP)
- **Share codes:** Single-use, 24-hour expiry, logged to trader
- **Data:** Simulated ZRA/Zamtel — replace with real integrations

## 🌍 Multi-Language Support

| Language | Code | USSD Menu |
|----------|------|-----------|
| English | `en` | Default |
| Bemba | `bem` | `Mwabuka ku ClearPot` |
| Nyanja | `nya` | `Mwauka ku ClearPot` |

Switch via phone simulator language bar or USSD session parameter.

## 📊 Real-Time Sync

All dashboards (ZRA, Zamtel, Lender) connect via **Server-Sent Events (SSE)** at `/api/events`. Changes from USSD, lender views, or simulated payments propagate instantly across all open views.

## 📄 License

MIT — Built for hackathon → production transformation.

---

**ClearPot** — Turning daily tax discipline into credit access for Zambia's informal economy.