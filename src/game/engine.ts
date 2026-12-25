export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  id: DifficultyId;
  labelTh: string;
  labelEn: string;
  maxAttempts: number;
  multiplier: number;
  maxScore: number;
}

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: 'easy',
    labelTh: 'ง่าย',
    labelEn: 'Easy',
    maxAttempts: 10,
    multiplier: 1,
    maxScore: 1000,
  },
  {
    id: 'normal',
    labelTh: 'ปกติ',
    labelEn: 'Normal',
    maxAttempts: 7,
    multiplier: 1.25,
    maxScore: 1250,
  },
  {
    id: 'hard',
    labelTh: 'ท้าทาย',
    labelEn: 'Hard',
    maxAttempts: 5,
    multiplier: 1.6,
    maxScore: 1600,
  },
];

export const MIN_NUMBER = 1;
export const MAX_NUMBER = 100;

export type GuessOutcome = 'TOO_LOW' | 'TOO_HIGH' | 'CORRECT';

export type GameStatus = 'PLAYING' | 'WON' | 'LOST';

export interface GuessEntry {
  value: number;
  outcome: GuessOutcome;
  attempt: number;
}

export interface GameStats {
  bestScore: number;
  totalScore: number;
  gamesPlayed: number;
  wins: number;
  currentStreak: number;
  bestStreak: number;
}

export interface GameState {
  difficultyId: DifficultyId;
  secretNumber: number;
  status: GameStatus;
  guesses: GuessEntry[];
  minBound: number;
  maxBound: number;
  lastScore: number;
  lastFeedback: {
    outcome: GuessOutcome | 'LOSE';
    value?: number;
    headlineEn: string;
    messageTh: string;
    distanceHint?: string;
  } | null;
}

const STATS_STORAGE_KEY = 'guessy_number_game_stats_v1';

export const DEFAULT_STATS: GameStats = {
  bestScore: 0,
  totalScore: 0,
  gamesPlayed: 0,
  wins: 0,
  currentStreak: 0,
  bestStreak: 0,
};

export function getDifficulty(id: DifficultyId): DifficultyConfig {
  return DIFFICULTIES.find((item) => item.id === id) ?? DIFFICULTIES[0];
}

export function generateSecretNumber(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return (arr[0] % (MAX_NUMBER - MIN_NUMBER + 1)) + MIN_NUMBER;
  }
  return Math.floor(Math.random() * (MAX_NUMBER - MIN_NUMBER + 1)) + MIN_NUMBER;
}

export function createNewGame(difficultyId: DifficultyId = 'easy'): GameState {
  return {
    difficultyId,
    secretNumber: generateSecretNumber(),
    status: 'PLAYING',
    guesses: [],
    minBound: MIN_NUMBER,
    maxBound: MAX_NUMBER,
    lastScore: 0,
    lastFeedback: null,
  };
}

export function calculateScore(attemptsUsed: number, difficultyId: DifficultyId): number {
  const diff = getDifficulty(difficultyId);
  const remainingFactor = Math.max(1, diff.maxAttempts - attemptsUsed + 1) / diff.maxAttempts;
  return Math.round(1000 * remainingFactor * diff.multiplier);
}

function getDistanceHint(guess: number, secret: number): string {
  const delta = Math.abs(guess - secret);
  if (delta <= 3) return 'ใกล้มากแล้ว!';
  if (delta <= 10) return 'เริ่มใกล้เคียงแล้ว';
  if (delta <= 25) return 'กำลังมาถูกทาง';
  return 'ยังห่างอยู่พอสมควร';
}

export type ValidationResult =
  | { valid: true; value: number }
  | { valid: false; error: string };

export function validateGuessInput(raw: string, existingGuesses: GuessEntry[]): ValidationResult {
  const trimmed = raw.trim();

  if (!trimmed) {
    return { valid: false, error: 'กรุณากรอกตัวเลขระหว่าง 1–100 ก่อนกดทาย' };
  }

  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, error: 'กรุณากรอกเฉพาะตัวเลขจำนวนเต็ม (ห้ามมีตัวอักษรหรือทศนิยม)' };
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(parsed) || parsed < MIN_NUMBER || parsed > MAX_NUMBER) {
    return { valid: false, error: `ตัวเลขต้องอยู่ระหว่าง ${MIN_NUMBER} ถึง ${MAX_NUMBER} เท่านั้น` };
  }

  if (existingGuesses.some((entry) => entry.value === parsed)) {
    return { valid: false, error: `คุณเคยทายเลข ${parsed} ไปแล้ว ลองเลือกตัวเลขอื่นดูนะ` };
  }

  return { valid: true, value: parsed };
}

export function submitGuess(state: GameState, value: number): GameState {
  if (state.status !== 'PLAYING') {
    return state;
  }

  const diff = getDifficulty(state.difficultyId);
  const attempt = state.guesses.length + 1;

  if (value === state.secretNumber) {
    const score = calculateScore(attempt, state.difficultyId);
    const entry: GuessEntry = { value, outcome: 'CORRECT', attempt };
    return {
      ...state,
      status: 'WON',
      guesses: [entry, ...state.guesses],
      minBound: value,
      maxBound: value,
      lastScore: score,
      lastFeedback: {
        outcome: 'CORRECT',
        value,
        headlineEn: 'Correct! You Win!',
        messageTh: `ทายถูกแล้ว! คุณใช้ไป ${attempt} ครั้ง และได้รับ ${score.toLocaleString()} คะแนน`,
      },
    };
  }

  const outcome: GuessOutcome = value < state.secretNumber ? 'TOO_LOW' : 'TOO_HIGH';
  const entry: GuessEntry = { value, outcome, attempt };
  const nextGuesses = [entry, ...state.guesses];
  const nextMinBound = outcome === 'TOO_LOW' ? Math.max(state.minBound, value + 1) : state.minBound;
  const nextMaxBound = outcome === 'TOO_HIGH' ? Math.min(state.maxBound, value - 1) : state.maxBound;

  if (attempt >= diff.maxAttempts) {
    return {
      ...state,
      status: 'LOST',
      guesses: nextGuesses,
      minBound: nextMinBound,
      maxBound: nextMaxBound,
      lastScore: 0,
      lastFeedback: {
        outcome: 'LOSE',
        value,
        headlineEn: 'Game Over!',
        messageTh: `หมดรอบการทายแล้ว คำตอบที่ถูกต้องคือเลข ${state.secretNumber}`,
      },
    };
  }

  const distanceHint = getDistanceHint(value, state.secretNumber);

  return {
    ...state,
    status: 'PLAYING',
    guesses: nextGuesses,
    minBound: nextMinBound,
    maxBound: nextMaxBound,
    lastFeedback: {
      outcome,
      value,
      headlineEn: outcome === 'TOO_LOW' ? 'Too Low!' : 'Too High!',
      messageTh: outcome === 'TOO_LOW' ? 'น้อยเกินไป ลองทายตัวเลขที่มากขึ้น' : 'มากเกินไป ลองทายตัวเลขที่น้อยลง',
      distanceHint,
    },
  };
}

export function loadStats(): GameStats {
  try {
    const raw = window.localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function saveStats(stats: GameStats): void {
  try {
    window.localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or privacy-mode failures cleanly.
  }
}

export function recordFinishedGame(prev: GameStats, won: boolean, score: number): GameStats {
  const nextStreak = won ? prev.currentStreak + 1 : 0;
  const updated: GameStats = {
    bestScore: won ? Math.max(prev.bestScore, score) : prev.bestScore,
    totalScore: prev.totalScore + (won ? score : 0),
    gamesPlayed: prev.gamesPlayed + 1,
    wins: prev.wins + (won ? 1 : 0),
    currentStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
  };
  saveStats(updated);
  return updated;
}

export function resetSavedStats(): GameStats {
  saveStats(DEFAULT_STATS);
  return { ...DEFAULT_STATS };
}
