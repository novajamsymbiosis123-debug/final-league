'use strict';

/**
 * league-server.js — Code Combat League v1.0
 * ─────────────────────────────────────────────────────────────
 * Tournament layer on top of the 1v1 Code Combat engine.
 * 
 * Level 0 : Screening MCQ  → top-N advance
 * Level 1 : 1v1 matches    → 25 matches (50→25)
 * Level 2 : Knockout       → 25→12/13 (bye handling)
 * Level 3 : Advanced KO    → continues
 * Level 4 : Semi-Finals    → 4→2
 * Level 5 : Grand Final    → 2→1 Champion
 * 
 * Uses the existing evaluator.js for code judging.
 * Serves all HTML files from the project root.
 */

const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const path       = require('path');
const crypto     = require('crypto');

const { runAllTestCases } = require('./evaluator');
const { generateTest, scoreSubmission } = require('./league-mcq');

// ─── Config ──────────────────────────────────────────────────
const PORT        = parseInt(process.env.PORT, 10) || 4000;
const NODE_ENV    = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const TOP_N       = parseInt(process.env.TOP_N, 10) || 50;
const MCQ_QUESTIONS = parseInt(process.env.MCQ_QUESTIONS, 10) || 40;
const MCQ_DURATION  = parseInt(process.env.MCQ_DURATION, 10) || 3600; // seconds

// ─── Logger ───────────────────────────────────────────────────
function log(level, event, data = {}) {
  console[level === 'error' ? 'error' : 'log'](
    JSON.stringify({ ts: new Date().toISOString(), level, event, ...data })
  );
}

// ─── Coding Challenge Bank ───────────────────────────────────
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
    desc: 'Find the maximum number in an array without using Math.max or built-in max functions.',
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
    desc: 'Check if a string reads the same forwards and backwards. Return true or false.',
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
    desc: "Return an array from 1 to n. Multiples of 3 → 'Fizz', multiples of 5 → 'Buzz', both → 'FizzBuzz'.",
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
    desc: 'Implement binary search on a sorted array. Return the index of target or -1 if not found.',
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
  {
    id: 7, title: 'Count Vowels', difficulty: 'easy', timeLimit: 300,
    desc: 'Count the number of vowels (a,e,i,o,u) in a string (case-insensitive).',
    template: {
      javascript: 'function solution(str) {\n    // Your code here\n    \n}',
      python    : 'def solution(s):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: 'hello',  expected: 2 },
      { input: 'rhythm', expected: 0 },
      { input: 'AEIOU',  expected: 5 },
      { input: '',       expected: 0 },
      { input: 'Code Combat League', expected: 7 },
    ],
  },
  {
    id: 8, title: 'Two Sum', difficulty: 'medium', timeLimit: 480,
    desc: 'Given an array of integers and a target sum, return the indices of the two numbers that add up to the target.',
    template: {
      javascript: 'function solution(input) {\n    const { nums, target } = input;\n    // Return [index1, index2]\n    \n}',
      python    : 'def solution(input):\n    nums = input["nums"]\n    target = input["target"]\n    # Return [index1, index2]\n    pass',
    },
    testCases: [
      { input: { nums: [2,7,11,15], target: 9  }, expected: [0,1] },
      { input: { nums: [3,2,4],     target: 6  }, expected: [1,2] },
      { input: { nums: [3,3],       target: 6  }, expected: [0,1] },
    ],
  },
  {
    id: 9, title: 'Fibonacci', difficulty: 'medium', timeLimit: 420,
    desc: 'Return the nth Fibonacci number (0-indexed: fib(0)=0, fib(1)=1, fib(2)=1...).',
    template: {
      javascript: 'function solution(n) {\n    // Your code here\n    \n}',
      python    : 'def solution(n):\n    # Your code here\n    pass',
    },
    testCases: [
      { input: 0,  expected: 0  },
      { input: 1,  expected: 1  },
      { input: 5,  expected: 5  },
      { input: 10, expected: 55 },
    ],
  },
  {
    id: 10, title: 'Valid Brackets', difficulty: 'hard', timeLimit: 600,
    desc: 'Check if a string of brackets is valid: (), [], {} must open and close in correct order.',
    template: {
      javascript: 'function solution(str) {\n    // Return true if valid, false otherwise\n    \n}',
      python    : 'def solution(s):\n    # Return True if valid, False otherwise\n    pass',
    },
    testCases: [
      { input: '()',       expected: true  },
      { input: '()[]{}',  expected: true  },
      { input: '(]',      expected: false },
      { input: '([)]',    expected: false },
      { input: '{[]}',    expected: true  },
      { input: '',        expected: true  },
    ],
  },
];

const CHALLENGE_MAP = new Map(CHALLENGES.map(c => [c.id, c]));

function safeChallenge(c) {
  return {
    id        : c.id,
    title     : c.title,
    desc      : c.desc,
    difficulty: c.difficulty,
    timeLimit : c.timeLimit,
    template  : c.template,
    testInputs: c.testCases.map(tc => tc.input),
  };
}

// ─── In-Memory Database ───────────────────────────────────────
const DB = {
  participants: new Map(),  // id → { id, name, email, socketId, registeredAt }
  screeningTest: null,      // { questions, startedAt, duration }
  submissions: new Map(),   // participantId → { score, total, percentage, completedAt, answers }
  
  // Tournament state
  tournament: {
    status: 'registration',  // registration | screening | bracket | level_N | complete
    currentLevel: 0,
    topN: TOP_N,
    advancedParticipants: [], // ids of participants who passed screening
    brackets: {},             // level → [{ matchId, p1Id, p2Id, winnerId, status, byeParticipantId }]
    currentMatches: new Map(), // matchId → active match state
    champion: null,
  },

  // Battle engine state (mirrors original server.js)
  battle: {
    p1Name: 'PLAYER 1', p2Name: 'PLAYER 2',
    challengeId: null, timeLimit: 0,
    timers: { p1: 0, p2: 0 },
    status: { p1: 'idle', p2: 'idle' },
    finishTime: { p1: null, p2: null },
    running: false, paused: false,
    currentMatchId: null,
  },
};

// ─── Matchmaking ──────────────────────────────────────────────
function generateBracket(participantIds, level) {
  const ids = [...participantIds];
  // Shuffle for fair pairing
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }

  const matches = [];
  let byeParticipantId = null;

  // Handle odd number with a bye
  if (ids.length % 2 !== 0) {
    byeParticipantId = ids.pop(); // Last person gets a bye
  }

  for (let i = 0; i < ids.length; i += 2) {
    matches.push({
      matchId: crypto.randomBytes(4).toString('hex'),
      level,
      p1Id: ids[i],
      p2Id: ids[i + 1],
      winnerId: null,
      status: 'pending', // pending | active | complete | bye
      startedAt: null,
      completedAt: null,
      challengeId: null,
      p1Time: null,
      p2Time: null,
    });
  }

  // Add bye match if needed
  if (byeParticipantId) {
    matches.push({
      matchId: crypto.randomBytes(4).toString('hex'),
      level,
      p1Id: byeParticipantId,
      p2Id: null,
      winnerId: byeParticipantId,
      status: 'bye',
      startedAt: null,
      completedAt: new Date().toISOString(),
      challengeId: null,
    });
  }

  return matches;
}

function getWinnersFromLevel(level) {
  const matches = DB.tournament.brackets[level] || [];
  return matches
    .filter(m => m.status === 'complete' || m.status === 'bye')
    .map(m => m.winnerId)
    .filter(Boolean);
}

function getLevelName(level) {
  const names = {
    0: 'Screening Round',
    1: 'Level 1 — Code Combat (50→25)',
    2: 'Level 2 — Knockout Round',
    3: 'Level 3 — Advanced Knockout',
    4: 'Level 4 — Semi-Finals',
    5: 'Level 5 — Grand Final',
  };
  return names[level] || `Level ${level}`;
}

function getParticipantName(id) {
  return DB.participants.get(id)?.name || id;
}

// ─── Rate Limiter ─────────────────────────────────────────────
class RateLimiter {
  constructor() { this._m = new Map(); }
  allow(id, max = 5, window = 10_000) {
    const now = Date.now();
    const r   = this._m.get(id) || { n: 0, start: now };
    if (now - r.start > window) { r.n = 0; r.start = now; }
    r.n++;
    this._m.set(id, r);
    return r.n <= max;
  }
  del(id) { this._m.delete(id); }
}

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

// ─── Timer Helpers ────────────────────────────────────────────
let timerIntervals = { p1: null, p2: null };

function tickTimer(player, io) {
  clearInterval(timerIntervals[player]);
  timerIntervals[player] = setInterval(() => {
    if (DB.battle.timers[player] <= 0) {
      clearInterval(timerIntervals[player]);
      markOut(player, io);
      return;
    }
    DB.battle.timers[player]--;
    io.emit('timer_tick', { player, remaining: DB.battle.timers[player], danger: DB.battle.timers[player] <= 30 });
  }, 1000);
}

function markOut(player, io) {
  if (DB.battle.status[player] === 'solved' || DB.battle.status[player] === 'out') return;
  clearInterval(timerIntervals[player]);
  DB.battle.timers[player] = 0;
  DB.battle.status[player] = 'out';
  log('info', 'player_out', { player });
  io.emit('player_out', { player });
  checkBothDone(player, io);
}

function checkBothDone(changed, io) {
  const other = changed === 'p1' ? 'p2' : 'p1';
  if (DB.battle.status[other] === 'solved' || DB.battle.status[other] === 'out') declareWinner(io);
}

function declareWinner(io) {
  clearInterval(timerIntervals.p1);
  clearInterval(timerIntervals.p2);
  DB.battle.running = false;
  const p1s = DB.battle.status.p1 === 'solved';
  const p2s = DB.battle.status.p2 === 'solved';
  let winner = null;
  if (p1s && !p2s) winner = 'p1';
  else if (p2s && !p1s) winner = 'p2';
  else if (p1s && p2s) winner = DB.battle.finishTime.p1 <= DB.battle.finishTime.p2 ? 'p1' : 'p2';

  log('info', 'winner_declared', { winner });
  io.emit('winner', {
    winner,
    p1Name: DB.battle.p1Name,
    p2Name: DB.battle.p2Name,
    finishTime: DB.battle.finishTime,
  });

  // Update tournament bracket
  if (DB.battle.currentMatchId) {
    updateMatchResult(DB.battle.currentMatchId, winner, io);
  }
}

function updateMatchResult(matchId, winner, io) {
  for (const [level, matches] of Object.entries(DB.tournament.brackets)) {
    const match = matches.find(m => m.matchId === matchId);
    if (match) {
      // winner is 'p1' or 'p2', map back to participant ID
      const winnerId = winner === 'p1' ? match.p1Id : match.p2Id;
      match.winnerId = winnerId;
      match.status = 'complete';
      match.completedAt = new Date().toISOString();
      log('info', 'match_complete', { matchId, level, winnerId });
      io.emit('match_complete', {
        matchId, level: parseInt(level),
        winnerId,
        winnerName: getParticipantName(winnerId),
        p1Id: match.p1Id, p2Id: match.p2Id,
      });

      // Check if the level is done
      const allDone = matches.every(m => m.status === 'complete' || m.status === 'bye');
      if (allDone) {
        const winners = getWinnersFromLevel(parseInt(level));
        io.emit('level_complete', {
          level: parseInt(level),
          levelName: getLevelName(parseInt(level)),
          winners: winners.map(id => ({ id, name: getParticipantName(id) })),
          nextCount: winners.length,
        });

        // Check if this is the grand final
        if (parseInt(level) === 5 || winners.length === 1) {
          const championId = winners[0];
          DB.tournament.champion = championId;
          DB.tournament.status = 'complete';
          io.emit('champion_declared', {
            championId,
            championName: getParticipantName(championId),
            totalParticipants: DB.participants.size,
          });
        }
      }
      break;
    }
  }

  // Broadcast updated bracket
  io.emit('bracket_update', getBracketData());
}

function getBracketData() {
  const result = {};
  for (const [level, matches] of Object.entries(DB.tournament.brackets)) {
    result[level] = matches.map(m => ({
      ...m,
      p1Name: m.p1Id ? getParticipantName(m.p1Id) : null,
      p2Name: m.p2Id ? getParticipantName(m.p2Id) : null,
      winnerName: m.winnerId ? getParticipantName(m.winnerId) : null,
    }));
  }
  return result;
}

// ─── MCQ Screening Timer ──────────────────────────────────────
let mcqTimerInterval = null;
let mcqEndTime = null;

function startMCQTimer(io) {
  clearInterval(mcqTimerInterval);
  mcqEndTime = Date.now() + MCQ_DURATION * 1000;
  mcqTimerInterval = setInterval(() => {
    const remaining = Math.max(0, Math.ceil((mcqEndTime - Date.now()) / 1000));
    io.emit('mcq_tick', { remaining });
    if (remaining <= 0) {
      clearInterval(mcqTimerInterval);
      io.emit('mcq_ended', { reason: 'timeout' });
      log('info', 'mcq_auto_ended', {});
    }
  }, 1000);
}

// ─── Express + Socket.io ──────────────────────────────────────
const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: CORS_ORIGIN, methods: ['GET', 'POST'] },
  pingTimeout : 60_000,
  pingInterval: 25_000,
});

app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ─── REST API ─────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({
  status: 'ok', uptime: process.uptime(),
  tournament: DB.tournament.status,
  participants: DB.participants.size,
  ts: new Date().toISOString(),
}));

app.get('/api/challenges', (_, res) =>
  res.json(CHALLENGES.map(safeChallenge))
);

app.get('/api/tournament', (_, res) => res.json({
  status: DB.tournament.status,
  currentLevel: DB.tournament.currentLevel,
  topN: DB.tournament.topN,
  participantCount: DB.participants.size,
  advancedCount: DB.tournament.advancedParticipants.length,
  champion: DB.tournament.champion ? {
    id: DB.tournament.champion,
    name: getParticipantName(DB.tournament.champion),
  } : null,
  bracket: getBracketData(),
}));

app.get('/api/leaderboard', (_, res) => {
  const board = [];
  for (const [id, sub] of DB.submissions) {
    const p = DB.participants.get(id);
    if (!p) continue;
    board.push({ id, name: p.name, score: sub.score, total: sub.total, percentage: sub.percentage, byLang: sub.byLang });
  }
  board.sort((a, b) => b.score - a.score);
  res.json({ leaderboard: board, advanced: DB.tournament.advancedParticipants });
});

app.get('/api/participants', (_, res) => {
  const list = [...DB.participants.values()].map(p => ({
    id: p.id, name: p.name, registeredAt: p.registeredAt,
    advanced: DB.tournament.advancedParticipants.includes(p.id),
    score: DB.submissions.get(p.id)?.percentage ?? null,
  }));
  res.json({ participants: list, count: list.length });
});

// ─── Rate limiter + Eval Queue ────────────────────────────────
const rateLimiter = new RateLimiter();
const evalQueue   = new EvalQueue();

// ─── Socket.io ───────────────────────────────────────────────
io.on('connection', (socket) => {
  const role = socket.handshake.query.role || 'unknown';
  log('info', 'connect', { socketId: socket.id, role });

  // Sync current state on connect
  socket.emit('state_sync', {
    ...DB.battle,
    challengeData: DB.battle.challengeId
      ? safeChallenge(CHALLENGE_MAP.get(DB.battle.challengeId))
      : null,
    tournament: {
      status: DB.tournament.status,
      currentLevel: DB.tournament.currentLevel,
      participantCount: DB.participants.size,
      advancedCount: DB.tournament.advancedParticipants.length,
    },
    bracket: getBracketData(),
  });

  // ── PARTICIPANT REGISTRATION ─────────────────────────────
  socket.on('register', ({ name, email }) => {
    if (DB.tournament.status !== 'registration') {
      socket.emit('error_event', { message: 'Registration is closed.' });
      return;
    }
    if (!name || name.trim().length < 2) {
      socket.emit('error_event', { message: 'Name must be at least 2 characters.' });
      return;
    }

    // Check duplicate by name or email
    for (const p of DB.participants.values()) {
      if (p.name.toLowerCase() === name.trim().toLowerCase()) {
        socket.emit('register_ack', { success: false, message: 'Name already taken.' });
        return;
      }
      if (email && p.email === email.trim().toLowerCase()) {
        socket.emit('register_ack', { success: false, message: 'Email already registered.' });
        return;
      }
    }

    const id = crypto.randomBytes(6).toString('hex');
    const participant = {
      id, name: name.trim().slice(0, 40),
      email: email ? email.trim().toLowerCase().slice(0, 80) : null,
      socketId: socket.id,
      registeredAt: new Date().toISOString(),
    };

    DB.participants.set(id, participant);
    socket.participantId = id;

    log('info', 'participant_registered', { id, name: participant.name });

    socket.emit('register_ack', {
      success: true,
      participantId: id,
      name: participant.name,
      message: `Welcome, ${participant.name}! You are registered for Code Combat League.`,
    });

    io.emit('participant_joined', {
      id, name: participant.name,
      total: DB.participants.size,
    });
  });

  // ── ADMIN: START SCREENING ────────────────────────────────
  socket.on('admin_start_screening', ({ duration } = {}) => {
    if (DB.tournament.status !== 'registration') {
      socket.emit('error_event', { message: 'Cannot start screening from current state.' });
      return;
    }
    if (DB.participants.size < 2) {
      socket.emit('error_event', { message: 'Need at least 2 participants to start.' });
      return;
    }

    const testDuration = duration || MCQ_DURATION;
    const questions = generateTest(MCQ_QUESTIONS);
    DB.screeningTest = { questions, startedAt: new Date().toISOString(), duration: testDuration };
    DB.tournament.status = 'screening';

    log('info', 'screening_started', { participants: DB.participants.size, questions: questions.length });

    // Send test to all participants (with answers stripped)
    const safeQuestions = questions.map(q => ({
      id: q.id, num: q.num, lang: q.lang, difficulty: q.difficulty,
      q: q.q, opts: q.opts,
    }));

    io.emit('screening_started', {
      questions: safeQuestions,
      totalQuestions: questions.length,
      duration: testDuration,
      topN: DB.tournament.topN,
    });

    startMCQTimer(io);
  });

  // ── PARTICIPANT: SUBMIT MCQ ───────────────────────────────
  socket.on('submit_mcq', ({ participantId, answers }) => {
    if (DB.tournament.status !== 'screening') {
      socket.emit('error_event', { message: 'Screening is not active.' });
      return;
    }
    if (!participantId || !DB.participants.has(participantId)) {
      socket.emit('error_event', { message: 'Invalid participant ID.' });
      return;
    }
    if (DB.submissions.has(participantId)) {
      socket.emit('mcq_result', { alreadySubmitted: true });
      return;
    }

    const result = scoreSubmission(DB.screeningTest.questions, answers);
    result.completedAt = new Date().toISOString();
    DB.submissions.set(participantId, result);

    log('info', 'mcq_submitted', { participantId, score: result.score, total: result.total });

    socket.emit('mcq_result', {
      score: result.score,
      total: result.total,
      percentage: result.percentage,
      byLang: result.byLang,
    });

    // Notify admin of submission count
    io.emit('mcq_submission_update', {
      submitted: DB.submissions.size,
      total: DB.participants.size,
    });
  });

  // ── ADMIN: END SCREENING & ADVANCE TOP-N ─────────────────
  socket.on('admin_end_screening', ({ topN } = {}) => {
    if (DB.tournament.status !== 'screening') {
      socket.emit('error_event', { message: 'Screening not active.' });
      return;
    }

    clearInterval(mcqTimerInterval);
    const n = topN || DB.tournament.topN;

    // Rank by score, then by completedAt for tie-breaking
    const ranked = [...DB.submissions.entries()]
      .map(([id, sub]) => ({ id, ...sub }))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return new Date(a.completedAt) - new Date(b.completedAt); // faster is better
      });

    DB.tournament.advancedParticipants = ranked.slice(0, n).map(r => r.id);
    DB.tournament.status = 'bracket';
    DB.tournament.currentLevel = 1;

    log('info', 'screening_ended', {
      total: ranked.length,
      advanced: DB.tournament.advancedParticipants.length,
    });

    // Generate Level 1 bracket
    const level1Bracket = generateBracket(DB.tournament.advancedParticipants, 1);
    DB.tournament.brackets[1] = level1Bracket;

    io.emit('screening_ended', {
      topN: DB.tournament.advancedParticipants.length,
      advanced: DB.tournament.advancedParticipants.map(id => ({
        id, name: getParticipantName(id),
        score: DB.submissions.get(id)?.score,
        percentage: DB.submissions.get(id)?.percentage,
      })),
      bracket: getBracketData(),
    });
  });

  // ── ADMIN: ADVANCE LEVEL ──────────────────────────────────
  socket.on('admin_advance_level', () => {
    const currentLevel = DB.tournament.currentLevel;
    const winners = getWinnersFromLevel(currentLevel);

    if (winners.length === 0) {
      socket.emit('error_event', { message: 'No winners found for current level.' });
      return;
    }
    if (winners.length === 1) {
      // We have a champion
      DB.tournament.champion = winners[0];
      DB.tournament.status = 'complete';
      io.emit('champion_declared', {
        championId: winners[0],
        championName: getParticipantName(winners[0]),
        totalParticipants: DB.participants.size,
      });
      return;
    }

    const nextLevel = currentLevel + 1;
    DB.tournament.currentLevel = nextLevel;

    const nextBracket = generateBracket(winners, nextLevel);
    DB.tournament.brackets[nextLevel] = nextBracket;

    log('info', 'level_advanced', { from: currentLevel, to: nextLevel, participants: winners.length });

    io.emit('level_advanced', {
      level: nextLevel,
      levelName: getLevelName(nextLevel),
      participants: winners.map(id => ({ id, name: getParticipantName(id) })),
      bracket: getBracketData(),
    });
  });

  // ── ADMIN: SETUP MATCH ────────────────────────────────────
  socket.on('setup', (data) => {
    const ch = CHALLENGE_MAP.get(Number(data.challengeId));
    if (!ch) { socket.emit('error_event', { message: `Unknown challenge id: ${data.challengeId}` }); return; }
    const tl = (data.timeLimit > 0 && data.timeLimit <= 7200) ? data.timeLimit : ch.timeLimit;

    DB.battle = {
      p1Name     : String(data.p1Name || 'PLAYER 1').slice(0, 40),
      p2Name     : String(data.p2Name || 'PLAYER 2').slice(0, 40),
      challengeId: ch.id, timeLimit: tl,
      timers     : { p1: tl, p2: tl },
      status     : { p1: 'idle', p2: 'idle' },
      finishTime : { p1: null, p2: null },
      running: false, paused: false,
      currentMatchId: data.matchId || null,
    };

    log('info', 'battle_setup', { challengeId: ch.id, title: ch.title, tl });
    io.emit('setup', {
      p1Name: DB.battle.p1Name, p2Name: DB.battle.p2Name,
      challengeData: safeChallenge(ch), timeLimit: tl,
    });
  });

  socket.on('start', () => {
    if (DB.battle.running) return;
    DB.battle.running = true; DB.battle.paused = false;
    DB.battle.status = { p1: 'coding', p2: 'coding' };
    log('info', 'battle_start', { challengeId: DB.battle.challengeId });
    io.emit('battle_start', { timeLimit: DB.battle.timeLimit });
    tickTimer('p1', io); tickTimer('p2', io);
  });

  socket.on('pause', () => {
    if (!DB.battle.running || DB.battle.paused) return;
    DB.battle.paused = true;
    clearInterval(timerIntervals.p1); clearInterval(timerIntervals.p2);
    io.emit('battle_pause');
  });

  socket.on('resume', () => {
    if (!DB.battle.running || !DB.battle.paused) return;
    DB.battle.paused = false;
    if (DB.battle.status.p1 === 'coding') tickTimer('p1', io);
    if (DB.battle.status.p2 === 'coding') tickTimer('p2', io);
    io.emit('battle_resume');
  });

  socket.on('reset', () => {
    clearInterval(timerIntervals.p1); clearInterval(timerIntervals.p2);
    DB.battle.timers = { p1: DB.battle.timeLimit, p2: DB.battle.timeLimit };
    DB.battle.status = { p1: 'idle', p2: 'idle' };
    DB.battle.finishTime = { p1: null, p2: null };
    DB.battle.running = false; DB.battle.paused = false;
    io.emit('battle_reset', { timeLimit: DB.battle.timeLimit });
  });

  socket.on('host_mark_solved', ({ player }) => {
    if (DB.battle.status[player] === 'solved' || DB.battle.status[player] === 'out') return;
    clearInterval(timerIntervals[player]);
    const used = DB.battle.timeLimit - DB.battle.timers[player];
    DB.battle.status[player] = 'solved'; DB.battle.finishTime[player] = used;
    io.emit('player_solved', { player, timeUsed: used });
    checkBothDone(player, io);
  });

  socket.on('host_mark_out', ({ player }) => markOut(player, io));

  // ── ADMIN: RESET TOURNAMENT ───────────────────────────────
  socket.on('admin_reset_tournament', () => {
    clearInterval(timerIntervals.p1);
    clearInterval(timerIntervals.p2);
    clearInterval(mcqTimerInterval);

    DB.participants.clear();
    DB.screeningTest = null;
    DB.submissions.clear();
    DB.tournament = {
      status: 'registration',
      currentLevel: 0,
      topN: TOP_N,
      advancedParticipants: [],
      brackets: {},
      currentMatches: new Map(),
      champion: null,
    };
    DB.battle = {
      p1Name: 'PLAYER 1', p2Name: 'PLAYER 2',
      challengeId: null, timeLimit: 0,
      timers: { p1: 0, p2: 0 },
      status: { p1: 'idle', p2: 'idle' },
      finishTime: { p1: null, p2: null },
      running: false, paused: false,
      currentMatchId: null,
    };

    log('info', 'tournament_reset', {});
    io.emit('tournament_reset', {});
  });

  // ── PLAYER: CODE RELAY + EVALUATION ──────────────────────
  socket.on('player_connected', ({ slot }) => {
    io.emit('player_connected', { slot });
    const ch = DB.battle.challengeId ? CHALLENGE_MAP.get(DB.battle.challengeId) : null;
    socket.emit('state_sync', { ...DB.battle, challengeData: ch ? safeChallenge(ch) : null });
  });

  socket.on('code_update', ({ slot, code }) => {
    io.emit('code_update', { slot, code });
  });

  socket.on('submit_code', (data) => {
    const { slot, code, language = 'javascript', isRun = false } = data;
    const player   = slot === '1' ? 'p1' : 'p2';
    const submitId = crypto.randomBytes(6).toString('hex');

    if (!rateLimiter.allow(socket.id)) {
      socket.emit('eval_result', {
        submitId, slot, isRun,
        error: 'Too many submissions. Wait a few seconds.',
        allPassed: false, results: [],
      });
      return;
    }

    const ch = CHALLENGE_MAP.get(DB.battle.challengeId);
    if (!ch) {
      socket.emit('eval_result', { submitId, slot, isRun, error: 'No active challenge.', allPassed: false, results: [] });
      return;
    }

    if (!isRun && DB.battle.status[player] !== 'coding') {
      socket.emit('eval_result', {
        submitId, slot, isRun,
        error: `Cannot submit — status is "${DB.battle.status[player]}".`,
        allPassed: false, results: [],
      });
      return;
    }

    evalQueue.enqueue(socket.id, async () => {
      const evalResult = language === 'python'
        ? { allPassed: false, syntaxError: 'Python requires backend sandbox.', results: [], totalTimeMs: 0 }
        : runAllTestCases(code, ch.testCases, { timeoutMs: 3000 });

      socket.emit('eval_result', {
        submitId, slot, isRun,
        allPassed  : evalResult.allPassed,
        syntaxError: evalResult.syntaxError,
        totalTimeMs: evalResult.totalTimeMs,
        results    : (evalResult.results || []).map(r => ({
          testNum: r.testNum, passed: r.passed, reason: r.reason,
          inputStr: r.inputStr, expectedStr: r.expectedStr, actualStr: r.actualStr,
          timeMs: r.timeMs, error: r.error, logs: r.logs,
        })),
      });

      if (!isRun && evalResult.allPassed) {
        if (DB.battle.status[player] === 'solved' || DB.battle.status[player] === 'out') return;
        clearInterval(timerIntervals[player]);
        const used = DB.battle.timeLimit - DB.battle.timers[player];
        DB.battle.status[player] = 'solved'; DB.battle.finishTime[player] = used;
        io.emit('player_solved', { player, timeUsed: used });
        checkBothDone(player, io);
      }
    });
  });

  socket.on('disconnect', () => {
    log('info', 'disconnect', { socketId: socket.id, role });
    rateLimiter.del(socket.id);
    evalQueue.del(socket.id);
  });
});

// ─── Crash Guards ─────────────────────────────────────────────
process.on('uncaughtException', (err) => {
  log('error', 'uncaught_exception', { message: err.message, stack: err.stack });
  if (NODE_ENV === 'production') process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  log('error', 'unhandled_rejection', { reason: String(reason) });
});

// ─── Start ────────────────────────────────────────────────────
server.listen(PORT, () => {
  log('info', 'league_server_started', { port: PORT });
  console.log(`\n🏆  CODE COMBAT LEAGUE v1.0  →  http://localhost:${PORT}`);
  console.log(`   Admin      →  http://localhost:${PORT}/league-admin.html`);
  console.log(`   Lobby      →  http://localhost:${PORT}/league-lobby.html`);
  console.log(`   Bracket    →  http://localhost:${PORT}/league-bracket.html`);
  console.log(`   Host       →  http://localhost:${PORT}/coding-combat-host.html`);
  console.log(`   Player 1   →  http://localhost:${PORT}/coding-combat-player.html?slot=1`);
  console.log(`   Player 2   →  http://localhost:${PORT}/coding-combat-player2.html`);
  console.log(`   Health     →  http://localhost:${PORT}/health\n`);
});
