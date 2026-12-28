import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Camera, Pencil, Plus, Star, Trash2, Utensils } from 'lucide-react';
import { MealPreviewBox, applyUnmatchedPreset, type UnmatchedOverride } from '../components/MealPreviewBox';
import { ModalDialog } from '../components/ModalDialog';
import { analyzeMealText, getSavedGeminiKey } from '../lib/aiClient';
import { parseCzechMealText, scaleParsedMeal } from '../lib/czechNutrition';
import { formatNumberCs, suggestMealSlotNow } from '../lib/dates';
import type { FavoriteMeal, MealEntry, MealSlot, UserProfile } from '../lib/types';
import { MEAL_SLOT_LABELS } from '../lib/types';

interface NutritionViewProps {
  date: string;
  profile: UserProfile;
  meals: MealEntry[];
  favoriteMeals: FavoriteMeal[];
  onAddMeal: (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateMeal: (meal: MealEntry) => void;
  onDeleteMeal: (id: string) => void;
  onAddFavorite: (fav: Omit<FavoriteMeal, 'id' | 'usageCount' | 'createdAt' | 'updatedAt'>) => void;
  onLogFavorite: (fav: FavoriteMeal, slot: MealSlot) => void;
  onDeleteFavorite: (id: string) => void;
  onOpenPhotoMeal: (slot: MealSlot) => void;
  onNotify: (msg: string) => void;
}

const SLOTS: MealSlot[] = ['snidane', 'obed', 'vecere', 'svacina'];

export function NutritionView({
  date,
  profile,
  meals,
  favoriteMeals,
  onAddMeal,
  onUpdateMeal,
  onDeleteMeal,
  onAddFavorite,
  onLogFavorite,
  onDeleteFavorite,
  onOpenPhotoMeal,
  onNotify,
}: NutritionViewProps) {
  const [text, setText] = useState('');
  const [slot, setSlot] = useState<MealSlot>(suggestMealSlotNow);
  const [portionScale, setPortionScale] = useState(1);
  const [unmatchedOverride, setUnmatchedOverride] = useState<UnmatchedOverride | null>(null);
  const [saveAsFavorite, setSaveAsFavorite] = useState(false);
  const [busy, setBusy] = useState(false);

  const [manualTitle, setManualTitle] = useState('');
  const [manualKcal, setManualKcal] = useState('');
  const [manualProtein, setManualProtein] = useState('');
  const [manualCarbs, setManualCarbs] = useState('');
  const [manualFat, setManualFat] = useState('');
  const [showManual, setShowManual] = useState(false);

  const [editing, setEditing] = useState<MealEntry | null>(null);

  const hasGeminiKey = Boolean(getSavedGeminiKey().key);
  const rawPreview = useMemo(() => parseCzechMealText(text), [text]);
  const effectivePreview = useMemo(() => {
    const withPreset = applyUnmatchedPreset(rawPreview, unmatchedOverride);
    return scaleParsedMeal(withPreset, portionScale);
  }, [rawPreview, unmatchedOverride, portionScale]);

  const totalKcal = meals.reduce((s, m) => s + m.kcal, 0);
  const totalP = Math.round(meals.reduce((s, m) => s + m.proteinG, 0));
  const totalC = Math.round(meals.reduce((s, m) => s + m.carbsG, 0));
  const totalF = Math.round(meals.reduce((s, m) => s + m.fatG, 0));

  async function handleSmartSubmit(e?: FormEvent) {
    e?.preventDefault();
    const cleaned = text.trim();
    if (!cleaned || busy) return;
    const activeKey = Boolean(getSavedGeminiKey().key);
    if (!activeKey && effectivePreview.items.length === 0) {
      onNotify('Napiš prosím název jídla (gramáž psát nemusíš).');
      return;
    }
    setBusy(true);
    try {
      const promptInput =
        activeKey && portionScale !== 1
          ? `${cleaned} (velikost porce ×${String(portionScale).replace('.', ',')})`
          : cleaned;
      const parsed = activeKey ? await analyzeMealText(promptInput, slot) : effectivePreview;
      if (parsed.items.length === 0) {
        onNotify('Napiš prosím název jídla (gramáž psát nemusíš).');
        return;
      }
      onAddMeal({
        date,
        slot,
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
      if (saveAsFavorite) {
        onAddFavorite({
          title: parsed.title || cleaned,
          defaultSlot: slot,
          kcal: parsed.kcal,
          proteinG: parsed.proteinG,
          carbsG: parsed.carbsG,
          fatG: parsed.fatG,
          fiberG: parsed.fiberG,
        });
      }
      setText('');
      setPortionScale(1);
      setUnmatchedOverride(null);
      setSaveAsFavorite(false);
      onNotify(`Zapsáno: ${parsed.kcal} kcal (${parsed.proteinG} g bílkovin).`);
    } finally {
      setBusy(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (e.nativeEvent.isComposing || e.keyCode === 229) return;
      void handleSmartSubmit();
    }
  }

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    const title = manualTitle.trim();
    const kcal = Math.round(Number(manualKcal));
    if (!title || !Number.isFinite(kcal) || kcal < 0) return;
    const proteinG = Math.max(0, Math.round(Number(manualProtein) || 0));
    const carbsG = Math.max(0, Math.round(Number(manualCarbs) || 0));
    const fatG = Math.max(0, Math.round(Number(manualFat) || 0));

    onAddMeal({
      date,
      slot,
      title,
      kcal,
      proteinG,
      carbsG,
      fatG,
      source: 'manual',
    });
    if (saveAsFavorite) {
      onAddFavorite({ title, defaultSlot: slot, kcal, proteinG, carbsG, fatG });
    }
    setManualTitle('');
    setManualKcal('');
    setManualProtein('');
    setManualCarbs('');
    setManualFat('');
    setShowManual(false);
    setSaveAsFavorite(false);
    onNotify('Jídlo ručně uloženo.');
  }

  function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    onUpdateMeal({
      ...editing,
      kcal: Math.max(0, Math.round(editing.kcal)),
      proteinG: Math.max(0, Math.round(editing.proteinG)),
      carbsG: Math.max(0, Math.round(editing.carbsG)),
      fatG: Math.max(0, Math.round(editing.fatG)),
      updatedAt: new Date().toISOString(),
    });
    setEditing(null);
    onNotify('Jídlo upraveno.');
  }

  return (
    <div className="stack">
      <div className="kpi-strip">
        <div className="kpi-tile">
          <span className="kpi-label">Energie</span>
          <span className="kpi-value">{formatNumberCs(totalKcal)}</span>
          <span className="kpi-meta">cíl {formatNumberCs(profile.kcalTarget)} kcal</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Bílkoviny</span>
          <span className="kpi-value">{totalP} g</span>
          <span className="kpi-meta">cíl {profile.proteinTargetG} g</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Sacharidy</span>
          <span className="kpi-value">{totalC} g</span>
          <span className="kpi-meta">cíl {profile.carbsTargetG} g</span>
        </div>
        <div className="kpi-tile">
          <span className="kpi-label">Tuky</span>
          <span className="kpi-value">{totalF} g</span>
          <span className="kpi-meta">cíl {profile.fatTargetG} g</span>
        </div>
      </div>

      <section className="card" aria-labelledby="nut-quick-heading">
        <div className="card-head" style={{ flexWrap: 'wrap' }}>
          <div className="card-head-title">
            <span className="card-icon">
              <Utensils size={16} />
            </span>
            <div>
              <h2 id="nut-quick-heading">Zapsat jídlo česky</h2>
              <p className="muted" style={{ fontSize: '0.8rem' }}>
                Gramáž znát nemusíš: stačí „fakt málo“, „trochu“, „kousek“, „pár kostiček“ nebo „velká porce“.
              </p>
            </div>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn-sm" onClick={() => onOpenPhotoMeal(slot)}>
              <Camera size={15} /> Vyfotit jídlo
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowManual((v) => !v)}>
              {showManual ? 'Zpět na chytrý zápis' : 'Zadat ručně'}
            </button>
          </div>
        </div>

        <div className="segmented" role="group" aria-label="Vybrat část dne">
          {SLOTS.map((s) => (
            <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)}>
              {MEAL_SLOT_LABELS[s]}
            </button>
          ))}
        </div>

        {!showManual ? (
          <form className="stack" style={{ gap: '0.7rem' }} onSubmit={(e) => void handleSmartSubmit(e)}>
            <div className="field">
              <label htmlFor="meal-free-text">Co jsi jedl?</label>
              <textarea
                id="meal-free-text"
                rows={2}
                placeholder="Např. sušené maso fakt málo, 2 vejce s rohlíkem, nebo miska ovesné kaše"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setPortionScale(1);
                  setUnmatchedOverride(null);
                }}
                onKeyDown={handleKeyDown}
              />
            </div>

            {text.trim().length >= 2 && (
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
              />
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={saveAsFavorite}
                  onChange={(e) => setSaveAsFavorite(e.target.checked)}
                />
                Uložit i do oblíbených jídel
              </label>
              <button type="submit" className="btn btn-primary" disabled={busy || !text.trim()}>
                <Plus size={16} />
                {busy ? 'Odhaduji…' : `Přidat do ${MEAL_SLOT_LABELS[slot]}`}
              </button>
            </div>
          </form>
        ) : (
          <form className="stack" style={{ gap: '0.75rem' }} onSubmit={handleManualSubmit}>
            <div className="field">
              <label htmlFor="m-title">Název jídla</label>
              <input id="m-title" type="text" required value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} placeholder="Např. Domácí rizoto" />
            </div>
            <div className="form-grid-4">
              <div className="field">
                <label htmlFor="m-kcal">kcal</label>
                <input id="m-kcal" type="number" min={0} required inputMode="numeric" value={manualKcal} onChange={(e) => setManualKcal(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="m-p">Bílkoviny (g)</label>
                <input id="m-p" type="number" min={0} inputMode="numeric" value={manualProtein} onChange={(e) => setManualProtein(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="m-c">Sacharidy (g)</label>
                <input id="m-c" type="number" min={0} inputMode="numeric" value={manualCarbs} onChange={(e) => setManualCarbs(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="m-f">Tuky (g)</label>
                <input id="m-f" type="number" min={0} inputMode="numeric" value={manualFat} onChange={(e) => setManualFat(e.target.value)} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={saveAsFavorite}
                  onChange={(e) => setSaveAsFavorite(e.target.checked)}
                />
                Uložit i do oblíbených
              </label>
              <button type="submit" className="btn btn-primary">
                Uložit jídlo
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="card" aria-labelledby="fav-heading">
        <div className="card-head">
          <h2 id="fav-heading">Oblíbená jídla na jeden klik</h2>
          <span className="muted" style={{ fontSize: '0.8rem' }}>
            Přidá se do: {MEAL_SLOT_LABELS[slot]}
          </span>
        </div>
        {favoriteMeals.length === 0 ? (
          <div className="empty-state">Zatím žádná oblíbená jídla. Ulož libovolné jídlo hvězdičkou ze seznamu níže.</div>
        ) : (
          <div className="list-clean">
            {favoriteMeals.map((fav) => (
              <div className="list-row" key={fav.id}>
                <div className="list-row-main">
                  <span className="list-row-title">{fav.title}</span>
                  <span className="list-row-meta mono macro-meta">
                    <span>{fav.kcal} kcal</span>
                    <span>B {fav.proteinG} g</span>
                    <span>S {fav.carbsG} g</span>
                    <span>T {fav.fatG} g</span>
                  </span>
                </div>
                <div className="btn-row">
                  <button type="button" className="btn btn-sm" onClick={() => onLogFavorite(fav, slot)}>
                    <Plus size={14} /> Zapsat
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Odebrat oblíbené ${fav.title}`}
                    onClick={() => onDeleteFavorite(fav.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="today-grid">
        {SLOTS.map((s) => {
          const items = meals.filter((m) => m.slot === s);
          const slotKcal = items.reduce((sum, m) => sum + m.kcal, 0);
          return (
            <section className="card" key={s}>
              <div className="card-head">
                <h3>{MEAL_SLOT_LABELS[s]}</h3>
                <span className="mono muted" style={{ fontSize: '0.84rem' }}>
                  {formatNumberCs(slotKcal)} kcal
                </span>
              </div>
              {items.length === 0 ? (
                <p className="subtle" style={{ fontSize: '0.84rem' }}>
                  Zatím nic nezapsáno.
                </p>
              ) : (
                <div className="list-clean">
                  {items.map((m) => (
                    <div className="list-row" key={m.id}>
                      <div className="meal-row-left">
                        {m.photoThumb && (
                          <img src={m.photoThumb} alt={m.title} className="meal-thumb" />
                        )}
                        <div className="list-row-main">
                          <span className="list-row-title">{m.title}</span>
                          <span className="list-row-meta mono macro-meta">
                            <span>{m.kcal} kcal</span>
                            <span>B {m.proteinG} g</span>
                            <span>S {m.carbsG} g</span>
                            <span>T {m.fatG} g</span>
                          </span>
                        </div>
                      </div>
                      <div className="btn-row" style={{ gap: '0.15rem' }}>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Uložit do oblíbených"
                          aria-label={`Uložit ${m.title} do oblíbených`}
                          onClick={() => {
                            onAddFavorite({
                              title: m.title,
                              defaultSlot: m.slot,
                              kcal: m.kcal,
                              proteinG: m.proteinG,
                              carbsG: m.carbsG,
                              fatG: m.fatG,
                              fiberG: m.fiberG,
                            });
                            onNotify('Přidáno do oblíbených jídel.');
                          }}
                        >
                          <Star size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Upravit ${m.title}`}
                          onClick={() => setEditing({ ...m })}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          aria-label={`Smazat ${m.title}`}
                          onClick={() => onDeleteMeal(m.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <ModalDialog open={Boolean(editing)} onClose={() => setEditing(null)} title="Upravit jídlo">
        {editing && (
          <form className="stack" style={{ gap: '0.8rem' }} onSubmit={saveEdit}>
            <div className="field">
              <label htmlFor="ed-title">Název</label>
              <input
                id="ed-title"
                type="text"
                required
                autoFocus
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="ed-slot">Část dne</label>
              <select
                id="ed-slot"
                value={editing.slot}
                onChange={(e) => setEditing({ ...editing, slot: e.target.value as MealSlot })}
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {MEAL_SLOT_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-grid-4">
              <div className="field">
                <label htmlFor="ed-kcal">kcal</label>
                <input
                  id="ed-kcal"
                  type="number"
                  min={0}
                  value={editing.kcal}
                  onChange={(e) => setEditing({ ...editing, kcal: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="ed-p">B (g)</label>
                <input
                  id="ed-p"
                  type="number"
                  min={0}
                  value={editing.proteinG}
                  onChange={(e) => setEditing({ ...editing, proteinG: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="ed-c">S (g)</label>
                <input
                  id="ed-c"
                  type="number"
                  min={0}
                  value={editing.carbsG}
                  onChange={(e) => setEditing({ ...editing, carbsG: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="ed-f">T (g)</label>
                <input
                  id="ed-f"
                  type="number"
                  min={0}
                  value={editing.fatG}
                  onChange={(e) => setEditing({ ...editing, fatG: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                Zrušit
              </button>
              <button type="submit" className="btn btn-primary">
                Uložit změny
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}
