# 🌊 Score Ocean

**The ultimate sports management platform** — IPL-style player auctions, live scoring, and tournament management for local sports communities.

---

## 📦 Monorepo Structure

```
scoreocean/
├── apps/
│   ├── web/          → Next.js 14 frontend (port 3000)
│   └── server/       → Express + Socket.IO backend (port 4000)
└── packages/
    └── shared/       → Shared TypeScript types & constants
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8+ running locally
- npm 9+ (workspaces support)

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

```bash
# Server
cp apps/server/.env.example apps/server/.env
# → Edit apps/server/.env with your MySQL credentials and secrets

# Frontend
cp apps/web/.env.example apps/web/.env.local
```

### 3. Create the MySQL database

```sql
CREATE DATABASE scoreocean CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Run Prisma migrations

```bash
cd apps/server
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Seed demo data

```bash
npm run db:seed
```

### 6. Start development servers

Open **two terminals**:

```bash
# Terminal 1 — Backend
cd apps/server
npm run dev

# Terminal 2 — Frontend
cd apps/web
npm run dev
```

Or from the root with Turborepo:

```bash
npm run dev
```

---

## 🔑 Demo Credentials (after seed)

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@scoreocean.com | Admin@1234 |
| Auctioneer | auctioneer@scoreocean.com | Auction@1234 |

---

## 🔗 Key URLs

| URL | Description |
|---|---|
| `http://localhost:3000` | Homepage |
| `http://localhost:3000/login` | Login |
| `http://localhost:3000/dashboard` | Dashboard |
| `http://localhost:3000/live/SOPL-2026` | Public spectator view |
| `http://localhost:3000/overlay/SOPL-2026` | OBS overlay link |
| `http://localhost:4000/health` | Server health check |
| `http://localhost:4000/api/...` | REST API |

---

## 🏗️ API Endpoints

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET | `/api/auth/google` | Google OAuth |
| GET | `/api/auth/facebook` | Facebook OAuth |

### Auctions
| Method | Path | Description |
|---|---|---|
| GET | `/api/auctions` | List auctions |
| POST | `/api/auctions` | Create auction |
| GET | `/api/auctions/:id` | Get auction |
| PATCH | `/api/auctions/:id/settings` | **Live settings update** |
| PATCH | `/api/auctions/:id/mode` | Switch TRIAL/LIVE |
| PATCH | `/api/auctions/:id/status` | Start/pause/end |
| GET | `/api/auctions/:id/summary` | Analytics summary |

### Public (no auth)
| Method | Path | Description |
|---|---|---|
| GET | `/api/public/auction/:code` | Spectator data |
| GET | `/api/public/auction/:code/live` | Live state for overlay |

---

## ⚡ Socket.IO Events

| Event | Direction | Purpose |
|---|---|---|
| `auction:join` | client→server | Join auction room |
| `bid:place` | client→server | Place a bid |
| `player:next` | client→server | Nominate next player (auctioneer) |
| `player:confirm_sold` | client→server | Confirm sold (auctioneer) |
| `bid:update` | server→all | New highest bid |
| `player:nominated` | server→all | New player on auction |
| `player:sold` | server→all | Player sold |
| `timer:tick` | server→all | Countdown tick |
| `settings:updated` | server→all | Settings changed live |
| `state:sync` | server→client | Full state on join |

---

## 🗺️ Build Phases

| Phase | Status | Scope |
|---|---|---|
| **Phase 1** | ✅ Done | Auth, DB, Tournaments, Auctions CRUD, Players, Teams |
| **Phase 2** | 🔄 Next | Live auction engine UI polish, bid history, queue UI |
| **Phase 3** | 📋 Planned | Analytics, PDF/CSV export, email notifications |
| **Phase 4** | 📋 Planned | Live scoring (CricHeroes-style), ball-by-ball |
| **Phase 5** | 📋 Planned | Mobile app (React Native), payments, certificates |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| State | Zustand + TanStack Query |
| Real-time | Socket.IO |
| Backend | Express.js, TypeScript |
| ORM | Prisma |
| Database | MySQL 2 |
| Auth | JWT + Google OAuth + Facebook OAuth |
| Validation | Zod |
