import { useMemo, useState } from 'react';
import { formatCzechShortDate, formatNumberCs } from '../lib/dates';
import { computeExerciseProgress, computeWeightSeries } from '../lib/czechNutrition';
import type { BodyMetric, DailyLog, MealEntry, UserProfile, WorkoutEntry, WorkoutType } from '../lib/types';
import { WORKOUT_TYPE_LABELS } from '../lib/types';

function niceMinMax(values: number[], pad = 0.6): [number, number] {
  if (values.length === 0) return [0, 100];
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= pad;
    max += pad;
  } else {
    const span = max - min;
    min -= span * 0.14;
    max += span * 0.14;
  }
  return [min, max];
}

export function WeightTrendChart({ dates, metrics }: { dates: string[]; metrics: BodyMetric[] }) {
  const series = useMemo(() => computeWeightSeries(dates, metrics), [dates, metrics]);
  const validWeights = series.flatMap((p) => [p.weightKg, p.rollingAvg7d].filter((v): v is number => v !== null));

  const avgValues = series.map((p) => p.rollingAvg7d).filter((v): v is number => v !== null);
  const delta =
    avgValues.length >= 2 ? Math.round((avgValues[avgValues.length - 1] - avgValues[0]) * 10) / 10 : null;

  if (validWeights.length === 0) {
    return (
      <div className="card">
        <div className="card-head">
          <h2>Váha a 7denní průměr</h2>
        </div>
        <div className="empty-state">Zatím tu není žádné vážení. Zapiš první váhu dole nebo na obrazovce Dnes.</div>
      </div>
    );
  }

  const w = 520;
  const h = 210;
  const padL = 42;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const [minY, maxY] = niceMinMax(validWeights, 1);

  const xOf = (i: number) => padL + (series.length <= 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
  const yOf = (val: number) => padT + innerH - ((val - minY) / (maxY - minY || 1)) * innerH;

  const avgPath = series
    .map((p, i) => (p.rollingAvg7d !== null ? `${xOf(i).toFixed(1)},${yOf(p.rollingAvg7d).toFixed(1)}` : null))
    .filter((v): v is string => v !== null)
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt}`)
    .join(' ');

  const ticksY = [minY, (minY + maxY) / 2, maxY];

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Váha a 7denní průměr</h2>
          <p className="muted" style={{ fontSize: '0.82rem' }}>
            Průměr vyhlazuje běžné denní výkyvy vody.
          </p>
        </div>
        {delta !== null && (
          <span className="tag accent num">
            {delta > 0 ? '+' : ''}
            {formatNumberCs(delta, 1)} kg
          </span>
        )}
      </div>

      <div className="chart-wrap">
        <svg viewBox={`0 0 ${w} ${h}`} className="chart-svg" role="img" aria-label="Graf tělesné váhy a 7denního průměru">
          {ticksY.map((t) => (
            <g key={t}>
              <line x1={padL} x2={w - padR} y1={yOf(t)} y2={yOf(t)} stroke="var(--border)" strokeDasharray="3 4" />
              <text x={padL - 8} y={yOf(t) + 4} textAnchor="end" fontSize="10" fill="var(--text-subtle)" fontFamily="var(--font-mono)">
                {t.toFixed(1)}
              </text>
            </g>
          ))}

          {avgPath && <path d={avgPath} fill="none" stroke="var(--accent)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />}

          {series.map((p, i) =>
            p.weightKg !== null ? (
              <circle key={p.date} cx={xOf(i)} cy={yOf(p.weightKg)} r="3.6" fill="var(--surface)" stroke="var(--activity)" strokeWidth="2">
                <title>{`${formatCzechShortDate(p.date)}: ${p.weightKg} kg (průměr ${p.rollingAvg7d ?? '—'} kg)`}</title>
              </circle>
            ) : null
          )}

          {series.map((p, i) =>
            i === 0 || i === Math.floor(series.length / 2) || i === series.length - 1 ? (
              <text key={`lbl-${p.date}`} x={xOf(i)} y={h - 6} textAnchor={i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle'} fontSize="10" fill="var(--text-subtle)">
                {formatCzechShortDate(p.date)}
              </text>
            ) : null
          )}
        </svg>
      </div>

      <div className="chart-legend">
        <span>
          <span className="legend-dot" style={{ background: 'var(--accent)' }} />
          7denní klouzavý průměr
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--activity)' }} />
          Denní vážení
        </span>
      </div>
    </div>
  );
}

export function MacroBalanceChart({
  dates,
  meals,
  profile,
}: {
  dates: string[];
  meals: MealEntry[];
  profile: UserProfile;
}) {
  const dayData = useMemo(() => {
    const kcalMap = new Map<string, number>();
    const protMap = new Map<string, number>();
    for (const m of meals) {
      kcalMap.set(m.date, (kcalMap.get(m.date) ?? 0) + m.kcal);
      protMap.set(m.date, (protMap.get(m.date) ?? 0) + m.proteinG);
    }
    return dates.map((date) => ({
      date,
      kcal: Math.round(kcalMap.get(date) ?? 0),
      protein: Math.round(protMap.get(date) ?? 0),
    }));
  }, [dates, meals]);

  const bandMin = Math.round(profile.kcalTarget * (1 - profile.kcalBandPct / 100));
  const bandMax = Math.round(profile.kcalTarget * (1 + profile.kcalBandPct / 100));
  const maxKcal = Math.max(bandMax * 1.15, ...dayData.map((d) => d.kcal), 1000);

  const w = 520;
  const h = 210;
  const padL = 44;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const yOf = (val: number) => padT + innerH - (val / maxKcal) * innerH;
  const barGap = 4;
  const barW = Math.max(5, (innerW - barGap * (dayData.length - 1)) / Math.max(1, dayData.length));

  const loggedDays = dayData.filter((d) => d.kcal > 0);
  const avgKcal = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.kcal, 0) / loggedDays.length) : 0;

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Energie a klidná zóna (±{profile.kcalBandPct}%)</h2>
          <p className="muted" style={{ fontSize: '0.82rem' }}>
            Zelený pás je cílové rozmezí {formatNumberCs(bandMin)} až {formatNumberCs(bandMax)} kcal.
          </p>
        </div>
        {avgKcal > 0 && <span className="tag num">Ø {formatNumberCs(avgKcal)} kcal</span>}
      </div>

      <div className="chart-wrap">
        <svg viewBox={`0 0 ${w} ${h}`} className="chart-svg" role="img" aria-label="Graf denního kalorického příjmu">
          {/* Calm optimal zone band */}
          <rect
            x={padL}
            width={innerW}
            y={yOf(bandMax)}
            height={Math.max(2, yOf(bandMin) - yOf(bandMax))}
            fill="var(--accent-soft)"
            rx="4"
          />
          <line x1={padL} x2={w - padR} y1={yOf(profile.kcalTarget)} y2={yOf(profile.kcalTarget)} stroke="var(--accent)" strokeDasharray="4 4" strokeOpacity="0.6" />

          <text x={padL - 8} y={yOf(bandMax) + 4} textAnchor="end" fontSize="10" fill="var(--text-subtle)" fontFamily="var(--font-mono)">
            {bandMax}
          </text>
          <text x={padL - 8} y={yOf(bandMin) + 4} textAnchor="end" fontSize="10" fill="var(--text-subtle)" fontFamily="var(--font-mono)">
            {bandMin}
          </text>

          {dayData.map((d, i) => {
            const x = padL + i * (barW + barGap);
            const barH = d.kcal > 0 ? Math.max(3, innerH - (yOf(d.kcal) - padT)) : 0;
            const inZone = d.kcal >= bandMin && d.kcal <= bandMax;
            const fill = inZone ? 'var(--accent)' : d.kcal > bandMax ? 'var(--amber)' : 'var(--water)';
            return (
              <g key={d.date}>
                {d.kcal > 0 ? (
                  <rect x={x} y={yOf(d.kcal)} width={barW} height={barH} rx="3" fill={fill} fillOpacity={inZone ? 0.92 : 0.72}>
                    <title>{`${formatCzechShortDate(d.date)}: ${d.kcal} kcal · ${d.protein} g bílkovin`}</title>
                  </rect>
                ) : (
                  <rect x={x} y={padT + innerH - 3} width={barW} height={3} rx="1.5" fill="var(--border)" />
                )}
              </g>
            );
          })}

          {dayData.map((d, i) =>
            i === 0 || i === Math.floor(dayData.length / 2) || i === dayData.length - 1 ? (
              <text
                key={`mlbl-${d.date}`}
                x={padL + i * (barW + barGap) + barW / 2}
                y={h - 6}
                textAnchor={i === 0 ? 'start' : i === dayData.length - 1 ? 'end' : 'middle'}
                fontSize="10"
                fill="var(--text-subtle)"
              >
                {formatCzechShortDate(d.date)}
              </text>
            ) : null
          )}
        </svg>
      </div>

      <div className="chart-legend">
        <span>
          <span className="legend-dot" style={{ background: 'var(--accent)' }} />
          V klidné zóně
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--water)' }} />
          Pod pásmem
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--amber)' }} />
          Nad pásmem
        </span>
      </div>
    </div>
  );
}

export function MovementMixChart({
  dates,
  workouts,
  dailyLogs,
}: {
  dates: string[];
  workouts: WorkoutEntry[];
  dailyLogs: DailyLog[];
}) {
  const dateSet = useMemo(() => new Set(dates), [dates]);
  const filteredWorkouts = useMemo(() => workouts.filter((w) => dateSet.has(w.date)), [workouts, dateSet]);

  const byType: Record<WorkoutType, { minutes: number; count: number; color: string }> = {
    strength: { minutes: 0, count: 0, color: 'var(--accent)' },
    sport: { minutes: 0, count: 0, color: 'var(--activity)' },
    cardio: { minutes: 0, count: 0, color: 'var(--water)' },
    mobility: { minutes: 0, count: 0, color: 'var(--amber)' },
  };
  for (const w of filteredWorkouts) {
    byType[w.type].minutes += w.durationMin;
    byType[w.type].count += 1;
  }
  const totalMin = Object.values(byType).reduce((s, v) => s + v.minutes, 0);

  const stepsSum = dailyLogs.filter((l) => dateSet.has(l.date)).reduce((s, l) => s + l.steps, 0);
  const stepsDays = dailyLogs.filter((l) => dateSet.has(l.date) && l.steps > 0).length;
  const avgSteps = stepsDays ? Math.round(stepsSum / stepsDays) : 0;

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Rozložení pohybu</h2>
          <p className="muted" style={{ fontSize: '0.82rem' }}>
            {filteredWorkouts.length} aktivit · Ø {formatNumberCs(avgSteps)} kroků / den
          </p>
        </div>
        <span className="tag activity num">{totalMin} min</span>
      </div>

      {totalMin === 0 ? (
        <div className="empty-state">Za zvolené období zatím není žádný zapsaný trénink ani sport.</div>
      ) : (
        <>
          <div style={{ display: 'flex', height: '16px', borderRadius: '999px', overflow: 'hidden', background: 'var(--surface-alt)' }}>
            {(Object.keys(byType) as WorkoutType[]).map((type) => {
              const pct = (byType[type].minutes / totalMin) * 100;
              if (pct <= 0) return null;
              return (
                <div
                  key={type}
                  style={{ width: `${pct}%`, background: byType[type].color }}
                  title={`${WORKOUT_TYPE_LABELS[type]}: ${byType[type].minutes} min`}
                />
              );
            })}
          </div>

          <div className="list-clean">
            {(Object.keys(byType) as WorkoutType[]).map((type) => {
              const info = byType[type];
              const pct = totalMin > 0 ? Math.round((info.minutes / totalMin) * 100) : 0;
              return (
                <div className="list-row" key={type} style={{ paddingBlock: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="legend-dot" style={{ background: info.color, margin: 0 }} />
                    <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{WORKOUT_TYPE_LABELS[type]}</span>
                  </div>
                  <span className="mono muted" style={{ fontSize: '0.84rem' }}>
                    {info.count}× · {info.minutes} min ({pct} %)
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function ExerciseProgressChart({ workouts }: { workouts: WorkoutEntry[] }) {
  const exerciseNames = useMemo(() => {
    const names = new Set<string>();
    for (const w of workouts) {
      for (const ex of w.exercises ?? []) {
        if (ex.name.trim() && ex.sets.some((s) => s.weightKg > 0)) {
          names.add(ex.name.trim());
        }
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'cs'));
  }, [workouts]);

  const [selected, setSelected] = useState<string>('');
  const activeName = exerciseNames.includes(selected) ? selected : exerciseNames[0] ?? '';
  const points = useMemo(() => computeExerciseProgress(workouts, activeName), [workouts, activeName]);

  if (exerciseNames.length === 0) {
    return (
      <div className="card">
        <div className="card-head">
          <h2>Silový progres</h2>
        </div>
        <div className="empty-state">Po zapsání posilovny s váhami zde uvidíš postupný růst maximální váhy a odhadu 1RM.</div>
      </div>
    );
  }

  const w = 520;
  const h = 195;
  const padL = 42;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const [minY, maxY] = niceMinMax(points.flatMap((p) => [p.maxWeightKg, p.estimated1RmKg]), 5);

  const xOf = (i: number) => padL + (points.length <= 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const yOf = (val: number) => padT + innerH - ((val - minY) / (maxY - minY || 1)) * innerH;

  const lineMax = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(p.maxWeightKg).toFixed(1)}`).join(' ');
  const line1Rm = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(p.estimated1RmKg).toFixed(1)}`).join(' ');
  const latest = points[points.length - 1];

  return (
    <div className="card">
      <div className="card-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h2>Silový progres</h2>
          {latest && (
            <p className="muted" style={{ fontSize: '0.82rem' }}>
              Naposledy: {latest.bestSetLabel} · odhad 1RM {formatNumberCs(latest.estimated1RmKg, 1)} kg
            </p>
          )}
        </div>
        <select
          aria-label="Vybrat cvik"
          value={activeName}
          onChange={(e) => setSelected(e.target.value)}
          style={{ width: 'auto', minWidth: '170px', minHeight: '38px', fontSize: '0.86rem' }}
        >
          {exerciseNames.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <div className="chart-wrap">
        <svg viewBox={`0 0 ${w} ${h}`} className="chart-svg" role="img" aria-label={`Progres cviku ${activeName}`}>
          {[minY, (minY + maxY) / 2, maxY].map((t) => (
            <g key={t}>
              <line x1={padL} x2={w - padR} y1={yOf(t)} y2={yOf(t)} stroke="var(--border)" strokeDasharray="3 4" />
              <text x={padL - 8} y={yOf(t) + 4} textAnchor="end" fontSize="10" fill="var(--text-subtle)" fontFamily="var(--font-mono)">
                {Math.round(t)}
              </text>
            </g>
          ))}

          {points.length > 1 && <path d={line1Rm} fill="none" stroke="var(--activity)" strokeWidth="2.2" strokeDasharray="5 4" />}
          {points.length > 1 && <path d={lineMax} fill="none" stroke="var(--accent)" strokeWidth="2.8" strokeLinecap="round" />}

          {points.map((p, i) => (
            <circle key={`${p.date}-${i}`} cx={xOf(i)} cy={yOf(p.maxWeightKg)} r="4" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.2">
              <title>{`${formatCzechShortDate(p.date)}: ${p.bestSetLabel} (1RM ~${p.estimated1RmKg} kg)`}</title>
            </circle>
          ))}

          {points.map((p, i) =>
            i === 0 || i === points.length - 1 ? (
              <text key={`exl-${p.date}-${i}`} x={xOf(i)} y={h - 6} textAnchor={i === 0 ? 'start' : 'end'} fontSize="10" fill="var(--text-subtle)">
                {formatCzechShortDate(p.date)}
              </text>
            ) : null
          )}
        </svg>
      </div>

      <div className="chart-legend">
        <span>
          <span className="legend-dot" style={{ background: 'var(--accent)' }} />
          Max. zvednutá váha (kg)
        </span>
        <span>
          <span className="legend-dot" style={{ background: 'var(--activity)' }} />
          Odhad 1RM (kg)
        </span>
      </div>
    </div>
  );
}

export function RecoveryChart({
  dates,
  dailyLogs,
  profile,
}: {
  dates: string[];
  dailyLogs: DailyLog[];
  profile: UserProfile;
}) {
  const byDate = useMemo(() => new Map(dailyLogs.map((l) => [l.date, l])), [dailyLogs]);
  const activeCount = profile.habits.filter((h) => h.active).length;

  const points = dates.map((d) => {
    const l = byDate.get(d);
    return {
      date: d,
      sleep: l?.sleepHours ?? null,
      energy: l?.energy ?? null,
      habitPct: activeCount > 0 && l ? Math.round((l.completedHabitIds.filter((id) => profile.habits.some((h) => h.id === id && h.active)).length / activeCount) * 100) : 0,
    };
  });

  const sleepVals = points.map((p) => p.sleep).filter((v): v is number => v !== null);
  const avgSleep = sleepVals.length ? Math.round((sleepVals.reduce((s, v) => s + v, 0) / sleepVals.length) * 10) / 10 : null;
  const maxSleep = Math.max(9.5, profile.sleepTargetHours + 1, ...sleepVals);

  const w = 520;
  const h = 190;
  const padL = 36;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const gap = 4;
  const barW = Math.max(5, (innerW - gap * (points.length - 1)) / Math.max(1, points.length));
  const ySleep = (v: number) => padT + innerH - (v / maxSleep) * innerH;

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Spánek a návyky</h2>
          <p className="muted" style={{ fontSize: '0.82rem' }}>
            Cíl spánku: {String(profile.sleepTargetHours).replace('.', ',')} h
          </p>
        </div>
        {avgSleep !== null && <span className="tag water num">Ø {formatNumberCs(avgSleep, 1)} h</span>}
      </div>

      <div className="chart-wrap">
        <svg viewBox={`0 0 ${w} ${h}`} className="chart-svg" role="img" aria-label="Graf délky spánku">
          <line x1={padL} x2={w - padR} y1={ySleep(profile.sleepTargetHours)} y2={ySleep(profile.sleepTargetHours)} stroke="var(--water)" strokeDasharray="4 4" strokeOpacity="0.65" />
          <text x={padL - 6} y={ySleep(profile.sleepTargetHours) + 4} textAnchor="end" fontSize="10" fill="var(--text-subtle)" fontFamily="var(--font-mono)">
            {profile.sleepTargetHours}h
          </text>

          {points.map((p, i) => {
            const x = padL + i * (barW + gap);
            if (p.sleep === null) {
              return <rect key={p.date} x={x} y={padT + innerH - 3} width={barW} height={3} rx="1.5" fill="var(--border)" />;
            }
            const barH = Math.max(4, innerH - (ySleep(p.sleep) - padT));
            return (
              <rect
                key={p.date}
                x={x}
                y={ySleep(p.sleep)}
                width={barW}
                height={barH}
                rx="3"
                fill={p.sleep >= profile.sleepTargetHours - 0.3 ? 'var(--water)' : 'var(--amber)'}
                fillOpacity="0.82"
              >
                <title>{`${formatCzechShortDate(p.date)}: ${p.sleep} h spánku · energie ${p.energy ?? '—'}/5 · návyky ${p.habitPct} %`}</title>
              </rect>
            );
          })}

          {points.map((p, i) =>
            i === 0 || i === Math.floor(points.length / 2) || i === points.length - 1 ? (
              <text key={`sl-${p.date}`} x={padL + i * (barW + gap) + barW / 2} y={h - 6} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} fontSize="10" fill="var(--text-subtle)">
                {formatCzechShortDate(p.date)}
              </text>
            ) : null
          )}
        </svg>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        <span className="kpi-label">Plnění denních návyků (posledních {points.length} dní)</span>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`, gap: '3px' }}>
          {points.map((p) => (
            <div
              key={`hb-${p.date}`}
              title={`${formatCzechShortDate(p.date)}: ${p.habitPct} % návyků`}
              style={{
                height: '12px',
                borderRadius: '3px',
                background: p.habitPct === 0 ? 'var(--surface-alt)' : 'var(--accent)',
                opacity: p.habitPct === 0 ? 1 : Math.max(0.25, p.habitPct / 100),
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
