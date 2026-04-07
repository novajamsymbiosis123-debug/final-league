/**
 * server.js — CODE COMBAT  v2.0
 * ─────────────────────────────────────────────────────────────
 * Changes from v1:
 *  • All code evaluation moved server-side via evaluator.js
 *  • EvaluationQueue prevents concurrent submissions per socket
 *  • RateLimiter caps 5 submissions / 10 s per socket
 *  • Challenge expected values never sent to client
 *  • Structured JSON logging with submitId correlation
 *  • /health and /api/challenges REST endpoints
 *  • CORS_ORIGIN env var — restrict in production
 */

'use strict';

const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const path       = require('path');
const crypto     = require('crypto');

const { runAllTestCases, runPython } = require('./evaluator');

// ─── Config ──────────────────────────────────────────────────
const PORT        = parseInt(process.env.PORT, 10) || 3000;
const NODE_ENV    = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

// ─── Structured Logger ───────────────────────────────────────
function log(level, event, data = {}) {
  console[level === 'error' ? 'error' : 'log'](
    JSON.stringify({ ts: new Date().toISOString(), level, event, ...data })
  );
}

// ─── Challenge Database ──────────────────────────────────────
// Expected values live on the server only — never sent to clients
const CHALLENGES = [
  {
    id: 1, title: 'Array Sum', difficulty: 'easy', timeLimit: 300,
    desc: 'Write a function that returns the sum of all numbers in an array.',
    template: {
      javascript: 'function solution(arr) {\n    // Your code here\n    \n}',
      python    : 'def solution(arr):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: [1, 2, 3, 4, 5], expected: 15 },
      { input: [10, 20, 30],    expected: 60 },
      { input: [-1, -2, -3],   expected: -6 },
      { input: [0],             expected: 0  },
      { input: [],              expected: 0  },
    ],
  },
  {
    id: 2, title: 'Reverse String', difficulty: 'easy', timeLimit: 300,
    desc: 'Reverse a string without using built-in reverse methods.',
    template: {
      javascript: 'function solution(str) {\n    // Your code here\n    \n}',
      python    : 'def solution(s):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: 'hello',      expected: 'olleh'      },
      { input: 'world',      expected: 'dlrow'      },
      { input: 'a',          expected: 'a'          },
      { input: 'CodeCombat', expected: 'tabmoCedoC' },
      { input: '',           expected: ''           },
    ],
  },
  {
    id: 3, title: 'Find Maximum', difficulty: 'easy', timeLimit: 300,
    desc: 'Find the maximum number in an array.',
    template: {
      javascript: 'function solution(arr) {\n    // Your code here\n    \n}',
      python    : 'def solution(arr):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: [1, 5, 3, 9, 2], expected: 9   },
      { input: [-10, -5, -20],  expected: -5  },
      { input: [100],           expected: 100 },
      { input: [7, 7, 7, 7],   expected: 7   },
    ],
  },
  {
    id: 4, title: 'Palindrome Check', difficulty: 'medium', timeLimit: 420,
    desc: 'Check if a string reads the same forwards and backwards.',
    template: {
      javascript: 'function solution(str) {\n    // Your code here\n    \n}',
      python    : 'def solution(s):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: 'racecar', expected: true  },
      { input: 'hello',   expected: false },
      { input: 'a',       expected: true  },
      { input: 'noon',    expected: true  },
      { input: '',        expected: true  },
    ],
  },
  {
    id: 5, title: 'FizzBuzz', difficulty: 'medium', timeLimit: 420,
    desc: "Return array 1→n: multiples of 3→'Fizz', 5→'Buzz', both→'FizzBuzz'.",
    template: {
      javascript: 'function solution(n) {\n    // Your code here\n    \n}',
      python    : 'def solution(n):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: 5,  expected: ['1','2','Fizz','4','Buzz'] },
      { input: 15, expected: ['1','2','Fizz','4','Buzz','Fizz','7','8','Fizz','Buzz','11','Fizz','13','14','FizzBuzz'] },
      { input: 1,  expected: ['1'] },
    ],
  },
  {
    id: 6, title: 'Binary Search', difficulty: 'hard', timeLimit: 600,
    desc: 'Implement binary search on a sorted array. Return -1 if not found.',
    template: {
      javascript: 'function solution(arr, target) {\n    // Your code here\n    \n}',
      python    : 'def solution(arr, target):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: { arr: [1,3,5,7,9,11], target: 7  }, expected: 3  },
      { input: { arr: [1,3,5,7,9,11], target: 2  }, expected: -1 },
      { input: { arr: [10,20,30,40,50], target: 50 }, expected: 4 },
      { input: { arr: [], target: 1 },               expected: -1 },
    ],
  },
];

const CHALLENGE_MAP = new Map(CHALLENGES.map(c => [c.id, c]));

// Safe challenge data for clients — no expected values
function safeChallenge(c) {
  return {
    id        : c.id,
    title     : c.title,
    desc      : c.desc,
    difficulty: c.difficulty,
    timeLimit : c.timeLimit,
    template  : c.template,
    testInputs: c.testCases.map(tc => tc.input), // inputs visible, expected hidden
  };
}

// ─── Rate Limiter ────────────────────────────────────────────
const RATE_WINDOW  = 10_000;
const RATE_MAX     = 5;

class RateLimiter {
  constructor() { this._m = new Map(); }
  allow(id) {
    const now = Date.now();
    const r   = this._m.get(id) || { n: 0, start: now };
    if (now - r.start > RATE_WINDOW) { r.n = 0; r.start = now; }
    r.n++;
    this._m.set(id, r);
    return r.n <= RATE_MAX;
  }
  del(id) { this._m.delete(id); }
}

// ─── Evaluation Queue ────────────────────────────────────────
// Chains promises per socket — second Submit waits for first to finish
class EvalQueue {
  constructor() { this._m = new Map(); }
  enqueue(id, fn) {
    const prev = this._m.get(id) || Promise.resolve();
    const next = prev.then(() => fn()).catch(() => {});
    this._m.set(id, next);
    return next;
  }
  del(id) { this._m.delete(id); }
}

// ─── Battle State ─────────────────────────────────────────────
let state = {
  p1Name: 'PLAYER 1', p2Name: 'PLAYER 2',
  challengeId: null, timeLimit: 0,
  timers    : { p1: 0, p2: 0 },
  status    : { p1: 'idle', p2: 'idle' },
  finishTime: { p1: null, p2: null },
  running: false, paused: false,
};
let timerIntervals = { p1: null, p2: null };

// ─── Timer helpers ────────────────────────────────────────────
function tickTimer(player) {
  clearInterval(timerIntervals[player]);
  timerIntervals[player] = setInterval(() => {
    if (state.timers[player] <= 0) {
      clearInterval(timerIntervals[player]);
      markOut(player);
      return;
    }
    state.timers[player]--;
    io.emit('timer_tick', { player, remaining: state.timers[player], danger: state.timers[player] <= 30 });
  }, 1000);
}

function markOut(player) {
  if (state.status[player] === 'solved' || state.status[player] === 'out') return;
  clearInterval(timerIntervals[player]);
  state.timers[player] = 0;
  state.status[player] = 'out';
  log('info', 'player_out', { player });
  io.emit('player_out', { player });
  checkBothDone(player);
}

function checkBothDone(changed) {
  const other = changed === 'p1' ? 'p2' : 'p1';
  if (state.status[other] === 'solved' || state.status[other] === 'out') declareWinner();
}

function declareWinner() {
  clearInterval(timerIntervals.p1);
  clearInterval(timerIntervals.p2);
  state.running = false;
  const p1s = state.status.p1 === 'solved', p2s = state.status.p2 === 'solved';
  let winner = null;
  if (p1s && !p2s) winner = 'p1';
  else if (p2s && !p1s) winner = 'p2';
  else if (p1s && p2s) winner = state.finishTime.p1 <= state.finishTime.p2 ? 'p1' : 'p2';
  log('info', 'winner_declared', { winner });
  io.emit('winner', { winner, p1Name: state.p1Name, p2Name: state.p2Name, finishTime: state.finishTime });
}

// ─── Express + Socket.io ─────────────────────────────────────
const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors        : { origin: CORS_ORIGIN, methods: ['GET', 'POST'] },
  pingTimeout : 60_000,
  pingInterval: 25_000,
});

app.use(express.static(path.join(__dirname)));

app.get('/health', (_, res) => res.json({
  status: 'ok', uptime: process.uptime(),
  memory: process.memoryUsage(), ts: new Date().toISOString(),
}));

app.get('/api/challenges', (_, res) =>
  res.json(CHALLENGES.map(safeChallenge))
);

// ─── Rate limiter + eval queue ───────────────────────────────
const rateLimiter = new RateLimiter();
const evalQueue   = new EvalQueue();

// ─── Socket.io ───────────────────────────────────────────────
io.on('connection', (socket) => {
  const role = socket.handshake.query.role || 'unknown';
  log('info', 'connect', { socketId: socket.id, role });

  // Send current state to newly connected client (no expected values)
  const ch = state.challengeId ? CHALLENGE_MAP.get(state.challengeId) : null;
  socket.emit('state_sync', { ...state, challengeData: ch ? safeChallenge(ch) : null });

  // ── HOST ─────────────────────────────────────────────────
  socket.on('setup', (data) => {
    const ch = CHALLENGE_MAP.get(Number(data.challengeId));
    if (!ch) { socket.emit('error_event', { message: `Unknown challenge id: ${data.challengeId}` }); return; }
    const tl = (data.timeLimit > 0 && data.timeLimit <= 7200) ? data.timeLimit : ch.timeLimit;

    state = {
      p1Name     : String(data.p1Name || 'PLAYER 1').slice(0, 30),
      p2Name     : String(data.p2Name || 'PLAYER 2').slice(0, 30),
      challengeId: ch.id, timeLimit: tl,
      timers     : { p1: tl, p2: tl },
      status     : { p1: 'idle', p2: 'idle' },
      finishTime : { p1: null, p2: null },
      running: false, paused: false,
    };

    log('info', 'battle_setup', { challengeId: ch.id, title: ch.title, tl, p1: state.p1Name, p2: state.p2Name });
    io.emit('setup', { p1Name: state.p1Name, p2Name: state.p2Name, challengeData: safeChallenge(ch), timeLimit: tl });
  });

  socket.on('start', () => {
    if (state.running) return;
    state.running = true; state.paused = false;
    state.status  = { p1: 'coding', p2: 'coding' };
    log('info', 'battle_start', { challengeId: state.challengeId });
    io.emit('battle_start', { timeLimit: state.timeLimit });
    tickTimer('p1'); tickTimer('p2');
  });

  socket.on('pause', () => {
    if (!state.running || state.paused) return;
    state.paused = true;
    clearInterval(timerIntervals.p1); clearInterval(timerIntervals.p2);
    log('info', 'battle_pause');
    io.emit('battle_pause');
  });

  socket.on('resume', () => {
    if (!state.running || !state.paused) return;
    state.paused = false;
    if (state.status.p1 === 'coding') tickTimer('p1');
    if (state.status.p2 === 'coding') tickTimer('p2');
    log('info', 'battle_resume');
    io.emit('battle_resume');
  });

  socket.on('reset', () => {
    clearInterval(timerIntervals.p1); clearInterval(timerIntervals.p2);
    state.timers = { p1: state.timeLimit, p2: state.timeLimit };
    state.status = { p1: 'idle', p2: 'idle' };
    state.finishTime = { p1: null, p2: null };
    state.running = false; state.paused = false;
    log('info', 'battle_reset');
    io.emit('battle_reset', { timeLimit: state.timeLimit });
  });

  socket.on('host_mark_solved', ({ player }) => {
    if (state.status[player] === 'solved' || state.status[player] === 'out') return;
    clearInterval(timerIntervals[player]);
    const used = state.timeLimit - state.timers[player];
    state.status[player] = 'solved'; state.finishTime[player] = used;
    log('info', 'host_mark_solved', { player, used });
    io.emit('player_solved', { player, timeUsed: used });
    checkBothDone(player);
  });

  socket.on('host_mark_out', ({ player }) => markOut(player));

  // ── PLAYER ───────────────────────────────────────────────
  socket.on('player_connected', ({ slot }) => {
    log('info', 'player_connected', { slot, socketId: socket.id });
    io.emit('player_connected', { slot });
    const ch = state.challengeId ? CHALLENGE_MAP.get(state.challengeId) : null;
    socket.emit('state_sync', { ...state, challengeData: ch ? safeChallenge(ch) : null });
  });

  // Live code relay to host (no evaluation here)
  socket.on('code_update', ({ slot, code }) => {
    io.emit('code_update', { slot, code });
  });

  // ── SERVER-SIDE EVALUATION ───────────────────────────────
  socket.on('submit_code', (data) => {
    const { slot, code, language = 'javascript', isRun = false } = data;
    const player   = slot === '1' ? 'p1' : 'p2';
    const submitId = crypto.randomBytes(6).toString('hex');

    // Rate limit
    if (!rateLimiter.allow(socket.id)) {
      log('warn', 'rate_limited', { socketId: socket.id, slot });
      socket.emit('eval_result', {
        submitId, slot, isRun,
        error: 'Too many submissions. Wait a few seconds.',
        allPassed: false, results: [],
      });
      return;
    }

    // Must have active challenge
    const ch = CHALLENGE_MAP.get(state.challengeId);
    if (!ch) {
      socket.emit('eval_result', { submitId, slot, isRun, error: 'No active challenge.', allPassed: false, results: [] });
      return;
    }

    // Coding status check (only for submit, not run)
    if (!isRun && state.status[player] !== 'coding') {
      socket.emit('eval_result', {
        submitId, slot, isRun,
        error: `Cannot submit — player status is "${state.status[player]}".`,
        allPassed: false, results: [],
      });
      return;
    }

    log('info', 'submit_received', { submitId, slot, language, challengeId: ch.id, codeLen: code?.length, isRun });

    // Queue evaluation — serialises concurrent submits from same socket
    evalQueue.enqueue(socket.id, async () => {
      const t0 = Date.now();

      // Run evaluation synchronously (vm is sync, no await needed)
      const evalResult = language === 'python'
        ? runPython()
        : runAllTestCases(code, ch.testCases, { timeoutMs: 3000 });

      log('info', 'eval_complete', {
        submitId, slot, challengeId: ch.id, isRun,
        allPassed: evalResult.allPassed,
        totalMs  : evalResult.totalTimeMs,
        elapsed  : Date.now() - t0,
        passed   : evalResult.results.filter(r => r.passed).length,
        total    : evalResult.results.length,
        syntaxErr: evalResult.syntaxError || null,
      });

      // Send result to this player only
      socket.emit('eval_result', {
        submitId, slot, isRun,
        allPassed  : evalResult.allPassed,
        syntaxError: evalResult.syntaxError,
        totalTimeMs: evalResult.totalTimeMs,
        results    : evalResult.results.map(r => ({
          testNum    : r.testNum,
          passed     : r.passed,
          reason     : r.reason,
          inputStr   : r.inputStr,
          expectedStr: r.expectedStr,
          actualStr  : r.actualStr,
          timeMs     : r.timeMs,
          error      : r.error,
          logs       : r.logs,
        })),
      });

      // Auto-mark solved on the server (only for submit, not run)
      if (!isRun && evalResult.allPassed) {
        if (state.status[player] === 'solved' || state.status[player] === 'out') return;
        clearInterval(timerIntervals[player]);
        const used = state.timeLimit - state.timers[player];
        state.status[player] = 'solved'; state.finishTime[player] = used;
        log('info', 'player_solved_auto', { slot, player, used, submitId });
        io.emit('player_solved', { player, timeUsed: used });
        checkBothDone(player);
      }
    });
  });

  socket.on('disconnect', () => {
    log('info', 'disconnect', { socketId: socket.id, role });
    rateLimiter.del(socket.id);
    evalQueue.del(socket.id);
  });
});

// ─── Global crash guards ─────────────────────────────────────
process.on('uncaughtException', (err) => {
  log('error', 'uncaught_exception', { message: err.message, stack: err.stack });
  if (NODE_ENV === 'production') process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  log('error', 'unhandled_rejection', { reason: String(reason) });
});

// ─── Start ───────────────────────────────────────────────────
server.listen(PORT, () => {
  log('info', 'server_started', { port: PORT, env: NODE_ENV, cors: CORS_ORIGIN });
  console.log(`\n🚀  CODE COMBAT v2.0  →  http://localhost:${PORT}`);
  console.log(`   Host     →  http://localhost:${PORT}/coding-combat-host.html`);
  console.log(`   Player 1 →  http://localhost:${PORT}/coding-combat-player.html?slot=1`);
  console.log(`   Player 2 →  http://localhost:${PORT}/coding-combat-player2.html`);
  console.log(`   Health   →  http://localhost:${PORT}/health\n`);
});
