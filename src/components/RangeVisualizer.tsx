import { MAX_NUMBER, MIN_NUMBER, type GuessEntry, type GameStatus } from '../game/engine';

interface RangeVisualizerProps {
  minBound: number;
  maxBound: number;
  guesses: GuessEntry[];
  status: GameStatus;
  secretNumber: number;
}

export function RangeVisualizer({
  minBound,
  maxBound,
  guesses,
  status,
  secretNumber,
}: RangeVisualizerProps) {
  const span = MAX_NUMBER - MIN_NUMBER;
  const toPercent = (value: number) => ((value - MIN_NUMBER) / span) * 100;

  const leftPct = toPercent(minBound);
  const widthPct = Math.max(2, toPercent(maxBound) - leftPct);

  return (
    <div className="pt-5 border-t border-[#f0d7e2]">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <span className="text-sm font-semibold text-[#422132]">
          ช่วงตัวเลขที่เป็นไปได้
        </span>
        <span className="text-sm font-semibold tabular-nums text-[#e04f8b] font-display">
          {status === 'WON'
            ? `คำตอบ: ${secretNumber}`
            : minBound === maxBound
              ? `${minBound}`
              : `${minBound} – ${maxBound}`}
        </span>
      </div>

      <div className="relative h-8 flex items-center" role="img" aria-label={`ช่วงคำตอบที่เหลือคือ ${minBound} ถึง ${maxBound}`}>
        {/* Full track 1-100 */}
        <div className="w-full h-2.5 rounded-full bg-[#ffeff5] overflow-hidden relative">
          {/* Active remaining range */}
          <div
            className="absolute top-0 bottom-0 rounded-full transition-all duration-300 ease-out"
            style={{
              left: `${leftPct}%`,
              width: `${widthPct}%`,
              backgroundColor: status === 'WON' ? '#16a34a' : '#f472b6',
            }}
          />
        </div>

        {/* Previous guess markers */}
        {guesses.map((entry) => {
          const pct = toPercent(entry.value);
          const colorClass =
            entry.outcome === 'CORRECT'
              ? 'bg-emerald-600 border-white scale-125'
              : entry.outcome === 'TOO_LOW'
                ? 'bg-sky-500 border-white'
                : 'bg-rose-500 border-white';
          return (
            <div
              key={`${entry.attempt}-${entry.value}`}
              className="absolute -translate-x-1/2 top-1/2 -translate-y-1/2 group"
              style={{ left: `${pct}%` }}
              title={`#${entry.attempt}: ${entry.value} (${
                entry.outcome === 'CORRECT'
                  ? 'Correct'
                  : entry.outcome === 'TOO_LOW'
                    ? 'Too Low'
                    : 'Too High'
              })`}
            >
              <span className={`block w-3.5 h-3.5 rounded-full border-2 shadow-xs transition-transform ${colorClass}`} />
            </div>
          );
        })}

        {/* Reveal secret on loss */}
        {status === 'LOST' && (
          <div
            className="absolute -translate-x-1/2 top-1/2 -translate-y-1/2"
            style={{ left: `${toPercent(secretNumber)}%` }}
            title={`คำตอบ: ${secretNumber}`}
          >
            <span className="block w-4 h-4 rounded-full bg-[#422132] border-2 border-white shadow-sm" />
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-[#90687a] tabular-nums mt-1">
        <span>1</span>
        <span>25</span>
        <span>50</span>
        <span>75</span>
        <span>100</span>
      </div>
    </div>
  );
}
