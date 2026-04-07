# ⚔ Code Combat League

> A full competitive coding tournament — MCQ screening → 6-level knockout brackets → Grand Final Champion.

Built on top of **Code Combat v2** (real-time 1v1 battle engine). The league layer adds participant registration, auto-scored MCQ screening, bracket generation with bye handling, and a live public bracket visualizer — all connected via Socket.io.

---

## 🚀 Quick Start (Local)

```bash
# 1. Install dependencies
npm install

# 2. Copy environment config
cp .env.example .env

# 3. Start the league server
npm start
# or for auto-reload during dev:
npm run dev
```

Then open these URLs in different browser tabs/windows:

| Role | URL |
|------|-----|
| 🖥 Admin Dashboard | http://localhost:4000/league-admin.html |
| 🙋 Player Registration & MCQ | http://localhost:4000/league-lobby.html |
| 📊 Live Bracket (public) | http://localhost:4000/league-bracket.html |
| 🎮 Battle Host | http://localhost:4000/coding-combat-host.html |
| ⚡ Player 1 Terminal | http://localhost:4000/coding-combat-player.html?slot=1 |
| ⚡ Player 2 Terminal | http://localhost:4000/coding-combat-player2.html |
| 💚 Health Check | http://localhost:4000/health |

---

## 🐳 Docker

```bash
cp .env.example .env
docker compose up -d
docker compose logs -f
```

Or use the one-click VPS deploy script:
```bash
chmod +x deploy.sh && ./deploy.sh
```

---

## 🗂 Project Structure

```
code-combat-league/
│
├── LEAGUE LAYER
│   ├── league-server.js       ← Main server (PORT 4000) — tournament state machine
│   ├── league-mcq.js          ← 60-question MCQ bank + scoring engine
│   ├── league-admin.html      ← Admin command center (5 tabs)
│   ├── league-lobby.html      ← Player registration + MCQ test UI
│   └── league-bracket.html    ← Live public bracket visualizer
│
├── BATTLE ENGINE (original Code Combat v2)
│   ├── server.js              ← Original 1v1 server (also imported by league-server.js)
│   ├── evaluator.js           ← Sandboxed VM code evaluation engine
│   ├── coding-combat-host.html    ← Battle host dashboard
│   ├── coding-combat-player.html  ← Player 1 coding terminal
│   └── coding-combat-player2.html ← Player 2 coding terminal
│
├── CONFIG
│   ├── package.json
│   ├── .env.example
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── nginx.conf             ← Nginx reverse proxy with WebSocket support
│   ├── ecosystem.config.js    ← PM2 config (no-Docker VPS)
│   └── deploy.sh              ← One-click VPS deploy
```

---

## 🧩 Tournament Structure

```
Level 0  ─  SCREENING (MCQ)
            40 questions (C, C++, Python, JavaScript)
            Auto-scored. Top 50 advance.
                │
Level 1  ─  CODE COMBAT  (50 → 25)
            50 players, 25 matches (1v1)
                │
Level 2  ─  KNOCKOUT  (25 → 13)
            25 players → 12 matches + 1 BYE
                │
Level 3  ─  ADVANCED KNOCKOUT  (13 → 7)
            Continues elimination
                │
Level 4  ─  SEMI-FINALS  (→ 2)
            Continue until 2 remain
                │
Level 5  ─  GRAND FINAL  (2 → 1)
            1v1 deciding match
            Winner = Champion 🏆
```

---

## 🎮 Running a Tournament — Step by Step

### Phase 0: Setup
1. Start the server: `npm start`
2. Open **Admin Dashboard**: `http://localhost:4000/league-admin.html`
3. Open **Bracket View** on a projector/screen: `http://localhost:4000/league-bracket.html`

### Phase 1: Registration
1. Share the **Player Lobby** URL with all participants
2. Each player registers with their name (and optional email)
3. Watch the participant count grow in the admin dashboard
4. Set **Top N** (default 50) in the admin Overview tab

### Phase 2: MCQ Screening
1. In Admin → **Overview** tab, click **▶ Start Screening**
2. The MCQ test automatically appears in all player lobby windows
3. Players have 60 minutes (configurable) to answer 40 questions
4. Watch submissions come in via the **Screening** tab
5. When ready (or timer ends), click **⏹ End Screening**
6. Top-N players are automatically selected and Level 1 bracket is generated

### Phase 3: Bracket Rounds (Levels 1–5)
For each level:

1. Go to Admin → **Bracket** tab to see pending matches
2. For each match:
   - Click **⚙ Setup** on a match card → fills Match Control tab
   - Switch to **Match Control** tab
   - Select a coding challenge, click **⚙ Setup Battle**
   - Open `coding-combat-host.html` in a new tab
   - Tell Player 1 to open `coding-combat-player.html?slot=1`
   - Tell Player 2 to open `coding-combat-player2.html`
   - In the admin or host tab, click **▶ Start Battle**
   - Winner is auto-detected when code passes all tests
3. After all matches in a level finish, click **⏩ Advance Level**
4. Repeat until only 1 player remains

### Phase 4: Champion 🏆
- After the Grand Final, champion is auto-declared
- Champion banner appears on admin, bracket, and all connected screens

---

## ⚙️ Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `4000` | Server port |
| `NODE_ENV` | `development` | Environment |
| `CORS_ORIGIN` | `*` | Allowed CORS origin (restrict in production) |
| `TOP_N` | `50` | Participants advancing from MCQ screening |
| `MCQ_QUESTIONS` | `40` | Questions per MCQ test (max 60, divisible by 4) |
| `MCQ_DURATION` | `3600` | MCQ time limit in seconds |

---

## 📡 API Reference

```
GET  /health                  Server status + tournament state
GET  /api/tournament          Full tournament state + bracket
GET  /api/leaderboard         MCQ score rankings
GET  /api/participants        All registered participants
GET  /api/challenges          Available coding challenges
```

---

## 🔒 Security Notes

The evaluation engine (`evaluator.js`) provides:
- **Sandboxed VM** per test case — no shared state between tests
- **Hard 3s timeout** — infinite loops cannot block the server
- **Blocked globals** — `process`, `require`, `fetch` unavailable in user code
- **Prototype pollution detection** — snapshot before/after each run
- **Answer keys server-side only** — MCQ answers never sent to client
- **Rate limiting** — 5 code submissions / 10s per socket

---

## 🛠 Tech Stack

- **Node.js 20** + **Express** + **Socket.io 4**
- Zero external database dependencies (in-memory state)
- Vanilla HTML/CSS/JS frontends (no build step required)
- Docker + Docker Compose for containerized deployment
