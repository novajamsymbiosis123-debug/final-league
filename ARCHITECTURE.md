# Code Combat League — Architecture & Design Document

## 🏆 System Overview

Code Combat League is a full tournament management system built on top of the existing
Code Combat 1v1 battle engine. It orchestrates a 6-level competitive coding tournament
from mass registration through a Grand Final.

---

## 📁 File Structure

```
code-combat-league/
├── LEAGUE LAYER (NEW)
│   ├── league-server.js          ← Main tournament server (PORT 4000)
│   ├── league-mcq.js             ← MCQ question bank + scoring engine
│   ├── league-admin.html         ← Admin command center
│   ├── league-lobby.html         ← Participant registration + MCQ test
│   └── league-bracket.html       ← Public live bracket visualizer
│
├── BATTLE ENGINE (ORIGINAL)
│   ├── server.js                 ← 1v1 battle server (PORT 3000)
│   ├── evaluator.js              ← Deterministic code evaluation
│   ├── coding-combat-host.html   ← Match host interface
│   ├── coding-combat-player.html ← Player 1 coding terminal
│   └── coding-combat-player2.html← Player 2 coding terminal
│
└── INFRA
    ├── package.json
    ├── Dockerfile
    └── docker-compose.yml
```

---

## 🔌 Endpoints

### REST API (league-server.js)

| Method | Path | Description |
|--------|------|-------------|
| GET | /health | Server health + tournament status |
| GET | /api/tournament | Full tournament state |
| GET | /api/leaderboard | MCQ score rankings |
| GET | /api/participants | All registered participants |
| GET | /api/challenges | Available coding challenges |

### Socket.io Events

**Admin → Server**
```
admin_start_screening  { topN, duration }
admin_end_screening    { topN }
admin_advance_level    {}
admin_reset_tournament {}
setup                  { p1Name, p2Name, challengeId, timeLimit, matchId }
start / pause / resume / reset
host_mark_solved       { player }
host_mark_out          { player }
```

**Participant → Server**
```
register               { name, email }
submit_mcq             { participantId, answers: { qid: optionIndex } }
player_connected       { slot }
code_update            { slot, code }
submit_code            { slot, code, language, isRun }
```

**Server → All Clients (broadcast)**
```
state_sync             Full state on connect
participant_joined     { id, name, total }
screening_started      { questions, totalQuestions, duration, topN }
mcq_tick               { remaining }
mcq_submission_update  { submitted, total }
screening_ended        { topN, advanced[], bracket }
level_advanced         { level, levelName, participants[], bracket }
level_complete         { level, levelName, winners[] }
match_complete         { matchId, level, winnerId, winnerName }
bracket_update         Full bracket data
champion_declared      { championId, championName, totalParticipants }
tournament_reset
timer_tick             { player, remaining, danger }
player_solved          { player, timeUsed }
player_out             { player }
winner                 { winner, p1Name, p2Name, finishTime }
```

---

## 🧩 Tournament Levels

```
LEVEL 0 — Screening (MCQ)
  ↓  All participants take a 40-question MCQ test
  ↓  Languages: C (10Q), C++ (10Q), Python (10Q), JS (10Q)
  ↓  Auto-scored. Tie-breaking: submission time
  ↓  TOP 50 (configurable) advance

LEVEL 1 — Code Combat (50 → 25)
  ↓  50 participants paired into 25 matches (1v1)
  ↓  Each pair gets a coding challenge on the battle engine
  ↓  25 winners advance

LEVEL 2 — Knockout (25 → 12 + bye)
  ↓  25 → 12 matches + 1 BYE
  ↓  Bye participant auto-advances (randomly assigned)
  ↓  13 advance (12 winners + 1 bye)

LEVEL 3 — Advanced Knockout
  ↓  13 → 6 matches + 1 BYE (or 12 if even number)
  ↓  Continue elimination

LEVEL 4 — Semi-Finals (4 → 2)
  ↓  4 participants → 2 matches
  ↓  2 winners advance

LEVEL 5 — Grand Final (2 → 1)
  ↓  2 participants in a single decisive 1v1
  ↓  Winner is declared Champion
```

---

## 🗄️ In-Memory Data Model

```javascript
DB = {
  // Participants
  participants: Map<id, {
    id: string,
    name: string,
    email: string | null,
    socketId: string,
    registeredAt: ISO8601
  }>,

  // MCQ test state
  screeningTest: {
    questions: Question[],
    startedAt: ISO8601,
    duration: number (seconds)
  },

  // MCQ results
  submissions: Map<participantId, {
    score: number,
    total: number,
    percentage: number,
    completedAt: ISO8601,
    byLang: { C, C++, Python, JavaScript }
  }>,

  // Tournament state machine
  tournament: {
    status: 'registration' | 'screening' | 'bracket' | 'complete',
    currentLevel: 0-5,
    topN: number,
    advancedParticipants: string[],
    brackets: {
      [level]: Match[]
    },
    champion: participantId | null
  },

  // Active battle state (mirrors original server.js)
  battle: {
    p1Name, p2Name, challengeId,
    timers, status, finishTime,
    running, paused,
    currentMatchId
  }
}

Match = {
  matchId: string,
  level: number,
  p1Id, p2Id: participantId,
  winnerId: participantId | null,
  status: 'pending' | 'active' | 'complete' | 'bye',
  startedAt, completedAt: ISO8601 | null
}
```

---

## 🧮 MCQ Question Bank

**60 questions total** (15 per language):

| Language | Easy | Medium | Hard |
|----------|------|--------|------|
| C | 5 | 6 | 4 |
| C++ | 5 | 6 | 4 |
| Python | 5 | 6 | 4 |
| JavaScript | 5 | 6 | 4 |

**Test Generation**: `generateTest(40)` selects 10 random questions per language,
shuffled for fair distribution. Answer key never sent to client.

**Scoring**: Each correct answer = 1 point. Tie-breaking by submission time.

---

## 🤝 Matchmaking Algorithm

```javascript
function generateBracket(participantIds, level) {
  // 1. Shuffle all IDs (Fisher-Yates)
  shuffle(participantIds);

  // 2. Handle odd numbers — last person gets a BYE
  if (ids.length % 2 !== 0) {
    byeParticipantId = ids.pop();
  }

  // 3. Pair consecutive IDs
  for (let i = 0; i < ids.length; i += 2) {
    matches.push({ p1: ids[i], p2: ids[i+1] });
  }

  // 4. Add BYE match (auto-win)
  if (byeParticipantId) {
    matches.push({ p1: byeParticipantId, p2: null, winner: byeParticipantId, status: 'bye' });
  }

  return matches;
}
```

---

## 🔒 Security & Safety

The existing `evaluator.js` provides:
- **VM Sandbox**: `vm.createContext()` per test case — no shared state
- **Input Deep Clone**: `structuredClone()` prevents mutation between tests
- **Hard Timeout**: `vm.runInContext({ timeout: 3000ms })` blocks infinite loops
- **Dangerous Globals Blocked**: `process`, `require`, `fetch` excluded from sandbox
- **Prototype Pollution Detection**: snapshot before/after execution
- **Rate Limiting**: 5 submissions / 10s per socket

League additions:
- **Answer Key Server-Side Only**: MCQ expected answers never sent to client
- **Duplicate Prevention**: Name/email uniqueness enforced on registration
- **Admin Event Isolation**: Tournament control events don't require authentication
  (add middleware for production)

---

## 🚀 Running the League

### Quick Start (League Server)
```bash
npm install
node league-server.js   # PORT 4000
```

**URLs:**
```
Admin Dashboard  →  http://localhost:4000/league-admin.html
Player Lobby     →  http://localhost:4000/league-lobby.html
Bracket View     →  http://localhost:4000/league-bracket.html
Battle Host      →  http://localhost:4000/coding-combat-host.html
Player 1         →  http://localhost:4000/coding-combat-player.html?slot=1
Player 2         →  http://localhost:4000/coding-combat-player2.html
Health           →  http://localhost:4000/health
```

### Environment Variables
```env
PORT=4000
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
TOP_N=50               # Participants advancing from screening
MCQ_QUESTIONS=40       # Number of MCQ questions per test
MCQ_DURATION=3600      # Screening duration in seconds
```

---

## 📋 Tournament Flow (Step-by-Step)

```
ADMIN                              PARTICIPANTS

1. Open league-admin.html
2. Set TOP_N (default 50)
3. [Start Screening]  ──────────→  Redirect players to league-lobby.html
                                   Players register (name, email)
                                   MCQ test appears automatically
                                   Players answer 40 questions
                                   Players submit before timer ends

4. [End Screening]    ──────────→  Results shown to each player
   ↓                               Advanced: shown "You Advanced!"
   Top-N ranked by score           Eliminated: shown "Eliminated"
   Level 1 bracket generated

5. Open league-bracket.html        Open league-bracket.html (spectators)
   Review bracket

6. For each pending match:
   a. Click match → "Load Match"
   b. Switch to "Match Control" tab
   c. Select challenge, click "Setup Battle"
   d. Open coding-combat-host.html in another tab
   e. Click "Start Battle"
   f. Players go to their player URLs
   g. Battle proceeds — winner auto-detected
   h. Return to admin, repeat for next match

7. [Advance Level]    ──────────→  New bracket generated for winners
   ↓
   Repeat steps 6-7 for Levels 2-5

8. Grand Final (Level 5)
   Last 2 players compete
   Champion declared automatically
```

---

## 🎯 Adding Production Features

### 1. Persistent Storage (replace in-memory DB)
```javascript
// Replace DB.participants Map with SQLite/PostgreSQL
const db = new Database('league.db');
db.run('CREATE TABLE IF NOT EXISTS participants (id, name, email, ...)');
```

### 2. Admin Authentication
```javascript
// Add before admin socket events
socket.on('admin_start_screening', async (data) => {
  if (!await verifyAdminToken(socket.handshake.auth.token)) {
    socket.emit('error_event', { message: 'Unauthorized' });
    return;
  }
  // ... rest of handler
});
```

### 3. Python Code Execution
```javascript
// Replace runPython() stub with Docker subprocess
const { exec } = require('child_process');
async function runPython(code, testCases) {
  // Write code to temp file
  // Run: docker run --rm --memory=64m --cpus=0.5 python:3.11-slim python /tmp/solution.py
  // Parse stdout
}
```

### 4. Real-Time Bracket on Large Screen
Point a TV/projector at `/league-bracket.html` — it auto-updates via Socket.io.

---

## 📊 Scalability Notes

| Component | Current | Production Path |
|-----------|---------|-----------------|
| Participants | In-memory Map | PostgreSQL/SQLite |
| Socket state | Single process | Redis pub/sub + Socket.io cluster |
| Code eval | Node.js VM | Docker per-submission isolation |
| MCQ questions | 60 in code | DB-backed question editor |
| Match history | In-memory | Persisted to DB |

For up to ~200 participants in a local/LAN setting, the in-memory approach
works perfectly with the current architecture.
