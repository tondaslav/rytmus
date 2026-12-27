import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Activity,
  Camera,
  Check,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Moon,
  Plus,
  RefreshCw,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { MealPreviewBox, applyUnmatchedPreset, type UnmatchedOverride } from '../components/MealPreviewBox';
import { analyzeMealText, generateDailyCoachInsight, getSavedGeminiKey } from '../lib/aiClient';
import { computeWeightSeries, parseCzechMealText, scaleParsedMeal } from '../lib/czechNutrition';
import { formatNumberCs, getCurrentHourMinute, getLastNDates, suggestMealSlotNow } from '../lib/dates';
import type {
  AiInsight,
  BodyMetric,
  DailyLog,
  FavoriteMeal,
  MealEntry,
  MealSlot,
  NavTab,
  UserProfile,
  WidgetId,
  WorkoutEntry,
  WorkoutType,
} from '../lib/types';
import { MEAL_SLOT_LABELS, WORKOUT_TYPE_LABELS } from '../lib/types';

interface TodayViewProps {
  date: string;
  profile: UserProfile;
  todayLog: DailyLog;
  todayMeals: MealEntry[];
  todayWorkouts: WorkoutEntry[];
  allDailyLogs: DailyLog[];
  favoriteMeals: FavoriteMeal[];
  bodyMetrics: BodyMetric[];
  insight?: AiInsight;
  hcNative: boolean;
  hcGranted: boolean;
  hcBusy: boolean;
  hcLastSync: string | null;
  onConnectHealthConnect: () => void;
  onSyncHealthConnect: () => void;
  onUpdateLog: (patch: Partial<DailyLog>) => void;
  onAddMeal: (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onLogFavorite: (fav: FavoriteMeal, slot: MealSlot) => void;
  onSaveWeight: (weightKg: number) => void;
  onSaveInsight: (insight: AiInsight) => void;
  onNavigate: (tab: NavTab, workoutMode?: WorkoutType) => void;
  onOpenPhotoMeal: (slot: MealSlot) => void;
  onNotify: (msg: string) => void;
}

export function TodayView({
  date,
  profile,
  todayLog,
  todayMeals,
  todayWorkouts,
  allDailyLogs,
  favoriteMeals,
  bodyMetrics,
  insight,
  hcNative,
  hcGranted,
  hcBusy,
  hcLastSync,
  onConnectHealthConnect,
  onSyncHealthConnect,
  onUpdateLog,
  onAddMeal,
  onLogFavorite,
  onSaveWeight,
  onSaveInsight,
  onNavigate,
  onOpenPhotoMeal,
  onNotify,
}: TodayViewProps) {
  const [mealText, setMealText] = useState('');
  const [mealSlot, setMealSlot] = useState<MealSlot>(suggestMealSlotNow);
  const [portionScale, setPortionScale] = useState(1);
  const [unmatchedOverride, setUnmatchedOverride] = useState<UnmatchedOverride | null>(null);
  const [mealBusy, setMealBusy] = useState(false);
  const [coachBusy, setCoachBusy] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [stepsInput, setStepsInput] = useState('');

  const hasGeminiKey = Boolean(getSavedGeminiKey().key);
  const rawPreview = useMemo(() => parseCzechMealText(mealText), [mealText]);
  const effectivePreview = useMemo(() => {
    const withPreset = applyUnmatchedPreset(rawPreview, unmatchedOverride);
    return scaleParsedMeal(withPreset, portionScale);
  }, [rawPreview, unmatchedOverride, portionScale]);

  const kcal = todayMeals.reduce((s, m) => s + m.kcal, 0);
  const proteinG = Math.round(todayMeals.reduce((s, m) => s + m.proteinG, 0));
  const carbsG = Math.round(todayMeals.reduce((s, m) => s + m.carbsG, 0));
  const fatG = Math.round(todayMeals.reduce((s, m) => s + m.fatG, 0));

  const workoutMin = todayWorkouts.reduce((s, w) => s + w.durationMin, 0);
  const workoutKcal = todayWorkouts.reduce((s, w) => s + (w.estimatedKcal ?? 0), 0);
  const sportBonus = Math.round(workoutKcal * 0.45);
  const effectiveTarget = profile.kcalTarget + sportBonus;
  const bandMin = Math.round(effectiveTarget * (1 - profile.kcalBandPct / 100));
  const bandMax = Math.round(effectiveTarget * (1 + profile.kcalBandPct / 100));
  const meterMax = Math.max(bandMax * 1.2, kcal * 1.05, 1000);
  const inZone = kcal >= bandMin && kcal <= bandMax;

  const activeHabits = profile.habits.filter((h) => h.active);
  const doneHabits = activeHabits.filter((h) => todayLog.completedHabitIds.includes(h.id)).length;

  const weightSeries = useMemo(() => computeWeightSeries(getLastNDates(date, 14), bodyMetrics), [date, bodyMetrics]);
  const todayMetric = bodyMetrics.find((m) => m.date === date);
  const latestRolling = [...weightSeries].reverse().find((p) => p.rollingAvg7d !== null)?.rollingAvg7d ?? null;
  const firstRolling = weightSeries.slice(0, 7).find((p) => p.rollingAvg7d !== null)?.rollingAvg7d ?? null;
  const weightDelta7d =
    latestRolling !== null && firstRolling !== null
      ? Math.round((latestRolling - firstRolling) * 10) / 10
      : null;

  const last7Dates = useMemo(() => new Set(getLastNDates(date, 7)), [date]);
  const avgSleep7d = useMemo(() => {
    const vals = allDailyLogs
      .filter((l) => last7Dates.has(l.date) && typeof l.sleepHours === 'number')
      .map((l) => l.sleepHours as number);
    return vals.length ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : null;
  }, [allDailyLogs, last7Dates]);

  const currentHour = getCurrentHourMinute().hour;
  const isAfterCaffeineCutoff = currentHour >= profile.caffeineCutoffHour;

  async function handleQuickMealSubmit(e?: FormEvent) {
    e?.preventDefault();
    const cleaned = mealText.trim();
    if (!cleaned || mealBusy) return;
    const activeKey = Boolean(getSavedGeminiKey().key);
    if (!activeKey && effectivePreview.items.length === 0) {
      onNotify('Napiš prosím název jídla (gramáž psát nemusíš).');
      return;
    }
    setMealBusy(true);
    try {
      const promptInput =
        activeKey && portionScale !== 1
          ? `${cleaned} (velikost porce ×${String(portionScale).replace('.', ',')})`
          : cleaned;
      const parsed = activeKey ? await analyzeMealText(promptInput, mealSlot) : effectivePreview;
      if (parsed.items.length === 0) {
        onNotify('Napiš prosím název jídla (gramáž psát nemusíš).');
        return;
      }
      onAddMeal({
        date,
        slot: mealSlot,
        title: parsed.title || cleaned,
        rawInput: cleaned,
        kcal: parsed.kcal,
        proteinG: parsed.proteinG,
        carbsG: parsed.carbsG,
        fatG: parsed.fatG,
        fiberG: parsed.fiberG,
        items: parsed.items,
        source: parsed.engine,
      });
      setMealText('');
      setPortionScale(1);
      setUnmatchedOverride(null);
      onNotify(
        parsed.note
          ? `Zapsáno (${parsed.kcal} kcal) · ${parsed.note}`
          : `Zapsáno do ${MEAL_SLOT_LABELS[mealSlot].toLowerCase()}: ${parsed.kcal} kcal`
      );
    } finally {
      setMealBusy(false);
    }
  }

  function handleQuickMealKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      void handleQuickMealSubmit();
    }
  }

  function toggleHabit(id: string) {
    const exists = todayLog.completedHabitIds.includes(id);
    const next = exists
      ? todayLog.completedHabitIds.filter((h) => h !== id)
      : [...todayLog.completedHabitIds, id];
    onUpdateLog({ completedHabitIds: next });
  }

  function handleAddCaffeine() {
    const { text } = getCurrentHourMinute();
    onUpdateLog({
      caffeineCups: todayLog.caffeineCups + 1,
      lastCaffeineTime: text,
    });
    const hh = Number(text.split(':')[0]);
    if (hh >= profile.caffeineCutoffHour) {
      onNotify(`Káva zapsána (${text}) — už po doporučeném limitu ${profile.caffeineCutoffHour}:00.`);
    }
  }

  function handleWeightForm(e: FormEvent) {
    e.preventDefault();
    const val = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(val) || val < 30 || val > 250) {
      onNotify('Zadej platnou váhu mezi 30 a 250 kg.');
      return;
    }
    onSaveWeight(Math.round(val * 10) / 10);
    setWeightInput('');
  }

  function handleStepsForm(e: FormEvent) {
    e.preventDefault();
    const val = Number(stepsInput.replace(/\s+/g, ''));
    if (!Number.isFinite(val) || val < 0 || val > 100000) return;
    onUpdateLog({ steps: Math.round(val) });
    setStepsInput('');
    onNotify(`Kroky uloženy: ${formatNumberCs(Math.round(val))}`);
  }

  async function handleGenerateCoach() {
    setCoachBusy(true);
    try {
      const result = await generateDailyCoachInsight({
        date,
        profile,
        todayLog,
        todayMeals,
        todayWorkouts,
        weightDelta7d,
        avgSleep7d,
      });
      onSaveInsight(result);
      onNotify('Denní shrnutí připraveno.');
    } finally {
      setCoachBusy(false);
    }
  }

  function renderWidget(id: WidgetId) {
    switch (id) {
      case 'quickMeal':
        return (
          <section className="card span-2" key="quickMeal" aria-labelledby="w-quickmeal">
            <div className="card-head">
              <div className="card-head-title">
                <span className="card-icon">
                  <Utensils size={16} />
                </span>
                <div>
                  <h2 id="w-quickmeal">Rychlý zápis jídla</h2>
                  <p className="muted" style={{ fontSize: '0.8rem' }}>
                    Napiš normálně česky — gramáž znát nemusíš (třeba „fakt málo“, „kousek“, „velká porce“).
                  </p>
                </div>
              </div>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenPhotoMeal(mealSlot)}
                >
                  <Camera size={15} /> Fotka
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('nutrition')}>
                  Celý jídelníček
                </button>
              </div>
            </div>

            <form className="quick-meal-form" onSubmit={(e) => void handleQuickMealSubmit(e)}>
              <label htmlFor="quick-meal-text" className="visually-hidden">
                Co jsi jedl
              </label>
              <div className="quick-meal-input-row">
                <input
                  id="quick-meal-text"
                  name="meal"
                  type="text"
                  enterKeyHint="done"
                  placeholder="Např. sušené maso fakt málo, 2 vejce s rohlíkem, nebo miska ovesné kaše"
                  value={mealText}
                  onChange={(e) => {
                    setMealText(e.target.value);
                    setPortionScale(1);
                    setUnmatchedOverride(null);
                  }}
                  onKeyDown={handleQuickMealKeyDown}
                />
                <select
                  aria-label="Čas jídla"
                  value={mealSlot}
                  onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                >
                  {(Object.keys(MEAL_SLOT_LABELS) as MealSlot[]).map((slot) => (
                    <option key={slot} value={slot}>
                      {MEAL_SLOT_LABELS[slot]}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-primary" disabled={mealBusy || !mealText.trim()}>
                  <Plus size={16} />
                  {mealBusy ? 'Ukládám…' : 'Zapsat'}
                </button>
              </div>
            </form>

            {mealText.trim().length >= 2 && (
              <MealPreviewBox
                parsed={effectivePreview}
                scale={portionScale}
                onChangeScale={setPortionScale}
                customUnmatchedKcal={unmatchedOverride?.kcal ?? null}
                onChangeUnmatchedKcal={(kcal, macros) => {
                  if (kcal === null || !macros) setUnmatchedOverride(null);
                  else setUnmatchedOverride({ kcal, ...macros });
                }}
                hasGeminiKey={hasGeminiKey}
                onOpenSettings={() => onNavigate('settings')}
              />
            )}

            {favoriteMeals.length > 0 && (
              <div className="chip-row" aria-label="Oblíbená jídla na jeden klik">
                {favoriteMeals.slice(0, 5).map((fav) => (
                  <button
                    key={fav.id}
                    type="button"
                    className="quick-chip"
                    onClick={() => onLogFavorite(fav, mealSlot)}
                    title={`Přidat do ${MEAL_SLOT_LABELS[mealSlot]}`}
                  >
                    <Plus size={13} />
                    <span>{fav.title}</span>
                    <span className="subtle mono" style={{ fontSize: '0.75rem' }}>
                      {fav.kcal}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        );

      case 'nutrition':
        return (
          <section className="card" key="nutrition" aria-labelledby="w-nutrition">
            <div className="card-head">
              <div className="card-head-title">
                <span className="card-icon">
                  <Flame size={16} />
                </span>
                <div>
                  <h2 id="w-nutrition">Strava a klidná zóna</h2>
                  <p className="muted" style={{ fontSize: '0.79rem' }}>
                    Pásmo {formatNumberCs(bandMin)}–{formatNumberCs(bandMax)} kcal (±{profile.kcalBandPct} %)
                  </p>
                </div>
              </div>
              <span className={`tag ${inZone ? 'accent' : kcal > bandMax ? 'amber' : ''}`}>
                {kcal === 0 ? 'Zatím prázdné' : inZone ? 'V zóně' : kcal < bandMin ? 'Ještě prostor' : 'Mírně nad'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span className="kpi-value" style={{ fontSize: '1.6rem' }}>
                {formatNumberCs(kcal)} <span style={{ fontSize: '0.9rem', fontWeight: 500 }} className="muted">kcal</span>
              </span>
              <span className="muted mono" style={{ fontSize: '0.82rem' }}>
                cíl {formatNumberCs(effectiveTarget)} kcal
              </span>
            </div>

            <div className="zone-meter" aria-hidden="true">
              <div
                className="zone-band"
                style={{
                  left: `${(bandMin / meterMax) * 100}%`,
                  width: `${Math.max(4, ((bandMax - bandMin) / meterMax) * 100)}%`,
                }}
              />
              <div
                className={`zone-fill ${kcal > bandMax ? 'over' : ''}`}
                style={{ width: `${Math.min(100, (kcal / meterMax) * 100)}%` }}
              />
            </div>

            {sportBonus > 0 && (
              <p className="muted" style={{ fontSize: '0.78rem' }}>
                Za dnešní pohyb je klidná zóna přirozeně posunutá o +{formatNumberCs(sportBonus)} kcal.
              </p>
            )}

            <div className="stack" style={{ gap: '0.6rem' }}>
              <div className="macro-row">
                <div className="macro-row-head">
                  <span>Bílkoviny</span>
                  <span className="mono">
                    {proteinG} / {profile.proteinTargetG} g
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-bar"
                    style={{ width: `${Math.min(100, (proteinG / Math.max(1, profile.proteinTargetG)) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="macro-row">
                <div className="macro-row-head">
                  <span>Sacharidy</span>
                  <span className="mono">
                    {carbsG} / {profile.carbsTargetG} g
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-bar water"
                    style={{ width: `${Math.min(100, (carbsG / Math.max(1, profile.carbsTargetG)) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="macro-row">
                <div className="macro-row-head">
                  <span>Tuky</span>
                  <span className="mono">
                    {fatG} / {profile.fatTargetG} g
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-bar amber"
                    style={{ width: `${Math.min(100, (fatG / Math.max(1, profile.fatTargetG)) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </section>
        );

      case 'hydration':
        return (
          <section className="card" key="hydration" aria-labelledby="w-hydration">
            <div className="card-head">
              <div className="card-head-title">
                <span className="card-icon water">
                  <Droplets size={16} />
                </span>
                <div>
                  <h2 id="w-hydration">Pitný režim a kofein</h2>
                  <p className="muted" style={{ fontSize: '0.79rem' }}>
                    Cíl {(profile.waterTargetMl / 1000).toFixed(1).replace('.', ',')} l vody
                  </p>
                </div>
              </div>
              <span className="tag water num">
                {Math.round((todayLog.waterMl / Math.max(1, profile.waterTargetMl)) * 100)} %
              </span>
            </div>

            <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
              {(todayLog.waterMl / 1000).toFixed(2).replace('.', ',')} <span className="muted" style={{ fontSize: '0.9rem' }}>l</span>
            </div>

            <div className="progress-track">
              <div
                className="progress-bar water"
                style={{ width: `${Math.min(100, (todayLog.waterMl / Math.max(1, profile.waterTargetMl)) * 100)}%` }}
              />
            </div>

            <div className="water-controls">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onUpdateLog({ waterMl: todayLog.waterMl + 250 })}
              >
                +250 ml
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onUpdateLog({ waterMl: todayLog.waterMl + 500 })}
              >
                +500 ml
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost"
                onClick={() => onUpdateLog({ waterMl: Math.max(0, todayLog.waterMl - 250) })}
              >
                −250 ml
              </button>
            </div>

            <div className="divider" />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <Coffee size={18} className="muted" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                    Káva / kofein: <span className="mono">{todayLog.caffeineCups}×</span>
                  </div>
                  <div className="muted" style={{ fontSize: '0.76rem' }}>
                    {todayLog.lastCaffeineTime
                      ? `Naposledy v ${todayLog.lastCaffeineTime} (limit ${profile.caffeineCutoffHour}:00)`
                      : `Doporučený limit do ${profile.caffeineCutoffHour}:00`}
                  </div>
                </div>
              </div>
              <div className="btn-row">
                {todayLog.caffeineCups > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    aria-label="Odebrat jednu kávu"
                    onClick={() => onUpdateLog({ caffeineCups: Math.max(0, todayLog.caffeineCups - 1) })}
                  >
                    −1
                  </button>
                )}
                <button type="button" className="btn btn-sm" onClick={handleAddCaffeine}>
                  +1 káva
                </button>
              </div>
            </div>

            {isAfterCaffeineCutoff && (
              <div className="notice amber" style={{ fontSize: '0.8rem' }}>
                Je po {profile.caffeineCutoffHour}:00 — pokud chceš klidný spánek, další kávu raději vynech nebo zvol bezkofeinovou.
              </div>
            )}
          </section>
        );

      case 'movement':
        return (
          <section className="card" key="movement" aria-labelledby="w-movement">
            <div className="card-head">
              <div className="card-head-title">
                <span className="card-icon activity">
                  <Activity size={16} />
                </span>
                <div>
                  <h2 id="w-movement">Pohyb a kroky</h2>
                  <p className="muted" style={{ fontSize: '0.79rem' }}>
                    Posilovna, hokej, volejbal, běh i domácí protažení
                  </p>
                </div>
              </div>
              <span className="tag activity num">{workoutMin} min</span>
            </div>

            <div className="macro-row">
              <div className="macro-row-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                  <Footprints size={15} />
                  Kroky dnes
                </span>
                <span className="mono">
                  {formatNumberCs(todayLog.steps)} / {formatNumberCs(profile.stepsTarget)}
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-bar activity"
                  style={{ width: `${Math.min(100, (todayLog.steps / Math.max(1, profile.stepsTarget)) * 100)}%` }}
                />
              </div>
            </div>

            <div className="btn-row">
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onUpdateLog({ steps: todayLog.steps + 1000 })}
              >
                +1 000
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onUpdateLog({ steps: todayLog.steps + 2500 })}
              >
                +2 500
              </button>
              <form onSubmit={handleStepsForm} style={{ display: 'flex', gap: '0.35rem', flex: 1, minWidth: '140px' }}>
                <label htmlFor="steps-custom" className="visually-hidden">
                  Přesný počet kroků
                </label>
                <input
                  id="steps-custom"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100000}
                  placeholder="Přesně…"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  style={{ minHeight: '38px', fontSize: '0.86rem', padding: '0.3rem 0.6rem' }}
                />
                <button type="submit" className="btn btn-sm" disabled={!stepsInput}>
                  OK
                </button>
              </form>
            </div>

            {todayWorkouts.length > 0 ? (
              <div className="list-clean">
                {todayWorkouts.map((w) => (
                  <div className="list-row" key={w.id} style={{ paddingBlock: '0.5rem' }}>
                    <div className="list-row-main">
                      <span className="list-row-title">{w.sportName || w.title}</span>
                      <span className="list-row-meta">
                        {WORKOUT_TYPE_LABELS[w.type]} · {w.durationMin} min
                        {w.distanceKm ? ` · ${String(w.distanceKm).replace('.', ',')} km` : ''}
                      </span>
                    </div>
                    {w.estimatedKcal ? <span className="mono muted" style={{ fontSize: '0.8rem' }}>~{w.estimatedKcal} kcal</span> : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted" style={{ fontSize: '0.84rem' }}>
                Dnes zatím žádný zapsaný trénink.
              </p>
            )}

            <div className="chip-row">
              <button type="button" className="btn btn-sm btn-activity" onClick={() => onNavigate('movement', 'strength')}>
                <Dumbbell size={14} /> Posilovna
              </button>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('movement', 'sport')}>
                + Hokej / Sport
              </button>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('movement', 'cardio')}>
                + Kardio
              </button>
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('movement', 'mobility')}>
                + Mobilita
              </button>
            </div>

            {hcNative && (
              <>
                <div className="divider" />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span className="muted" style={{ fontSize: '0.78rem' }}>
                    {hcGranted
                      ? hcLastSync
                        ? `Health Connect · ${new Date(hcLastSync).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })}`
                        : 'Health Connect připojen'
                      : 'Načíst kroky, spánek a tréninky automaticky'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={hcBusy}
                    onClick={hcGranted ? onSyncHealthConnect : onConnectHealthConnect}
                  >
                    <RefreshCw size={14} />
                    {hcBusy ? 'Synchronizuji…' : hcGranted ? 'Sync Health Connect' : 'Propojit Health Connect'}
                  </button>
                </div>
              </>
            )}
          </section>
        );

      case 'habits':
        return (
          <section className="card" key="habits" aria-labelledby="w-habits">
            <div className="card-head">
              <div className="card-head-title">
                <span className="card-icon">
                  <Check size={16} />
                </span>
                <div>
                  <h2 id="w-habits">Denní návyky</h2>
                  <p className="muted" style={{ fontSize: '0.79rem' }}>
                    Vlastní checklist — upravíš v sekci Můj režim
                  </p>
                </div>
              </div>
              <span className="tag accent num">
                {doneHabits} / {activeHabits.length}
              </span>
            </div>

            {activeHabits.length === 0 ? (
              <div className="empty-state">
                Žádné aktivní návyky. Přidej si vlastní v záložce Můj režim.
              </div>
            ) : (
              <div className="stack" style={{ gap: '0.45rem' }}>
                {activeHabits.map((h) => {
                  const done = todayLog.completedHabitIds.includes(h.id);
                  return (
                    <div
                      key={h.id}
                      className={`habit-item ${done ? 'done' : ''}`}
                      onClick={() => toggleHabit(h.id)}
                    >
                      <div className="habit-item-left">
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleHabit(h.id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={h.label}
                        />
                        <span className="habit-label" style={{ fontSize: '0.9rem', fontWeight: 500 }}>
                          {h.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );

      case 'recovery':
        return (
          <section className="card span-2" key="recovery" aria-labelledby="w-recovery">
            <div className="card-head">
              <div className="card-head-title">
                <span className="card-icon water">
                  <Moon size={16} />
                </span>
                <div>
                  <h2 id="w-recovery">Spánek, energie a ranní váha</h2>
                  <p className="muted" style={{ fontSize: '0.79rem' }}>
                    Subjektivní pocit + váha vyhlazená 7denním průměrem
                  </p>
                </div>
              </div>
              {latestRolling !== null && (
                <span className="tag num">
                  7d průměr: {formatNumberCs(latestRolling, 1)} kg
                </span>
              )}
            </div>

            <div className="form-grid-4">
              <div className="field">
                <label htmlFor="rec-sleep">Spánek (hodin)</label>
                <input
                  id="rec-sleep"
                  type="number"
                  step="0.5"
                  min={0}
                  max={16}
                  inputMode="decimal"
                  placeholder={String(profile.sleepTargetHours)}
                  value={todayLog.sleepHours ?? ''}
                  onChange={(e) =>
                    onUpdateLog({
                      sleepHours: e.target.value === '' ? undefined : Number(e.target.value),
                    })
                  }
                />
              </div>

              <div className="field">
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Kvalita spánku</span>
                <div className="rating-group" role="group" aria-label="Kvalita spánku 1 až 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="rating-btn"
                      aria-pressed={todayLog.sleepQuality === n}
                      onClick={() => onUpdateLog({ sleepQuality: n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Energie</span>
                <div className="rating-group" role="group" aria-label="Energie 1 až 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="rating-btn"
                      aria-pressed={todayLog.energy === n}
                      onClick={() => onUpdateLog({ energy: n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Nálada</span>
                <div className="rating-group" role="group" aria-label="Nálada 1 až 5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="rating-btn"
                      aria-pressed={todayLog.mood === n}
                      onClick={() => onUpdateLog({ mood: n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <form onSubmit={handleWeightForm} className="field">
                <label htmlFor="rec-weight">
                  Ranní váha (kg) {todayMetric ? `· dnes ${formatNumberCs(todayMetric.weightKg, 1)} kg` : ''}
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    id="rec-weight"
                    type="number"
                    step="0.1"
                    min={30}
                    max={250}
                    inputMode="decimal"
                    placeholder={todayMetric ? String(todayMetric.weightKg) : 'Např. 80.5'}
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                  />
                  <button type="submit" className="btn" disabled={!weightInput}>
                    Uložit
                  </button>
                </div>
              </form>

              <div className="field">
                <label htmlFor="rec-note">Krátká poznámka ke dni</label>
                <input
                  id="rec-note"
                  type="text"
                  placeholder="Jak se dnes cítíš? Unavené nohy po hokeji, dobrá nálada…"
                  value={todayLog.note ?? ''}
                  onChange={(e) => onUpdateLog({ note: e.target.value })}
                />
              </div>
            </div>
          </section>
        );

      case 'coach':
        return (
          <section className="card span-2" key="coach" aria-labelledby="w-coach">
            <div className="card-head" style={{ flexWrap: 'wrap' }}>
              <div className="card-head-title">
                <span className="card-icon">
                  <Sparkles size={16} />
                </span>
                <div>
                  <h2 id="w-coach">Denní trenér</h2>
                  <p className="muted" style={{ fontSize: '0.79rem' }}>
                    Praktické shrnutí bez výčitek podle tvého reálného dne
                  </p>
                </div>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void handleGenerateCoach()} disabled={coachBusy}>
                <Sparkles size={14} />
                {coachBusy ? 'Analyzuji…' : insight ? 'Aktualizovat shrnutí' : 'Vygenerovat shrnutí dne'}
              </button>
            </div>

            {insight ? (
              <div className="stack" style={{ gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <p style={{ fontWeight: 600, fontSize: '0.96rem' }}>{insight.summary}</p>
                  <span className="tag accent num">Rovnováha {insight.balanceScore}/100</span>
                </div>
                {insight.highlights.length > 0 && (
                  <div>
                    <div className="kpi-label" style={{ marginBlockEnd: '0.3rem' }}>Co se daří</div>
                    <ul className="coach-list">
                      {insight.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {insight.suggestions.length > 0 && (
                  <div>
                    <div className="kpi-label" style={{ marginBlockEnd: '0.3rem' }}>Malý tip do zbytku dne</div>
                    <ul className="coach-list">
                      {insight.suggestions.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">
                Klikni na „Vygenerovat shrnutí dne“ — podívám se na stravu, tréninky, pitný režim, spánek i kofein dohromady.
              </div>
            )}
          </section>
        );

      default:
        return null;
    }
  }

  return (
    <div className="stack">
      <div className="kpi-strip">
        <div className="kpi-tile">
          <span className="kpi-label">Energie</span>
          <span className="kpi-value">{formatNumberCs(kcal)}</span>
          <span className="kpi-meta">cíl {formatNumberCs(effectiveTarget)} kcal</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Bílkoviny</span>
          <span className="kpi-value">{proteinG} g</span>
          <span className="kpi-meta">cíl {profile.proteinTargetG} g</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Pohyb / kroky</span>
          <span className="kpi-value">{workoutMin > 0 ? `${workoutMin} min` : formatNumberCs(todayLog.steps)}</span>
          <span className="kpi-meta">
            {workoutMin > 0 ? `${formatNumberCs(todayLog.steps)} kroků` : `cíl ${formatNumberCs(profile.stepsTarget)}`}
          </span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Návyky</span>
          <span className="kpi-value">
            {doneHabits}/{activeHabits.length}
          </span>
          <span className="kpi-meta">
            {(todayLog.waterMl / 1000).toFixed(1).replace('.', ',')} l vody
          </span>
        </div>
      </div>

      <div className="today-grid">{profile.visibleWidgets.map((wId) => renderWidget(wId))}</div>
    </div>
  );
}
