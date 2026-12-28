import { Sparkles } from 'lucide-react';
import {
  FOOD_CATEGORY_PRESETS,
  type FoodCategoryPreset,
  type ParsedMealResult,
} from '../lib/czechNutrition';

export interface UnmatchedOverride {
  kcal: number;
  p: number;
  c: number;
  f: number;
}

export function applyUnmatchedPreset(
  parsed: ParsedMealResult,
  override: UnmatchedOverride | null
): ParsedMealResult {
  if (!override || parsed.unmatchedCount === 0) return parsed;
  const items = parsed.items.map((it) =>
    it.matched
      ? it
      : {
          ...it,
          kcal: override.kcal,
          proteinG: override.p,
          carbsG: override.c,
          fatG: override.f,
          portion: `vybraný odhad ~${override.kcal} kcal`,
        }
  );
  const totals = items.reduce(
    (acc, it) => ({
      kcal: acc.kcal + it.kcal,
      proteinG: acc.proteinG + it.proteinG,
      carbsG: acc.carbsG + it.carbsG,
      fatG: acc.fatG + it.fatG,
      fiberG: acc.fiberG + it.fiberG,
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 }
  );
  return {
    ...parsed,
    items,
    kcal: Math.round(totals.kcal),
    proteinG: Math.round(totals.proteinG),
    carbsG: Math.round(totals.carbsG),
    fatG: Math.round(totals.fatG),
    fiberG: Math.round(totals.fiberG),
  };
}

interface MealPreviewBoxProps {
  parsed: ParsedMealResult;
  scale: number;
  onChangeScale: (next: number) => void;
  customUnmatchedKcal: number | null;
  onChangeUnmatchedKcal: (kcal: number | null, macros?: { p: number; c: number; f: number }) => void;
  hasGeminiKey: boolean;
  onOpenSettings?: () => void;
}

const DEFAULT_SCALE_OPTIONS = [
  { label: 'Fakt málo', value: 0.3 },
  { label: 'Malá', value: 0.6 },
  { label: 'Běžná', value: 1 },
  { label: 'Velká', value: 1.5 },
];

const FINE_TUNE_OPTIONS = [
  { label: 'Ještě méně', value: 0.7 },
  { label: 'Tak akorát', value: 1 },
  { label: 'Trochu víc', value: 1.4 },
];

export function MealPreviewBox({
  parsed,
  scale,
  onChangeScale,
  customUnmatchedKcal,
  onChangeUnmatchedKcal,
  hasGeminiKey,
  onOpenSettings,
}: MealPreviewBoxProps) {
  if (parsed.items.length === 0) {
    if (!parsed.note) return null;
    return (
      <div className="preview-box" role="status" aria-live="polite">
        <span className="muted" style={{ fontSize: '0.84rem' }}>
          {parsed.note}
        </span>
      </div>
    );
  }

  const showPortionControls = !parsed.hasExplicitQuantity;
  const portionOptions = parsed.detectedModifierLabel ? FINE_TUNE_OPTIONS : DEFAULT_SCALE_OPTIONS;

  function handlePresetClick(preset: FoodCategoryPreset) {
    if (customUnmatchedKcal === preset.kcal) {
      onChangeUnmatchedKcal(null);
    } else {
      onChangeUnmatchedKcal(preset.kcal, { p: preset.p, c: preset.c, f: preset.f });
    }
  }

  return (
    <div className="preview-box" role="status" aria-live="polite">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.88rem' }}>{parsed.title}</strong>
          {hasGeminiKey && (
            <span className="tag accent" style={{ fontSize: '0.72rem' }}>
              <Sparkles size={11} /> Zpřesní Gemini AI
            </span>
          )}
        </div>
        <span className="mono macro-meta" style={{ fontSize: '0.84rem', fontWeight: 500 }}>
          <span>{parsed.kcal} kcal</span>
          <span>B {parsed.proteinG} g</span>
          <span>S {parsed.carbsG} g</span>
          <span>T {parsed.fatG} g</span>
        </span>
      </div>

      {parsed.items.map((it, idx) => (
        <div className="preview-item" key={`${it.name}-${idx}`}>
          <span>
            {it.name} <span className="subtle">({it.portion})</span>
            {!it.matched && (
              <span className="tag amber" style={{ marginInlineStart: '0.4rem' }}>
                rychlý odhad
              </span>
            )}
          </span>
          <span className="mono muted" style={{ fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
            {it.kcal} kcal, {Math.round(it.proteinG)} g B
          </span>
        </div>
      ))}

      {showPortionControls && (
        <div className="preview-controls" role="group" aria-label="Upravit velikost porce">
          <span className="preview-controls-label">
            {parsed.detectedModifierLabel
              ? `Porce: ${parsed.detectedModifierLabel}`
              : 'Velikost porce:'}
          </span>
          <div className="portion-chip-row">
            {portionOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={Math.abs(scale - opt.value) < 0.01}
                className={`portion-chip${Math.abs(scale - opt.value) < 0.01 ? ' active' : ''}`}
                onClick={() => onChangeScale(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {parsed.unmatchedCount > 0 && (
        <div className="preview-controls" style={{ paddingTop: '0.45rem', borderTop: '1px solid var(--border)' }}>
          <span className="preview-controls-label">Neznámé v offline databázi: vyber rychlý odhad</span>
          <div className="portion-chip-row">
            {FOOD_CATEGORY_PRESETS.map((preset) => {
              const active = customUnmatchedKcal === preset.kcal;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  className={`portion-chip${active ? ' active' : ''}`}
                  onClick={() => handlePresetClick(preset)}
                >
                  {preset.label} ~{preset.kcal} kcal
                </button>
              );
            })}
          </div>
          {!hasGeminiKey && (
            <p className="subtle" style={{ fontSize: '0.76rem', margin: '0.1rem 0 0' }}>
              Pro přesný odhad libovolných vět nebo fotek můžeš{' '}
              {onOpenSettings ? (
                <button type="button" className="inline-link-btn" onClick={onOpenSettings}>
                  v Režimu přidat bezplatný Gemini klíč (0 Kč)
                </button>
              ) : (
                'v Režimu přidat bezplatný Gemini klíč (0 Kč)'
              )}
              .
            </p>
          )}
        </div>
      )}
    </div>
  );
}
