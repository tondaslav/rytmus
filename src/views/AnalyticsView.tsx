import { useMemo, useState, type FormEvent } from 'react';
import { Scale, Trash2 } from 'lucide-react';
import {
  ExerciseProgressChart,
  MacroBalanceChart,
  MovementMixChart,
  RecoveryChart,
  WeightTrendChart,
} from '../components/Charts';
import { computeWeightSeries } from '../lib/czechNutrition';
import { formatCzechShortDate, formatNumberCs, getLastNDates } from '../lib/dates';
import type { BodyMetric, DailyLog, MealEntry, UserProfile, WorkoutEntry } from '../lib/types';

interface AnalyticsViewProps {
  date: string;
  profile: UserProfile;
  dailyLogs: DailyLog[];
  meals: MealEntry[];
  workouts: WorkoutEntry[];
  bodyMetrics: BodyMetric[];
  onSaveMetric: (metric: Omit<BodyMetric, 'updatedAt'>) => void;
  onDeleteMetric: (date: string) => void;
  onNotify: (msg: string) => void;
}

export function AnalyticsView({
  date,
  profile,
  dailyLogs,
  meals,
  workouts,
  bodyMetrics,
  onSaveMetric,
  onDeleteMetric,
  onNotify,
}: AnalyticsViewProps) {
  const [rangeDays, setRangeDays] = useState<14 | 30>(14);
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [fat, setFat] = useState('');

  const dates = useMemo(() => getLastNDates(date, rangeDays), [date, rangeDays]);
  const dateSet = useMemo(() => new Set(dates), [dates]);

  const weightSeries = useMemo(() => computeWeightSeries(dates, bodyMetrics), [dates, bodyMetrics]);
  const validAvg = weightSeries.map((p) => p.rollingAvg7d).filter((v): v is number => v !== null);
  const currentAvgWeight = validAvg.length ? validAvg[validAvg.length - 1] : null;
  const weightDelta = validAvg.length >= 2 ? Math.round((validAvg[validAvg.length - 1] - validAvg[0]) * 10) / 10 : null;

  const avgProtein = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const m of meals) {
      if (!dateSet.has(m.date)) continue;
      byDay.set(m.date, (byDay.get(m.date) ?? 0) + m.proteinG);
    }
    const vals = Array.from(byDay.values());
    return vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : 0;
  }, [meals, dateSet]);

  const totalWorkoutMin = workouts.filter((w) => dateSet.has(w.date)).reduce((s, w) => s + w.durationMin, 0);
  const avgSleep = useMemo(() => {
    const vals = dailyLogs
      .filter((l) => dateSet.has(l.date) && typeof l.sleepHours === 'number')
      .map((l) => l.sleepHours as number);
    return vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : null;
  }, [dailyLogs, dateSet]);

  const sortedMetrics = useMemo(
    () => [...bodyMetrics].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12),
    [bodyMetrics]
  );

  function handleSaveMetric(e: FormEvent) {
    e.preventDefault();
    const wVal = Number(weight.replace(',', '.'));
    if (!Number.isFinite(wVal) || wVal < 30 || wVal > 250) {
      onNotify('Zadej platnou váhu (30–250 kg).');
      return;
    }
    const waistVal = waist.trim() ? Number(waist.replace(',', '.')) : undefined;
    const fatVal = fat.trim() ? Number(fat.replace(',', '.')) : undefined;
    onSaveMetric({
      date,
      weightKg: Math.round(wVal * 10) / 10,
      waistCm: waistVal && Number.isFinite(waistVal) ? Math.round(waistVal * 10) / 10 : undefined,
      bodyFatPct: fatVal && Number.isFinite(fatVal) ? Math.round(fatVal * 10) / 10 : undefined,
    });
    setWeight('');
    setWaist('');
    setFat('');
    onNotify('Měření uloženo.');
  }

  return (
    <div className="stack">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <p className="muted" style={{ fontSize: '0.9rem' }}>
          Dlouhodobý trend říká mnohem víc než jedno číslo z jednoho dne.
        </p>
        <div className="segmented" style={{ width: 'auto' }} role="group" aria-label="Časové období">
          <button type="button" aria-pressed={rangeDays === 14} onClick={() => setRangeDays(14)}>
            14 dní
          </button>
          <button type="button" aria-pressed={rangeDays === 30} onClick={() => setRangeDays(30)}>
            30 dní
          </button>
        </div>
      </div>

      <div className="kpi-strip">
        <div className="kpi-tile">
          <span className="kpi-label">7d průměr váhy</span>
          <span className="kpi-value">
            {currentAvgWeight !== null ? `${formatNumberCs(currentAvgWeight, 1)} kg` : '—'}
          </span>
          <span className="kpi-meta">
            {weightDelta !== null ? `změna ${weightDelta > 0 ? '+' : ''}${formatNumberCs(weightDelta, 1)} kg` : 'doplň vážení'}
          </span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Ø bílkovin</span>
          <span className="kpi-value">{avgProtein > 0 ? `${avgProtein} g` : '—'}</span>
          <span className="kpi-meta">cíl {profile.proteinTargetG} g</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Pohyb celkem</span>
          <span className="kpi-value">{totalWorkoutMin} min</span>
          <span className="kpi-meta">za {rangeDays} dní</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Ø spánku</span>
          <span className="kpi-value">{avgSleep !== null ? `${formatNumberCs(avgSleep, 1)} h` : '—'}</span>
          <span className="kpi-meta">cíl {String(profile.sleepTargetHours).replace('.', ',')} h</span>
        </div>
      </div>

      <div className="analytics-grid">
        <WeightTrendChart dates={dates} metrics={bodyMetrics} />
        <MacroBalanceChart dates={dates} meals={meals} profile={profile} />
        <MovementMixChart dates={dates} workouts={workouts} dailyLogs={dailyLogs} />
        <RecoveryChart dates={dates} dailyLogs={dailyLogs} profile={profile} />
      </div>

      <ExerciseProgressChart workouts={workouts} />

      <section className="card">
        <div className="card-head">
          <div className="card-head-title">
            <span className="card-icon">
              <Scale size={16} />
            </span>
            <h2>Tělesná váha a míry</h2>
          </div>
          <span className="muted" style={{ fontSize: '0.8rem' }}>
            Datum záznamu: {formatCzechShortDate(date)}
          </span>
        </div>

        <form className="form-grid-4" onSubmit={handleSaveMetric} style={{ alignItems: 'end' }}>
          <div className="field">
            <label htmlFor="bm-weight">Váha (kg)</label>
            <input id="bm-weight" type="number" step="0.1" min={30} max={250} required placeholder="80.6" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="bm-waist">Pas (cm)</label>
            <input id="bm-waist" type="number" step="0.5" min={40} max={180} placeholder="84" value={waist} onChange={(e) => setWaist(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="bm-fat">Tuk (%)</label>
            <input id="bm-fat" type="number" step="0.1" min={3} max={60} placeholder="15" value={fat} onChange={(e) => setFat(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ minHeight: '48px' }}>
            Uložit měření
          </button>
        </form>

        {sortedMetrics.length > 0 && (
          <div className="list-clean">
            {sortedMetrics.map((m) => (
              <div className="list-row" key={m.date}>
                <div className="list-row-main">
                  <span className="list-row-title mono">{formatNumberCs(m.weightKg, 1)} kg</span>
                  <span className="list-row-meta">
                    {formatCzechShortDate(m.date)}
                    {m.waistCm ? ` · pas ${formatNumberCs(m.waistCm, 1)} cm` : ''}
                    {m.bodyFatPct ? ` · tuk ${formatNumberCs(m.bodyFatPct, 1)} %` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Smazat měření z ${formatCzechShortDate(m.date)}`}
                  onClick={() => onDeleteMetric(m.date)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
