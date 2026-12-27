import { useMemo, useState, type FormEvent } from 'react';
import { Activity, BookmarkPlus, Dumbbell, FileUp, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { estimateWorkoutKcal, getLastExercisePerformance } from '../lib/czechNutrition';
import { formatCzechShortDate, getLastNDates } from '../lib/dates';
import type {
  LoggedExercise,
  UserProfile,
  WorkoutEntry,
  WorkoutTemplate,
  WorkoutType,
} from '../lib/types';
import { WORKOUT_TYPE_LABELS } from '../lib/types';

interface MovementViewProps {
  date: string;
  initialMode: WorkoutType;
  profile: UserProfile;
  workouts: WorkoutEntry[];
  templates: WorkoutTemplate[];
  hcNative: boolean;
  hcGranted: boolean;
  hcBusy: boolean;
  onConnectHealthConnect: () => void;
  onSyncHealthConnect: () => void;
  onAddWorkout: (w: Omit<WorkoutEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onDeleteWorkout: (id: string) => void;
  onAddTemplate: (t: Omit<WorkoutTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onAddSportToProfile: (sport: string) => void;
  onOpenFitnessImport: () => void;
  onNotify: (msg: string) => void;
}

const MODES: WorkoutType[] = ['strength', 'sport', 'cardio', 'mobility'];
const CARDIO_OPTIONS = ['Běh', 'Kolo', 'Chůze svižná', 'Veslovací trenažér', 'Švihadlo'];
const MOBILITY_PRESETS = [
  { title: 'Ranní mobilita a protažení', min: 10 },
  { title: 'Core & kalistenika doma', min: 20 },
  { title: 'Protažení po sportu / posilovně', min: 15 },
];

export function MovementView({
  date,
  initialMode,
  profile,
  workouts,
  templates,
  hcNative,
  hcGranted,
  hcBusy,
  onConnectHealthConnect,
  onSyncHealthConnect,
  onAddWorkout,
  onDeleteWorkout,
  onAddTemplate,
  onAddSportToProfile,
  onOpenFitnessImport,
  onNotify,
}: MovementViewProps) {
  const [mode, setMode] = useState<WorkoutType>(initialMode);
  const [filterType, setFilterType] = useState<'all' | WorkoutType>('all');

  // Strength form state
  const [strengthTitle, setStrengthTitle] = useState('Posilovna');
  const [strengthDuration, setStrengthDuration] = useState(60);
  const [strengthIntensity, setStrengthIntensity] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [strengthNotes, setStrengthNotes] = useState('');
  const [exercises, setExercises] = useState<LoggedExercise[]>([
    {
      name: 'Dřep s velkou činkou',
      sets: [
        { reps: 8, weightKg: 70, done: false },
        { reps: 8, weightKg: 70, done: false },
        { reps: 8, weightKg: 70, done: false },
      ],
    },
  ]);
  const [newExName, setNewExName] = useState('');

  // Sport form state
  const [selectedSport, setSelectedSport] = useState(profile.favoriteSports[0] ?? 'Hokej');
  const [customSport, setCustomSport] = useState('');
  const [sportDuration, setSportDuration] = useState(75);
  const [sportIntensity, setSportIntensity] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [sportNotes, setSportNotes] = useState('');

  // Cardio form state
  const [cardioKind, setCardioKind] = useState('Běh');
  const [cardioDuration, setCardioDuration] = useState(35);
  const [cardioDistance, setCardioDistance] = useState('');
  const [cardioIntensity, setCardioIntensity] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [cardioNotes, setCardioNotes] = useState('');

  // Mobility form state
  const [mobTitle, setMobTitle] = useState('Domácí mobilita a protažení');
  const [mobDuration, setMobDuration] = useState(15);
  const [mobNotes, setMobNotes] = useState('');

  const weekDates = useMemo(() => new Set(getLastNDates(date, 7)), [date]);
  const weekWorkouts = workouts.filter((w) => weekDates.has(w.date));
  const weekMinutes = weekWorkouts.reduce((s, w) => s + w.durationMin, 0);

  const historyList = useMemo(() => {
    return [...workouts]
      .filter((w) => filterType === 'all' || w.type === filterType)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 25);
  }, [workouts, filterType]);

  const strengthTemplates = templates.filter((t) => t.type === 'strength');

  function applyTemplate(tpl: WorkoutTemplate) {
    setStrengthTitle(tpl.title);
    setStrengthDuration(tpl.defaultDurationMin);
    if (tpl.exercises && tpl.exercises.length > 0) {
      setExercises(
        tpl.exercises.map((ex) => ({
          name: ex.name,
          sets: Array.from({ length: Math.max(1, ex.targetSets) }, () => ({
            reps: ex.targetReps,
            weightKg: ex.defaultWeightKg,
            done: false,
          })),
        }))
      );
    }
    onNotify(`Načtena šablona: ${tpl.title}`);
  }

  function addExercise() {
    const name = newExName.trim();
    if (!name) return;
    setExercises((prev) => [
      ...prev,
      { name, sets: [{ reps: 10, weightKg: 40, done: false }, { reps: 10, weightKg: 40, done: false }] },
    ]);
    setNewExName('');
  }

  function saveStrength(e: FormEvent) {
    e.preventDefault();
    const cleanedExercises = exercises.filter((ex) => ex.name.trim() && ex.sets.length > 0);
    onAddWorkout({
      date,
      type: 'strength',
      title: strengthTitle.trim() || 'Posilovna',
      durationMin: Math.max(5, Math.round(strengthDuration)),
      intensity: strengthIntensity,
      estimatedKcal: estimateWorkoutKcal('strength', strengthDuration, strengthIntensity),
      exercises: cleanedExercises,
      notes: strengthNotes.trim() || undefined,
    });
    setStrengthNotes('');
    onNotify('Silový trénink uložen.');
  }

  function saveStrengthAsTemplate() {
    const cleanedExercises = exercises.filter((ex) => ex.name.trim() && ex.sets.length > 0);
    if (cleanedExercises.length === 0) return;
    onAddTemplate({
      title: strengthTitle.trim() || 'Vlastní trénink',
      type: 'strength',
      defaultDurationMin: strengthDuration,
      exercises: cleanedExercises.map((ex) => ({
        name: ex.name,
        targetSets: ex.sets.length,
        targetReps: ex.sets[0]?.reps ?? 8,
        defaultWeightKg: ex.sets[0]?.weightKg ?? 40,
      })),
    });
    onNotify('Uloženo jako šablona tréninku.');
  }

  function saveSport(e: FormEvent) {
    e.preventDefault();
    const name = customSport.trim() || selectedSport;
    if (!name) return;
    if (customSport.trim()) {
      onAddSportToProfile(customSport.trim());
      setSelectedSport(customSport.trim());
      setCustomSport('');
    }
    onAddWorkout({
      date,
      type: 'sport',
      title: name,
      sportName: name,
      durationMin: Math.max(5, Math.round(sportDuration)),
      intensity: sportIntensity,
      estimatedKcal: estimateWorkoutKcal('sport', sportDuration, sportIntensity, name),
      notes: sportNotes.trim() || undefined,
    });
    setSportNotes('');
    onNotify(`${name} (${sportDuration} min) zapsáno.`);
  }

  function saveCardio(e: FormEvent) {
    e.preventDefault();
    const dist = cardioDistance.trim() ? Number(cardioDistance.replace(',', '.')) : undefined;
    onAddWorkout({
      date,
      type: 'cardio',
      title: cardioKind,
      durationMin: Math.max(5, Math.round(cardioDuration)),
      distanceKm: dist && Number.isFinite(dist) && dist > 0 ? Math.round(dist * 100) / 100 : undefined,
      intensity: cardioIntensity,
      estimatedKcal: estimateWorkoutKcal('cardio', cardioDuration, cardioIntensity),
      notes: cardioNotes.trim() || undefined,
    });
    setCardioDistance('');
    setCardioNotes('');
    onNotify(`${cardioKind} (${cardioDuration} min) uložen.`);
  }

  function saveMobility(e: FormEvent) {
    e.preventDefault();
    onAddWorkout({
      date,
      type: 'mobility',
      title: mobTitle.trim() || 'Mobilita & protažení',
      durationMin: Math.max(5, Math.round(mobDuration)),
      intensity: 2,
      estimatedKcal: estimateWorkoutKcal('mobility', mobDuration, 2),
      notes: mobNotes.trim() || undefined,
    });
    setMobNotes('');
    onNotify('Mobilita / domácí cvičení uloženo.');
  }

  const paceMinKm = useMemo(() => {
    const d = Number(cardioDistance.replace(',', '.'));
    if (!Number.isFinite(d) || d <= 0 || cardioDuration <= 0) return null;
    const total = cardioDuration / d;
    const mins = Math.floor(total);
    const secs = Math.round((total - mins) * 60);
    return `${mins}:${String(secs).padStart(2, '0')} min/km`;
  }, [cardioDistance, cardioDuration]);

  return (
    <div className="stack">
      <div className="kpi-strip">
        <div className="kpi-tile">
          <span className="kpi-label">Za posledních 7 dní</span>
          <span className="kpi-value">{weekWorkouts.length}×</span>
          <span className="kpi-meta">tréninky & sporty</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Týdenní čas</span>
          <span className="kpi-value">{weekMinutes} min</span>
          <span className="kpi-meta">celková aktivita</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Posilovna</span>
          <span className="kpi-value">{weekWorkouts.filter((w) => w.type === 'strength').length}×</span>
          <span className="kpi-meta">tento týden</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Sporty & kardio</span>
          <span className="kpi-value">
            {weekWorkouts.filter((w) => w.type === 'sport' || w.type === 'cardio').length}×
          </span>
          <span className="kpi-meta">hokej, volejbal, běh…</span>
        </div>
      </div>

      <section className="card">
        <div className="segmented" role="group" aria-label="Typ pohybu">
          {MODES.map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {WORKOUT_TYPE_LABELS[m]}
            </button>
          ))}
        </div>

        {mode === 'strength' && (
          <form className="stack" style={{ gap: '0.9rem' }} onSubmit={saveStrength}>
            {strengthTemplates.length > 0 && (
              <div>
                <div className="kpi-label" style={{ marginBlockEnd: '0.4rem' }}>
                  Rychlý start ze šablony
                </div>
                <div className="chip-row">
                  {strengthTemplates.map((tpl) => (
                    <button key={tpl.id} type="button" className="quick-chip" onClick={() => applyTemplate(tpl)}>
                      <Dumbbell size={13} />
                      {tpl.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="str-title">Název tréninku</label>
                <input
                  id="str-title"
                  type="text"
                  value={strengthTitle}
                  onChange={(e) => setStrengthTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="str-dur">Délka (min)</label>
                <input
                  id="str-dur"
                  type="number"
                  min={5}
                  max={240}
                  value={strengthDuration}
                  onChange={(e) => setStrengthDuration(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Intenzita (1–5)</span>
                <div className="rating-group">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="rating-btn"
                      aria-pressed={strengthIntensity === n}
                      onClick={() => setStrengthIntensity(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="stack" style={{ gap: '0.75rem' }}>
              {exercises.map((ex, exIdx) => {
                const lastPerf = getLastExercisePerformance(workouts, ex.name, date);
                return (
                  <div className="exercise-block" key={`${ex.name}-${exIdx}`}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ fontSize: '0.94rem' }}>{ex.name}</strong>
                        {lastPerf && (
                          <div className="muted mono" style={{ fontSize: '0.76rem' }}>
                            Minule: {lastPerf}
                          </div>
                        )}
                      </div>
                      <div className="btn-row">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            const lastSet = ex.sets[ex.sets.length - 1] ?? { reps: 8, weightKg: 40, done: false };
                            setExercises((prev) =>
                              prev.map((item, i) =>
                                i === exIdx ? { ...item, sets: [...item.sets, { ...lastSet, done: false }] } : item
                              )
                            );
                          }}
                        >
                          + série
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label={`Odebrat cvik ${ex.name}`}
                          onClick={() => setExercises((prev) => prev.filter((_, i) => i !== exIdx))}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="set-row" style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                      <span style={{ textAlign: 'center' }}>#</span>
                      <span style={{ textAlign: 'center' }}>Váha (kg)</span>
                      <span style={{ textAlign: 'center' }}>Opakování</span>
                      <span style={{ textAlign: 'center' }}>OK</span>
                    </div>

                    {ex.sets.map((s, sIdx) => (
                      <div className="set-row" key={sIdx}>
                        <span className="set-index">{sIdx + 1}</span>
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          aria-label={`${ex.name} série ${sIdx + 1} váha`}
                          value={s.weightKg}
                          onChange={(e) =>
                            setExercises((prev) =>
                              prev.map((item, i) =>
                                i === exIdx
                                  ? {
                                      ...item,
                                      sets: item.sets.map((st, j) =>
                                        j === sIdx ? { ...st, weightKg: Number(e.target.value) } : st
                                      ),
                                    }
                                  : item
                              )
                            )
                          }
                        />
                        <input
                          type="number"
                          min={1}
                          aria-label={`${ex.name} série ${sIdx + 1} opakování`}
                          value={s.reps}
                          onChange={(e) =>
                            setExercises((prev) =>
                              prev.map((item, i) =>
                                i === exIdx
                                  ? {
                                      ...item,
                                      sets: item.sets.map((st, j) =>
                                        j === sIdx ? { ...st, reps: Number(e.target.value) } : st
                                      ),
                                    }
                                  : item
                              )
                            )
                          }
                        />
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <input
                            type="checkbox"
                            aria-label={`${ex.name} série ${sIdx + 1} hotovo`}
                            checked={s.done}
                            onChange={(e) =>
                              setExercises((prev) =>
                                prev.map((item, i) =>
                                  i === exIdx
                                    ? {
                                        ...item,
                                        sets: item.sets.map((st, j) =>
                                          j === sIdx ? { ...st, done: e.target.checked } : st
                                        ),
                                      }
                                    : item
                                )
                              )
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Přidat cvik (např. Mrtvý tah, Shyby, Biceps…)"
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addExercise();
                    }
                  }}
                />
                <button type="button" className="btn" onClick={addExercise}>
                  <Plus size={16} /> Cvik
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="str-notes">Poznámka</label>
              <input id="str-notes" type="text" placeholder="Pocit ze síly, rezerva v sériích…" value={strengthNotes} onChange={(e) => setStrengthNotes(e.target.value)} />
            </div>

            <div className="btn-row" style={{ justifyContent: 'space-between' }}>
              <button type="button" className="btn btn-ghost" onClick={saveStrengthAsTemplate}>
                <BookmarkPlus size={16} /> Uložit jako šablonu
              </button>
              <button type="submit" className="btn btn-primary">
                Uložit trénink
              </button>
            </div>
          </form>
        )}

        {mode === 'sport' && (
          <form className="stack" style={{ gap: '0.9rem' }} onSubmit={saveSport}>
            <div>
              <div className="kpi-label" style={{ marginBlockEnd: '0.45rem' }}>
                Tvoje sporty
              </div>
              <div className="chip-row">
                {profile.favoriteSports.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`quick-chip activity ${selectedSport === sp && !customSport ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedSport(sp);
                      setCustomSport('');
                    }}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="sp-custom">Nebo přidej jiný sport</label>
                <input
                  id="sp-custom"
                  type="text"
                  placeholder="Např. Florbal, Squash, Badminton…"
                  value={customSport}
                  onChange={(e) => setCustomSport(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="sp-dur">Délka (min)</label>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <input
                    id="sp-dur"
                    type="number"
                    min={5}
                    max={300}
                    value={sportDuration}
                    onChange={(e) => setSportDuration(Number(e.target.value))}
                  />
                  {[60, 75, 90].map((m) => (
                    <button key={m} type="button" className="btn btn-sm" onClick={() => setSportDuration(m)}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Nasazení / intenzita (1–5)</span>
                <div className="rating-group">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button key={n} type="button" className="rating-btn" aria-pressed={sportIntensity === n} onClick={() => setSportIntensity(n)}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label htmlFor="sp-notes">Poznámka</label>
                <input id="sp-notes" type="text" placeholder="Zápas, trénink, tempo…" value={sportNotes} onChange={(e) => setSportNotes(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
              <span className="muted mono" style={{ fontSize: '0.84rem' }}>
                Odhad výdeje: ~{estimateWorkoutKcal('sport', sportDuration, sportIntensity, customSport || selectedSport)} kcal
              </span>
              <button type="submit" className="btn btn-primary">
                <Activity size={16} /> Zapsat {customSport.trim() || selectedSport}
              </button>
            </div>
          </form>
        )}

        {mode === 'cardio' && (
          <form className="stack" style={{ gap: '0.9rem' }} onSubmit={saveCardio}>
            <div className="chip-row">
              {CARDIO_OPTIONS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={`quick-chip ${cardioKind === kind ? 'active' : ''}`}
                  onClick={() => setCardioKind(kind)}
                >
                  {kind}
                </button>
              ))}
            </div>
            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="car-dur">Délka (min)</label>
                <input id="car-dur" type="number" min={5} max={360} value={cardioDuration} onChange={(e) => setCardioDuration(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="car-dist">Vzdálenost (km, volitelně)</label>
                <input id="car-dist" type="number" step="0.1" min={0} placeholder="Např. 6.5" value={cardioDistance} onChange={(e) => setCardioDistance(e.target.value)} />
                {paceMinKm && <span className="hint mono">Průměrné tempo: {paceMinKm}</span>}
              </div>
              <div className="field">
                <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Intenzita (1–5)</span>
                <div className="rating-group">
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <button key={n} type="button" className="rating-btn" aria-pressed={cardioIntensity === n} onClick={() => setCardioIntensity(n)}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="field">
              <label htmlFor="car-notes">Poznámka</label>
              <input id="car-notes" type="text" placeholder="Trať, pocit, tep…" value={cardioNotes} onChange={(e) => setCardioNotes(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="muted mono" style={{ fontSize: '0.84rem' }}>
                Odhad výdeje: ~{estimateWorkoutKcal('cardio', cardioDuration, cardioIntensity)} kcal
              </span>
              <button type="submit" className="btn btn-primary">
                Uložit kardio
              </button>
            </div>
          </form>
        )}

        {mode === 'mobility' && (
          <form className="stack" style={{ gap: '0.9rem' }} onSubmit={saveMobility}>
            <div className="chip-row">
              {MOBILITY_PRESETS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  className={`quick-chip ${mobTitle === p.title ? 'active' : ''}`}
                  onClick={() => {
                    setMobTitle(p.title);
                    setMobDuration(p.min);
                  }}
                >
                  {p.title} ({p.min} min)
                </button>
              ))}
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="mob-title">Název</label>
                <input id="mob-title" type="text" value={mobTitle} onChange={(e) => setMobTitle(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="mob-dur">Délka (min)</label>
                <input id="mob-dur" type="number" min={5} max={120} value={mobDuration} onChange={(e) => setMobDuration(Number(e.target.value))} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="mob-notes">Poznámka</label>
              <input id="mob-notes" type="text" placeholder="Zaměření (kyčle, ramena, záda, core)…" value={mobNotes} onChange={(e) => setMobNotes(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                Uložit mobilitu / domácí cvičení
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="card">
        <div className="card-head" style={{ flexWrap: 'wrap' }}>
          <h2>Historie aktivit</h2>
          <div className="btn-row">
            {hcNative && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={hcBusy}
                onClick={hcGranted ? onSyncHealthConnect : onConnectHealthConnect}
              >
                <RefreshCw size={14} />
                {hcBusy ? 'Sync…' : hcGranted ? 'Sync Health Connect' : 'Propojit Health Connect'}
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={onOpenFitnessImport}>
              <FileUp size={14} /> Import (Fit / TCX / GPX)
            </button>
            <select
              aria-label="Filtrovat typ pohybu"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | WorkoutType)}
              style={{ width: 'auto', minHeight: '38px', fontSize: '0.84rem' }}
            >
              <option value="all">Všechny aktivity</option>
              {MODES.map((m) => (
                <option key={m} value={m}>
                  {WORKOUT_TYPE_LABELS[m]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {historyList.length === 0 ? (
          <div className="empty-state">Zatím žádný záznam v této kategorii.</div>
        ) : (
          <div className="list-clean">
            {historyList.map((w) => (
              <div className="list-row" key={w.id}>
                <div className="list-row-main">
                  <span className="list-row-title">{w.sportName || w.title}</span>
                  <span className="list-row-meta">
                    {formatCzechShortDate(w.date)} · {WORKOUT_TYPE_LABELS[w.type]} · {w.durationMin} min
                    {w.distanceKm ? ` · ${String(w.distanceKm).replace('.', ',')} km` : ''}
                    {w.exercises?.length
                      ? ` · ${w.exercises.length} ${w.exercises.length === 1 ? 'cvik' : w.exercises.length <= 4 ? 'cviky' : 'cviků'}`
                      : ''}
                  </span>
                  {w.notes && <span className="subtle" style={{ fontSize: '0.78rem' }}>{w.notes}</span>}
                </div>
                <div className="btn-row">
                  {w.estimatedKcal ? <span className="mono muted" style={{ fontSize: '0.8rem' }}>~{w.estimatedKcal} kcal</span> : null}
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Smazat ${w.title}`}
                    onClick={() => onDeleteWorkout(w.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
