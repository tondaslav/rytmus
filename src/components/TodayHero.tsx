import { Check, ChevronLeft, ChevronRight, Droplets, Moon, Plus, Sun } from 'lucide-react';
import { formatNumberCs, getCurrentHourMinute } from '../lib/dates';

interface TodayHeroProps {
  dateLabel: string;
  dateShort: string;
  isToday: boolean;
  onPrevDay: () => void;
  onNextDay: () => void;
  renderedDark: boolean;
  onQuickToggleTheme: () => void;
  kcal: number;
  effectiveTarget: number;
  bandMin: number;
  bandMax: number;
  sportBonus: number;
  inZone: boolean;
  proteinG: number;
  proteinTargetG: number;
  workoutMin: number;
  steps: number;
  stepsTarget: number;
  waterMl: number;
  waterTargetMl: number;
  caffeineCups: number;
  doneHabits: number;
  totalHabits: number;
  onAddWater250: () => void;
  onJumpToHabits: () => void;
  onJumpToNutrition: () => void;
}

function getPhaseLabel(hour: number): string {
  if (hour < 5) return 'Noc';
  if (hour < 10) return 'Ráno';
  if (hour < 12) return 'Dopoledne';
  if (hour < 17) return 'Odpoledne';
  if (hour < 21) return 'Večer';
  return 'Noc';
}

// Quadratic Bezier point along the circadian sky arc (06:00 -> 22:00)
function pointOnArc(t: number): { x: number; y: number } {
  const x0 = 56;
  const y0 = 122;
  const cx = 300;
  const cy = 18;
  const x1 = 544;
  const y1 = 122;
  const mt = 1 - t;
  return {
    x: mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
    y: mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
  };
}

const STARS = [
  { cx: 52, cy: 38, r: 1.2, o: 0.7 },
  { cx: 98, cy: 22, r: 0.9, o: 0.5 },
  { cx: 146, cy: 62, r: 1.1, o: 0.45 },
  { cx: 212, cy: 26, r: 1.3, o: 0.65 },
  { cx: 288, cy: 18, r: 0.8, o: 0.45 },
  { cx: 356, cy: 30, r: 1.2, o: 0.6 },
  { cx: 422, cy: 20, r: 0.9, o: 0.5 },
  { cx: 484, cy: 48, r: 1.4, o: 0.75 },
  { cx: 538, cy: 28, r: 1.0, o: 0.55 },
  { cx: 572, cy: 68, r: 0.9, o: 0.4 },
  { cx: 74, cy: 88, r: 0.8, o: 0.35 },
  { cx: 516, cy: 96, r: 1.0, o: 0.45 },
  { cx: 244, cy: 52, r: 0.8, o: 0.35 },
  { cx: 398, cy: 58, r: 1.1, o: 0.45 },
];

export function TodayHero({
  dateLabel,
  dateShort,
  isToday,
  onPrevDay,
  onNextDay,
  renderedDark,
  onQuickToggleTheme,
  kcal,
  effectiveTarget,
  bandMin,
  bandMax,
  sportBonus,
  inZone,
  proteinG,
  proteinTargetG,
  workoutMin,
  steps,
  stepsTarget,
  waterMl,
  waterTargetMl,
  caffeineCups,
  doneHabits,
  totalHabits,
  onAddWater250,
  onJumpToHabits,
  onJumpToNutrition,
}: TodayHeroProps) {
  const { hour, minute, text: timeText } = getCurrentHourMinute();
  const phaseLabel = getPhaseLabel(hour);
  const dayProgress = Math.max(0.06, Math.min(0.94, (hour + minute / 60 - 6) / 16));
  const beacon = pointOnArc(dayProgress);

  const isOver = kcal > bandMax;
  const isEmpty = kcal === 0;
  const tone: 'neutral' | 'zone' | 'over' = isOver ? 'over' : inZone ? 'zone' : 'neutral';

  const statusText = isEmpty
    ? 'Nový den'
    : inZone
      ? 'Klidná zóna'
      : kcal < bandMin
        ? 'Ještě prostor'
        : 'Mírně nad';

  const remaining = effectiveTarget - kcal;
  const eyebrow = isEmpty
    ? 'Denní prostor'
    : kcal <= effectiveTarget
      ? 'Zbývá do cíle'
      : inZone
        ? 'V klidné zóně'
        : 'Nad klidnou zónou';

  const heroNumber =
    kcal <= effectiveTarget ? formatNumberCs(Math.max(0, remaining)) : `+${formatNumberCs(kcal - effectiveTarget)}`;

  const meterMax = Math.max(bandMax * 1.18, kcal * 1.05, 1000);
  const fillPct = Math.min(100, (kcal / meterMax) * 100);
  const bandStartPct = Math.max(0, Math.min(96, (bandMin / meterMax) * 100));
  const bandWidthPct = Math.max(6, Math.min(100 - bandStartPct, ((bandMax - bandMin) / meterMax) * 100));

  const habitSegments = Math.min(Math.max(totalHabits, 1), 8);
  const filledSegments =
    totalHabits > 0 ? Math.round((doneHabits / totalHabits) * habitSegments) : 0;

  return (
    <section className={`today-hero-stage tone-${tone}`} aria-label={`Denní přehled: ${dateLabel}`}>
      {/* Full-bleed atmospheric sky + curved circadian horizon dome */}
      <div className="today-hero-backdrop" aria-hidden="true">
        <div className="hero-sky-wash" />
        <svg
          className="circadian-stars"
          viewBox="0 0 600 180"
          preserveAspectRatio="xMidYMin slice"
        >
          {STARS.map((s, idx) => (
            <circle key={idx} cx={s.cx} cy={s.cy} r={s.r} fill="#e6f2ff" opacity={s.o} />
          ))}
        </svg>

        <svg
          className="circadian-dome"
          viewBox="0 0 600 320"
          preserveAspectRatio="xMidYMin slice"
        >
          <defs>
            <linearGradient id="rytmus-dome-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--horizon-dome-top)" />
              <stop offset="55%" stopColor="var(--horizon-dome-bottom)" />
              <stop offset="100%" stopColor="var(--bg)" />
            </linearGradient>
            <radialGradient id="rytmus-rim-glow" cx="50%" cy="28%" r="58%">
              <stop
                offset="0%"
                stopColor={
                  tone === 'over'
                    ? 'var(--amber)'
                    : tone === 'zone'
                      ? 'var(--accent)'
                      : 'var(--water)'
                }
                stopOpacity={renderedDark ? '0.52' : '0.32'}
              />
              <stop offset="65%" stopColor="var(--horizon-glow)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>
            <filter id="rytmus-soft-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="16" />
            </filter>
          </defs>

          {/* Ambient atmospheric halo behind horizon crest */}
          <ellipse
            cx="300"
            cy="118"
            rx="280"
            ry="64"
            fill="url(#rytmus-rim-glow)"
            filter="url(#rytmus-soft-blur)"
          />

          {/* Curved planetary / circadian horizon dome */}
          <path
            d="M -60 156 Q 300 46 660 156 L 660 340 L -60 340 Z"
            fill="url(#rytmus-dome-fill)"
          />

          {/* Luminous rim crest line */}
          <path
            d="M -60 156 Q 300 46 660 156"
            fill="none"
            stroke={
              tone === 'over'
                ? 'var(--amber)'
                : tone === 'zone'
                  ? 'var(--accent)'
                  : 'var(--horizon-rim)'
            }
            strokeWidth="2"
            strokeOpacity={renderedDark ? '0.78' : '0.95'}
          />

          {/* Dashed circadian trajectory arc (06:00 -> 22:00) */}
          <path
            d="M 56 122 Q 300 18 544 122"
            fill="none"
            stroke="currentColor"
            strokeOpacity={renderedDark ? '0.36' : '0.28'}
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />

          {/* Anchor tick markers at morning & evening */}
          <circle cx="56" cy="122" r="3" fill="currentColor" fillOpacity="0.4" />
          <circle cx="544" cy="122" r="3" fill="currentColor" fillOpacity="0.4" />

          {/* Current time-of-day glowing rhythm beacon */}
          <circle
            className="hero-beacon-pulse"
            cx={beacon.x}
            cy={beacon.y}
            r="15"
            fill={tone === 'over' ? 'var(--amber)' : 'var(--accent)'}
            fillOpacity="0.28"
          />
          <circle
            cx={beacon.x}
            cy={beacon.y}
            r="6"
            fill={tone === 'over' ? 'var(--amber)' : 'var(--accent)'}
            stroke={renderedDark ? '#0b172b' : '#ffffff'}
            strokeWidth="2.2"
          />
        </svg>
      </div>

      {/* Foreground layered content */}
      <div className="today-hero-inner">
        {/* Top floating glass chrome */}
        <div className="hero-top-chrome">
          <button
            type="button"
            className="hero-glass-btn"
            aria-label="Předchozí den"
            onClick={onPrevDay}
          >
            <ChevronLeft size={18} />
          </button>

          <div className="hero-status-pill" aria-live="polite">
            <span className={`hero-status-dot tone-${tone}`} aria-hidden="true" />
            <span className="hero-status-text">{statusText}</span>
            <span className="hero-status-sep" aria-hidden="true" />
            <span className="hero-status-date">{isToday ? 'Dnes' : dateShort}</span>
          </div>

          <div className="hero-chrome-right">
            <button
              type="button"
              className="hero-glass-btn"
              aria-label="Následující den"
              onClick={onNextDay}
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              className="hero-glass-btn"
              aria-label={renderedDark ? 'Přepnout na světlý režim' : 'Přepnout na tmavý režim'}
              title={renderedDark ? 'Denní režim' : 'Noční režim'}
              onClick={onQuickToggleTheme}
            >
              {renderedDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>

        {/* Visual hierarchy: the ONE primary number */}
        <div className="hero-metric-block">
          <p className="hero-eyebrow">{eyebrow}</p>
          <div className="hero-number num">
            {heroNumber}
            <span className="hero-unit"> kcal</span>
          </div>
          <p className="hero-subline">
            Pásmo {formatNumberCs(bandMin)}–{formatNumberCs(bandMax)} kcal
            {sportBonus > 0 ? ` · +${formatNumberCs(sportBonus)} za pohyb` : ''}
          </p>
        </div>

        {/* Clean horizon viewing band with floating circadian time badge */}
        <div className="hero-horizon-band">
          <span className="hero-phase-pill mono">
            <span className="hero-phase-dot" aria-hidden="true" />
            {phaseLabel} · {timeText}
          </span>
        </div>

        {/* Primary layered frosted-glass summary sheet (overlapping lower horizon) */}
        <div className="hero-glass-sheet">
          <button
            type="button"
            className="hero-route-row"
            onClick={onJumpToNutrition}
            aria-label={`Snědeno ${formatNumberCs(kcal)} z ${formatNumberCs(effectiveTarget)} kcal. Přejít na stravu.`}
          >
            <div className="hero-endpoint">
              <span className="hero-endpoint-value num">{formatNumberCs(kcal)}</span>
              <span className="hero-endpoint-label">Snědeno dnes</span>
            </div>

            <div className="hero-route-track" aria-hidden="true">
              <div className="hero-track-rail">
                <div
                  className="hero-track-zone"
                  style={{ left: `${bandStartPct}%`, width: `${bandWidthPct}%` }}
                />
                <div
                  className={`hero-track-fill tone-${tone}`}
                  style={{ width: `${fillPct}%` }}
                />
                <span
                  className={`hero-track-node tone-${tone}`}
                  style={{ left: `${Math.min(98, Math.max(2, fillPct))}%` }}
                />
              </div>
              <span className="hero-track-caption mono">
                {effectiveTarget > 0 ? `${Math.round((kcal / effectiveTarget) * 100)} %` : '0 %'}
              </span>
            </div>

            <div className="hero-endpoint align-end">
              <span className="hero-endpoint-value num">{formatNumberCs(effectiveTarget)}</span>
              <span className="hero-endpoint-label">Denní cíl kcal</span>
            </div>
          </button>

          <div className="hero-glass-divider" />

          <div className="hero-tri-metrics">
            <div className="hero-tri-item">
              <span className="hero-tri-label">Bílkoviny</span>
              <span className="hero-tri-value num">{proteinG} g</span>
              <span className="hero-tri-denom num">cíl {proteinTargetG} g</span>
            </div>

            <div className="hero-tri-item">
              <span className="hero-tri-label">Pohyb</span>
              <span className="hero-tri-value num">
                {workoutMin > 0 ? `${workoutMin} min` : formatNumberCs(steps)}
              </span>
              <span className="hero-tri-denom num">
                {workoutMin > 0
                  ? `${formatNumberCs(steps)} kroků`
                  : `cíl ${formatNumberCs(stepsTarget)}`}
              </span>
            </div>

            <div className="hero-tri-item">
              <span className="hero-tri-label">Voda</span>
              <span className="hero-tri-value num">
                {(waterMl / 1000).toFixed(2).replace('.', ',')} l
              </span>
              <span className="hero-tri-denom num">
                cíl {(waterTargetMl / 1000).toFixed(1).replace('.', ',')} l
              </span>
            </div>
          </div>
        </div>

        {/* Paired half-width glass quick-tiles (Seat / Belt equivalent) */}
        <div className="hero-pair-tiles">
          <div className="hero-mini-tile">
            <div className="hero-mini-head">
              <span className="hero-mini-icon water" aria-hidden="true">
                <Droplets size={16} />
              </span>
              <div className="hero-mini-copy">
                <span className="hero-mini-label">Pitný režim</span>
                <span className="hero-mini-value num">
                  {(waterMl / 1000).toFixed(2).replace('.', ',')} l
                </span>
              </div>
            </div>
            <div className="hero-mini-footer">
              <span className="hero-mini-sub num">Káva {caffeineCups}×</span>
              <button
                type="button"
                className="hero-mini-action"
                onClick={onAddWater250}
                aria-label="Přidat 250 ml vody"
              >
                <Plus size={14} /> 250 ml
              </button>
            </div>
          </div>

          <button
            type="button"
            className="hero-mini-tile is-interactive"
            onClick={onJumpToHabits}
            aria-label={`Návyky ${doneHabits} z ${totalHabits}. Přejít na checklist.`}
          >
            <div className="hero-mini-head">
              <span className="hero-mini-icon accent" aria-hidden="true">
                <Check size={16} />
              </span>
              <div className="hero-mini-copy">
                <span className="hero-mini-label">Návyky</span>
                <span className="hero-mini-value num">
                  {doneHabits} / {totalHabits}
                </span>
              </div>
            </div>
            <div className="hero-mini-stack">
              <span className="hero-mini-sub num">
                {totalHabits > 0 ? `${Math.round((doneHabits / totalHabits) * 100)} % splněno` : 'Bez návyků'}
              </span>
              <div className="hero-habit-bars" aria-hidden="true">
                {Array.from({ length: habitSegments }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`hero-habit-seg ${idx < filledSegments ? 'is-done' : ''}`}
                  />
                ))}
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
