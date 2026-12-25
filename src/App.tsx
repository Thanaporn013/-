import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  RotateCcw,
  Volume2,
  VolumeX,
  HelpCircle,
  Trophy,
  AlertCircle,
} from 'lucide-react';
import {
  DIFFICULTIES,
  type DifficultyId,
  calculateScore,
  createNewGame,
  getDifficulty,
  loadStats,
  recordFinishedGame,
  resetSavedStats,
  submitGuess,
  validateGuessInput,
  type GameState,
  type GameStats,
} from './game/engine';
import { playHintSound } from './game/sound';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { RangeVisualizer } from './components/RangeVisualizer';

const HERO_ILLUSTRATION = '/src/assets/images/number_guess_hero_1798194290580.jpg';
const WIN_ILLUSTRATION = '/src/assets/images/number_guess_win_1798194293636.jpg';

export default function App() {
  const [game, setGame] = useState<GameState>(() => createNewGame('easy'));
  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [inputValue, setInputValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [shakeCount, setShakeCount] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [winImgFailed, setWinImgFailed] = useState(false);
  const [confirmResetStats, setConfirmResetStats] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const difficulty = getDifficulty(game.difficultyId);
  const attemptsUsed = game.guesses.length;
  const attemptsLeft = Math.max(0, difficulty.maxAttempts - attemptsUsed);
  const isFinished = game.status !== 'PLAYING';
  const potentialScore =
    game.status === 'PLAYING'
      ? calculateScore(attemptsUsed + 1, game.difficultyId)
      : game.lastScore;
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;

  useEffect(() => {
    if (game.status === 'PLAYING') {
      inputRef.current?.focus();
    }
  }, [game.status, game.difficultyId]);

  const handleRestart = (nextDifficultyId: DifficultyId = game.difficultyId) => {
    if (soundEnabled) playHintSound('click');
    setGame(createNewGame(nextDifficultyId));
    setInputValue('');
    setValidationError(null);
    setConfirmResetStats(false);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  };

  const handleDifficultyChange = (nextId: DifficultyId) => {
    if (nextId === game.difficultyId && game.guesses.length === 0 && game.status === 'PLAYING') {
      return;
    }
    handleRestart(nextId);
  };

  const handleGuessSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isFinished) return;

    const validation = validateGuessInput(inputValue, game.guesses);
    if (!validation.valid) {
      setValidationError(validation.error);
      setShakeCount((prev) => prev + 1);
      if (soundEnabled) playHintSound('error');
      inputRef.current?.focus();
      return;
    }

    setValidationError(null);
    const nextState = submitGuess(game, validation.value);
    setGame(nextState);
    setInputValue('');

    if (nextState.status === 'WON') {
      setStats((prev) => recordFinishedGame(prev, true, nextState.lastScore));
      setConfettiKey((prev) => prev + 1);
      if (soundEnabled) playHintSound('win');
    } else if (nextState.status === 'LOST') {
      setStats((prev) => recordFinishedGame(prev, false, 0));
      setShakeCount((prev) => prev + 1);
      if (soundEnabled) playHintSound('lose');
    } else if (nextState.lastFeedback?.outcome === 'TOO_LOW') {
      setShakeCount((prev) => prev + 1);
      if (soundEnabled) playHintSound('low');
    } else if (nextState.lastFeedback?.outcome === 'TOO_HIGH') {
      setShakeCount((prev) => prev + 1);
      if (soundEnabled) playHintSound('high');
    }

    if (nextState.status === 'PLAYING') {
      inputRef.current?.focus();
    }
  };

  const handleInputChange = (value: string) => {
    setInputValue(value);
    if (validationError) {
      setValidationError(null);
    }
  };

  const handleResetStats = () => {
    if (!confirmResetStats) {
      setConfirmResetStats(true);
      return;
    }
    const cleared = resetSavedStats();
    setStats(cleared);
    setConfirmResetStats(false);
    if (soundEnabled) playHintSound('click');
  };

  const suggestMidpoint = () => {
    if (isFinished) return;
    let mid = Math.round((game.minBound + game.maxBound) / 2);
    if (game.guesses.some((g) => g.value === mid)) {
      for (let offset = 1; offset <= 100; offset += 1) {
        if (mid + offset <= game.maxBound && !game.guesses.some((g) => g.value === mid + offset)) {
          mid = mid + offset;
          break;
        }
        if (mid - offset >= game.minBound && !game.guesses.some((g) => g.value === mid - offset)) {
          mid = mid - offset;
          break;
        }
      }
    }
    setInputValue(String(mid));
    setValidationError(null);
    if (soundEnabled) playHintSound('click');
    inputRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-[#fff7fa] text-[#422132] flex flex-col">
      <ConfettiCanvas active={game.status === 'WON'} triggerKey={confettiKey} />

      {/* Top Navigation Bar — clean 3-zone contract */}
      <header className="sticky top-0 z-30 bg-[#fff7fa]/92 backdrop-blur-sm border-b border-[#f0d7e2]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#play"
            className="font-display text-2xl font-bold tracking-tight text-[#e04f8b] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e04f8b] rounded"
          >
            Guessy
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#6b4356]">
            <a href="#play" className="hover:text-[#e04f8b] transition-colors whitespace-nowrap shrink-0">
              เล่นเกม
            </a>
            <a href="#how-to-play" className="hover:text-[#e04f8b] transition-colors whitespace-nowrap shrink-0">
              วิธีเล่น
            </a>
            <a href="#stats" className="hover:text-[#e04f8b] transition-colors whitespace-nowrap shrink-0">
              สถิติคะแนน
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleRestart()}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-white bg-[#e04f8b] hover:bg-[#c93b77] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e04f8b] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Restart</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Main Interactive Play Arena */}
        <section id="play" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Column: Title, Cute Illustration & Quick Scoreboard */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="space-y-3">
                <p className="text-sm font-medium text-[#90687a]">
                  Number Guessing Game · 1–100
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#422132] leading-tight text-balance">
                  ทายตัวเลขลับให้ถูก ก่อนหมดรอบ
                </h1>
                <p className="text-base text-[#6b4356] leading-relaxed max-w-md">
                  ระบบสุ่มตัวเลขระหว่าง 1 ถึง 100 ใช้คำใบ้ <strong className="font-semibold text-[#422132]">Too Low!</strong> และ <strong className="font-semibold text-[#422132]">Too High!</strong> วิเคราะห์ช่วงตัวเลขเพื่อเก็บคะแนนสูงสุด
                </p>
              </div>

              {/* Cute Minimal Illustration Frame */}
              <div className="rounded-3xl bg-[#ffeff5] border border-[#f0d7e2] overflow-hidden aspect-[4/3] flex items-center justify-center">
                {!heroImgFailed ? (
                  <img
                    src={HERO_ILLUSTRATION}
                    alt="ภาพประกอบการ์ดตัวเลข 1, 24, 58, 100 และเครื่องหมายคำถามสีชมพูพาสเทล"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover animate-float-idle"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <div className="flex items-center gap-3">
                      <span className="font-display text-2xl font-bold bg-white text-[#e04f8b] rounded-2xl px-4 py-3 border border-[#f0d7e2]">
                        1
                      </span>
                      <span className="font-display text-4xl font-bold bg-[#f9b8d1] text-[#422132] rounded-2xl px-5 py-3">
                        ?
                      </span>
                      <span className="font-display text-2xl font-bold bg-white text-[#e04f8b] rounded-2xl px-4 py-3 border border-[#f0d7e2]">
                        100
                      </span>
                    </div>
                    <p className="text-sm text-[#6b4356]">เดาตัวเลขปริศนา 1–100</p>
                  </div>
                )}
              </div>

              {/* Clean Unboxed Score Summary */}
              <div className="pt-4 border-t border-[#f0d7e2] grid grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-[#90687a] mb-1">คะแนนสูงสุด</p>
                  <p className="font-display text-2xl font-bold tabular-nums text-[#422132]">
                    {stats.bestScore.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#90687a] mb-1">ชนะ / เล่น</p>
                  <p className="font-display text-2xl font-bold tabular-nums text-[#422132]">
                    {stats.wins}
                    <span className="text-base font-medium text-[#90687a]">/{stats.gamesPlayed}</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#90687a] mb-1">ชนะต่อเนื่อง</p>
                  <p className="font-display text-2xl font-bold tabular-nums text-[#e04f8b]">
                    {stats.currentStreak}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Game Card */}
            <div className="lg:col-span-7">
              <div className="bg-white rounded-3xl border border-[#f0d7e2] shadow-[0_12px_36px_-16px_rgba(224,79,139,0.22)] p-6 sm:p-8 flex flex-col gap-6">
                {/* Workspace Toolbar: Difficulty Segmented Control + Sound Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#ffeff5]"
                    role="group"
                    aria-label="เลือกระดับความยาก"
                  >
                    {DIFFICULTIES.map((level) => {
                      const active = level.id === game.difficultyId;
                      return (
                        <button
                          key={level.id}
                          type="button"
                          onClick={() => handleDifficultyChange(level.id)}
                          className={`px-3 sm:px-4 py-2 min-h-[38px] rounded-xl text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e04f8b] ${
                            active
                              ? 'bg-white text-[#e04f8b] shadow-xs'
                              : 'text-[#6b4356] hover:text-[#422132]'
                          }`}
                        >
                          {level.labelTh} · {level.maxAttempts}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSoundEnabled((prev) => !prev)}
                    aria-label={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
                    title={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-sm font-medium text-[#6b4356] hover:text-[#e04f8b] hover:bg-[#ffeff5] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e04f8b]"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <VolumeX className="w-4 h-4 shrink-0" />
                    )}
                    <span className="hidden sm:inline">{soundEnabled ? 'เสียงเปิด' : 'เสียงปิด'}</span>
                  </button>
                </div>

                {/* Live Round Metrics */}
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-4 border-b border-[#f0d7e2] text-sm">
                  <div className="flex items-center gap-2 text-[#6b4356]">
                    <span>ทายไปแล้ว</span>
                    <span className="font-display font-bold text-base tabular-nums text-[#422132]">
                      {attemptsUsed}/{difficulty.maxAttempts}
                    </span>
                    <span aria-hidden="true" className="text-[#d9b3c4]">·</span>
                    <span>
                      เหลือ{' '}
                      <strong className="font-display font-bold text-[#e04f8b] tabular-nums">
                        {attemptsLeft}
                      </strong>{' '}
                      ครั้ง
                    </span>
                  </div>
                  <div className="text-[#6b4356]">
                    <span>{game.status === 'PLAYING' ? 'คะแนนรอบนี้' : 'คะแนนที่ได้'} </span>
                    <strong className="font-display font-bold text-base tabular-nums text-[#422132]">
                      {potentialScore.toLocaleString()}
                    </strong>
                  </div>
                </div>

                {/* Attempt Progress Dots (visual cue + non-hue text above) */}
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {Array.from({ length: difficulty.maxAttempts }).map((_, idx) => {
                    const isUsed = idx < attemptsUsed;
                    const entry = game.guesses[attemptsUsed - 1 - idx];
                    let color = 'bg-[#ffeff5]';
                    if (isUsed && entry?.outcome === 'CORRECT') color = 'bg-emerald-500';
                    else if (isUsed && entry?.outcome === 'TOO_LOW') color = 'bg-sky-400';
                    else if (isUsed && entry?.outcome === 'TOO_HIGH') color = 'bg-rose-400';
                    return (
                      <span
                        key={idx}
                        className={`h-2 flex-1 rounded-full transition-colors duration-200 ${color}`}
                      />
                    );
                  })}
                </div>

                {/* Feedback / Result Display */}
                {game.status === 'WON' ? (
                  <div
                    key={`win-${confettiKey}`}
                    role="status"
                    aria-live="polite"
                    className="rounded-2xl bg-[#fff7fa] border border-emerald-200 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left animate-victory-bounce"
                  >
                    <div className="w-24 h-24 rounded-2xl bg-white border border-[#f0d7e2] overflow-hidden shrink-0 flex items-center justify-center">
                      {!winImgFailed ? (
                        <img
                          src={WIN_ILLUSTRATION}
                          alt="รางวัลฉลองชัยชนะพร้อมริบบิ้นสีชมพูและกระดาษสี"
                          referrerPolicy="no-referrer"
                          onError={() => setWinImgFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Trophy className="w-10 h-10 text-[#e04f8b]" />
                      )}
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <p className="font-display text-2xl sm:text-3xl font-bold text-emerald-700">
                        Correct! You Win!
                      </p>
                      <p className="text-base font-medium text-[#422132]">
                        คำตอบคือเลข{' '}
                        <span className="font-display text-xl font-bold text-[#e04f8b] tabular-nums">
                          {game.secretNumber}
                        </span>
                      </p>
                      <p className="text-sm text-[#6b4356] tabular-nums">
                        ใช้ไป {attemptsUsed} ครั้ง · ได้รับ +{game.lastScore.toLocaleString()} คะแนน
                      </p>
                    </div>
                  </div>
                ) : game.status === 'LOST' ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-2xl bg-[#fff5f7] border border-rose-200 p-5 sm:p-6 flex items-center gap-4 animate-gentle-pop"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                      <AlertCircle className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-display text-2xl font-bold text-rose-700">
                        Game Over!
                      </p>
                      <p className="text-sm sm:text-base text-[#422132]">
                        หมดรอบแล้ว คำตอบที่ถูกต้องคือเลข{' '}
                        <strong className="font-display text-xl text-[#e04f8b] tabular-nums">
                          {game.secretNumber}
                        </strong>
                      </p>
                    </div>
                  </div>
                ) : game.lastFeedback ? (
                  <div
                    key={`fb-${shakeCount}-${game.guesses.length}`}
                    role="status"
                    aria-live="polite"
                    className={`rounded-2xl p-4 sm:p-5 border flex items-center gap-4 animate-gentle-pop ${
                      game.lastFeedback.outcome === 'TOO_LOW'
                        ? 'bg-sky-50 border-sky-200 text-sky-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        game.lastFeedback.outcome === 'TOO_LOW'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {game.lastFeedback.outcome === 'TOO_LOW' ? (
                        <ArrowUp className="w-6 h-6" />
                      ) : (
                        <ArrowDown className="w-6 h-6" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-display text-2xl font-bold">
                          {game.lastFeedback.headlineEn}
                        </span>
                        <span className="text-sm font-medium opacity-80 tabular-nums">
                          ({game.lastFeedback.value})
                        </span>
                      </div>
                      <p className="text-sm opacity-90 mt-0.5">
                        {game.lastFeedback.messageTh}
                        {game.lastFeedback.distanceHint ? ` · ${game.lastFeedback.distanceHint}` : ''}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#fff7fa] border border-[#f0d7e2] p-4 sm:p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#ffeff5] text-[#e04f8b] flex items-center justify-center shrink-0">
                      <HelpCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#422132]">
                        พร้อมหรือยัง? เลือกตัวเลข 1–100
                      </p>
                      <p className="text-sm text-[#6b4356] mt-0.5">
                        ลองเริ่มจากค่ากลางอย่างเลข 50 เพื่อตัดตัวเลือกให้เหลือครึ่งเดียว
                      </p>
                    </div>
                  </div>
                )}

                {/* Main Guess Input Form */}
                <form
                  onSubmit={handleGuessSubmit}
                  noValidate
                  key={`form-${shakeCount > 0 && validationError ? shakeCount : 'ok'}`}
                  className={`flex flex-col sm:flex-row items-stretch gap-3 ${
                    validationError ? 'animate-soft-shake' : ''
                  }`}
                >
                  <label htmlFor="guess-input" className="sr-only">
                    กรอกตัวเลขระหว่าง 1 ถึง 100
                  </label>
                  <input
                    ref={inputRef}
                    id="guess-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    disabled={isFinished}
                    value={inputValue}
                    onChange={(event) => handleInputChange(event.target.value)}
                    placeholder={isFinished ? 'จบเกมแล้ว' : '1 – 100'}
                    aria-invalid={Boolean(validationError)}
                    aria-describedby={validationError ? 'guess-error' : undefined}
                    className={`flex-1 min-h-[58px] px-5 rounded-2xl border-2 text-center font-display text-3xl font-bold tabular-nums transition-colors outline-none ${
                      isFinished
                        ? 'bg-[#fff7fa] border-[#f0d7e2] text-[#90687a] cursor-not-allowed'
                        : validationError
                          ? 'bg-rose-50/40 border-rose-400 text-[#422132] focus:border-rose-500'
                          : 'bg-[#fff7fa] border-[#f0d7e2] text-[#422132] placeholder:text-[#c79fb1] focus:bg-white focus:border-[#e04f8b]'
                    }`}
                  />
                  {!isFinished ? (
                    <button
                      type="submit"
                      className="min-h-[58px] px-8 rounded-2xl bg-[#e04f8b] hover:bg-[#c93b77] active:scale-[0.98] text-white font-display text-xl font-semibold tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e04f8b] shadow-[0_6px_18px_-6px_rgba(224,79,139,0.55)]"
                    >
                      Guess
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRestart()}
                      className="min-h-[58px] px-8 rounded-2xl bg-[#e04f8b] hover:bg-[#c93b77] active:scale-[0.98] text-white font-display text-xl font-semibold tracking-wide transition-all whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e04f8b] shadow-[0_6px_18px_-6px_rgba(224,79,139,0.55)]"
                    >
                      <RotateCcw className="w-5 h-5" />
                      <span>Play Again</span>
                    </button>
                  )}
                </form>

                {/* Inline Validation Message or Quick Midpoint Helper */}
                <div className="min-h-[24px] -mt-3 flex items-center justify-between gap-2 text-sm">
                  {validationError ? (
                    <p id="guess-error" role="alert" className="text-rose-600 font-medium">
                      {validationError}
                    </p>
                  ) : !isFinished ? (
                    <div className="flex items-center justify-between w-full gap-2 text-[#90687a]">
                      <span className="text-xs sm:text-sm">กรอกเฉพาะตัวเลขจำนวนเต็ม 1–100</span>
                      <button
                        type="button"
                        onClick={suggestMidpoint}
                        className="text-xs sm:text-sm font-medium text-[#e04f8b] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        เติมค่ากลาง ({Math.round((game.minBound + game.maxBound) / 2)})
                      </button>
                    </div>
                  ) : (
                    <p className="text-[#6b4356]">กดปุ่ม Play Again หรือ Restart ด้านบนเพื่อสุ่มเลขใหม่</p>
                  )}
                </div>

                {/* Smart Narrowed Range Bar */}
                <RangeVisualizer
                  minBound={game.minBound}
                  maxBound={game.maxBound}
                  guesses={game.guesses}
                  status={game.status}
                  secretNumber={game.secretNumber}
                />

                {/* Guess History List */}
                <div className="pt-5 border-t border-[#f0d7e2]">
                  <div className="flex items-baseline justify-between mb-3">
                    <h2 className="text-sm font-semibold text-[#422132]">
                      ประวัติการทาย ({game.guesses.length})
                    </h2>
                    {game.guesses.length > 0 && (
                      <span className="text-xs text-[#90687a]">ล่าสุดอยู่ด้านบน</span>
                    )}
                  </div>

                  {game.guesses.length === 0 ? (
                    <p className="text-sm text-[#90687a] py-2">
                      ยังไม่มีประวัติการทาย ลองกรอกตัวเลขแรกของคุณด้านบนเลย
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#f8e7ef] max-h-56 overflow-y-auto pr-1">
                      {game.guesses.map((entry) => {
                        const isWin = entry.outcome === 'CORRECT';
                        const isLow = entry.outcome === 'TOO_LOW';
                        return (
                          <li
                            key={`${entry.attempt}-${entry.value}`}
                            className="py-2.5 flex items-center justify-between gap-3 text-sm animate-gentle-pop"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-xs text-[#90687a] tabular-nums w-8 shrink-0">
                                #{entry.attempt}
                              </span>
                              <span className="font-display text-lg font-bold tabular-nums text-[#422132]">
                                {entry.value}
                              </span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
                                isWin
                                  ? 'text-emerald-700'
                                  : isLow
                                    ? 'text-sky-700'
                                    : 'text-rose-700'
                              }`}
                            >
                              {isWin ? (
                                <Check className="w-4 h-4 shrink-0" />
                              ) : isLow ? (
                                <ArrowUp className="w-4 h-4 shrink-0" />
                              ) : (
                                <ArrowDown className="w-4 h-4 shrink-0" />
                              )}
                              <span>
                                {isWin
                                  ? 'Correct!'
                                  : isLow
                                    ? 'Too Low · น้อยไป'
                                    : 'Too High · มากไป'}
                              </span>
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How to Play Section */}
        <section id="how-to-play" className="border-t border-[#f0d7e2] bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="max-w-xl mb-8">
              <p className="text-sm font-medium text-[#e04f8b] mb-2">วิธีเล่นและเทคนิค</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#422132] text-balance">
                ทายเลขให้แม่นด้วยหลักการแบ่งครึ่ง
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-2">
                <p className="font-display text-lg font-bold text-[#e04f8b]">01. กรอกตัวเลข</p>
                <p className="text-sm sm:text-base text-[#6b4356] leading-relaxed">
                  เลือกจำนวนเต็มระหว่าง 1–100 แล้วกดปุ่ม Guess หรือกด Enter เพื่อส่งคำตอบ
                </p>
              </div>
              <div className="space-y-2">
                <p className="font-display text-lg font-bold text-[#e04f8b]">02. อ่านคำใบ้</p>
                <p className="text-sm sm:text-base text-[#6b4356] leading-relaxed">
                  ถ้าขึ้น Too Low ให้เพิ่มตัวเลข ถ้าขึ้น Too High ให้ลดตัวเลข แถบช่วงด้านล่างจะแคบลงอัตโนมัติ
                </p>
              </div>
              <div className="space-y-2">
                <p className="font-display text-lg font-bold text-[#e04f8b]">03. เทคนิค Binary Search</p>
                <p className="text-sm sm:text-base text-[#6b4356] leading-relaxed">
                  เริ่มทายที่ 50 แล้วแบ่งครึ่งช่วงที่เหลือทุกครั้ง จะช่วยคุณเจอคำตอบ 1–100 ได้ภายในไม่เกิน 7 ครั้ง
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Saved Stats Section */}
        <section id="stats" className="border-t border-[#f0d7e2] bg-[#fff7fa]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-sm font-medium text-[#e04f8b] mb-2">สถิติการเล่นของคุณ</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#422132]">
                  บันทึกคะแนนในเครื่องนี้
                </h2>
              </div>

              {stats.gamesPlayed > 0 && (
                <div className="flex items-center gap-3">
                  {confirmResetStats && (
                    <button
                      type="button"
                      onClick={() => setConfirmResetStats(false)}
                      className="text-sm font-medium text-[#6b4356] hover:text-[#422132] cursor-pointer whitespace-nowrap"
                    >
                      ยกเลิก
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetStats}
                    className={`px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      confirmResetStats
                        ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700'
                        : 'bg-white text-[#6b4356] border-[#f0d7e2] hover:border-rose-300 hover:text-rose-600'
                    }`}
                  >
                    {confirmResetStats ? 'ยืนยันล้างสถิติ' : 'ล้างสถิติ'}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 bg-white rounded-3xl border border-[#f0d7e2] p-6 sm:p-8">
              <div>
                <p className="text-sm text-[#90687a] mb-1">คะแนนรวมทั้งหมด</p>
                <p className="font-display text-3xl font-bold tabular-nums text-[#422132]">
                  {stats.totalScore.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-[#90687a] mb-1">คะแนนสูงสุดต่อรอบ</p>
                <p className="font-display text-3xl font-bold tabular-nums text-[#e04f8b]">
                  {stats.bestScore.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-sm text-[#90687a] mb-1">อัตราการชนะ</p>
                <p className="font-display text-3xl font-bold tabular-nums text-[#422132]">
                  {winRate}%
                </p>
              </div>
              <div>
                <p className="text-sm text-[#90687a] mb-1">สถิติชนะต่อเนื่องสูงสุด</p>
                <p className="font-display text-3xl font-bold tabular-nums text-[#422132]">
                  {stats.bestStreak}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#f0d7e2] bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-[#90687a]">
          <span className="font-display font-semibold text-[#e04f8b]">Guessy</span>
          <span>เกมทายตัวเลข 1–100 · ไม่ต้องสมัครสมาชิก</span>
        </div>
      </footer>
    </div>
  );
}
