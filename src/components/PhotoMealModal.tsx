import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, ExternalLink, ImagePlus, RefreshCw, Sparkles } from 'lucide-react';
import { analyzeMealPhoto, getSavedGeminiKey, saveGeminiKey } from '../lib/aiClient';
import { parseCzechMealText } from '../lib/czechNutrition';
import { prepareMealImage, type PreparedMealImage } from '../lib/imageUtils';
import type { FavoriteMeal, MealEntry, MealSlot, ParsedFoodItem } from '../lib/types';
import { MEAL_SLOT_LABELS } from '../lib/types';
import { ModalDialog } from './ModalDialog';

interface PhotoMealModalProps {
  open: boolean;
  onClose: () => void;
  date: string;
  defaultSlot: MealSlot;
  onSaveMeal: (meal: Omit<MealEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onSaveFavorite: (fav: Omit<FavoriteMeal, 'id' | 'usageCount' | 'createdAt' | 'updatedAt'>) => void;
  onNotify: (msg: string) => void;
}

const SLOTS: MealSlot[] = ['snidane', 'obed', 'vecere', 'svacina'];

export function PhotoMealModal({
  open,
  onClose,
  date,
  defaultSlot,
  onSaveMeal,
  onSaveFavorite,
  onNotify,
}: PhotoMealModalProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const [slot, setSlot] = useState<MealSlot>(defaultSlot);
  const [prepared, setPrepared] = useState<PreparedMealImage | null>(null);
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [needsKey, setNeedsKey] = useState(false);

  const [inlineKey, setInlineKey] = useState('');
  const [offlineText, setOfflineText] = useState('');

  const [title, setTitle] = useState('');
  const [kcal, setKcal] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [carbsG, setCarbsG] = useState('');
  const [fatG, setFatG] = useState('');
  const [fiberG, setFiberG] = useState<number | undefined>(undefined);
  const [items, setItems] = useState<ParsedFoodItem[]>([]);
  const [source, setSource] = useState<MealEntry['source']>('gemini');
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [saveThumb, setSaveThumb] = useState(true);
  const [saveFav, setSaveFav] = useState(false);

  const offlinePreview = useMemo(() => parseCzechMealText(offlineText), [offlineText]);

  useEffect(() => {
    if (open) {
      setSlot(defaultSlot);
      setNeedsKey(!getSavedGeminiKey().key);
    }
  }, [open, defaultSlot]);

  function resetAll() {
    setPrepared(null);
    setHint('');
    setBusy(false);
    setErrorMsg(null);
    setOfflineText('');
    setTitle('');
    setKcal('');
    setProteinG('');
    setCarbsG('');
    setFatG('');
    setFiberG(undefined);
    setItems([]);
    setAiNote(null);
    setSaveThumb(true);
    setSaveFav(false);
  }

  function handleClose() {
    resetAll();
    onClose();
  }

  async function runPhotoAnalysis(img: PreparedMealImage, targetSlot: MealSlot, hintText: string) {
    setBusy(true);
    setErrorMsg(null);
    setAiNote(null);
    try {
      const res = await analyzeMealPhoto(img.analysisBase64, img.mimeType, targetSlot, hintText);
      if (res.needsKey) {
        setNeedsKey(true);
        return;
      }
      if (!res.ok || !res.result) {
        setErrorMsg(res.error ?? 'Analýza se nepodařila.');
        return;
      }
      const r = res.result;
      setTitle(r.title);
      setKcal(String(r.kcal));
      setProteinG(String(r.proteinG));
      setCarbsG(String(r.carbsG));
      setFatG(String(r.fatG));
      setFiberG(r.fiberG);
      setItems(r.items);
      setSource('gemini');
      setAiNote(r.note ?? null);
      setNeedsKey(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setErrorMsg(null);
    try {
      const img = await prepareMealImage(file);
      setPrepared(img);
      const hasKey = Boolean(getSavedGeminiKey().key);
      if (hasKey) {
        setNeedsKey(false);
        await runPhotoAnalysis(img, slot, hint);
      } else {
        setNeedsKey(true);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Fotku se nepodařilo zpracovat.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveInlineKey(e: FormEvent) {
    e.preventDefault();
    const cleaned = inlineKey.trim();
    if (!cleaned) return;
    saveGeminiKey(cleaned, true);
    setInlineKey('');
    setNeedsKey(false);
    if (prepared) {
      await runPhotoAnalysis(prepared, slot, hint);
    }
  }

  function applyOfflineFallback() {
    if (!offlineText.trim() || offlinePreview.items.length === 0) return;
    setTitle(offlinePreview.title || offlineText.trim());
    setKcal(String(offlinePreview.kcal));
    setProteinG(String(offlinePreview.proteinG));
    setCarbsG(String(offlinePreview.carbsG));
    setFatG(String(offlinePreview.fatG));
    setFiberG(offlinePreview.fiberG);
    setItems(offlinePreview.items);
    setSource('czech-db');
    setAiNote('Odhad spočítán offline z české databáze potravin.');
  }

  function handleSaveMeal(e: FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numKcal = Math.round(Number(kcal));
    if (!cleanTitle || !Number.isFinite(numKcal) || numKcal < 0) return;

    const p = Math.max(0, Math.round(Number(proteinG) || 0));
    const c = Math.max(0, Math.round(Number(carbsG) || 0));
    const f = Math.max(0, Math.round(Number(fatG) || 0));

    onSaveMeal({
      date,
      slot,
      title: cleanTitle,
      rawInput: hint.trim() || offlineText.trim() || undefined,
      kcal: numKcal,
      proteinG: p,
      carbsG: c,
      fatG: f,
      fiberG,
      items: items.length > 0 ? items : undefined,
      photoThumb: saveThumb && prepared ? prepared.thumbDataUrl : undefined,
      source,
    });

    if (saveFav) {
      onSaveFavorite({
        title: cleanTitle,
        defaultSlot: slot,
        kcal: numKcal,
        proteinG: p,
        carbsG: c,
        fatG: f,
        fiberG,
      });
    }

    onNotify(`Jídlo z fotky zapsáno: ${numKcal} kcal`);
    handleClose();
  }

  return (
    <ModalDialog open={open} onClose={handleClose} title="Zapsat jídlo z fotky">
      <div className="segmented" role="group" aria-label="Část dne">
        {SLOTS.map((s) => (
          <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)}>
            {MEAL_SLOT_LABELS[s]}
          </button>
        ))}
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => void handleFileChange(e)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => void handleFileChange(e)}
      />

      {!prepared ? (
        <div className="photo-drop-actions">
          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: '54px' }}
            onClick={() => cameraRef.current?.click()}
          >
            <Camera size={18} /> Vyfotit jídlo
          </button>
          <button
            type="button"
            className="btn"
            style={{ minHeight: '54px' }}
            onClick={() => galleryRef.current?.click()}
          >
            <ImagePlus size={18} /> Vybrat z galerie
          </button>
          <p className="muted" style={{ fontSize: '0.82rem', gridColumn: '1 / -1', textAlign: 'center' }}>
            Fotka se v telefonu automaticky zmenší — šetří data i místo a nikam se trvale neukládá.
          </p>
        </div>
      ) : (
        <div className="stack" style={{ gap: '0.8rem' }}>
          <div className="photo-preview-wrap">
            <img src={prepared.thumbDataUrl} alt="Náhled vyfoceného jídla" className="photo-preview" />
            <div className="btn-row" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn-sm" onClick={() => cameraRef.current?.click()}>
                <Camera size={14} /> Vyfotit znovu
              </button>
              <button type="button" className="btn btn-sm" onClick={() => galleryRef.current?.click()}>
                <ImagePlus size={14} /> Jiná fotka
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="photo-hint">Upřesnění (volitelné)</label>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <input
                id="photo-hint"
                type="text"
                placeholder="Např. asi 180 g kuřete, bez omáčky"
                value={hint}
                onChange={(e) => setHint(e.target.value)}
              />
              {!needsKey && (
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => void runPhotoAnalysis(prepared, slot, hint)}
                >
                  <RefreshCw size={14} />
                  {busy ? 'Analyzuji…' : 'Znovu'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {busy && (
        <div className="notice accent" role="status">
          <Sparkles size={16} />
          Rozpoznávám jídlo a odhaduji gramáže…
        </div>
      )}

      {errorMsg && (
        <div className="notice danger" role="alert">
          {errorMsg}
        </div>
      )}

      {needsKey && (
        <div className="preview-box" style={{ gap: '0.65rem' }}>
          <strong style={{ fontSize: '0.88rem' }}>Automatické rozpoznání z fotky (0 Kč)</strong>
          <p className="muted" style={{ fontSize: '0.81rem' }}>
            Pro čtení fotky stačí jednorázově vložit bezplatný Gemini API klíč z Google AI Studio (bez platební karty).
          </p>
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm"
            style={{ alignSelf: 'flex-start' }}
          >
            <ExternalLink size={14} /> Získat klíč zdarma v AI Studio
          </a>
          <form onSubmit={(e) => void handleSaveInlineKey(e)} style={{ display: 'flex', gap: '0.45rem' }}>
            <label htmlFor="inline-gemini-key" className="visually-hidden">
              Gemini API klíč
            </label>
            <input
              id="inline-gemini-key"
              type="password"
              placeholder="AIza…"
              value={inlineKey}
              onChange={(e) => setInlineKey(e.target.value)}
              autoComplete="off"
              style={{ minHeight: '42px' }}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
              disabled={!inlineKey.trim()}
            >
              Uložit klíč
            </button>
          </form>

          {prepared && (
            <>
              <div className="divider" />
              <div className="field">
                <label htmlFor="photo-offline-text">Nebo bez klíče — dopiš, co je na fotce</label>
                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <input
                    id="photo-offline-text"
                    type="text"
                    placeholder="Např. kuřecí prsa, brambory, salát"
                    value={offlineText}
                    onChange={(e) => setOfflineText(e.target.value)}
                    style={{ minHeight: '42px' }}
                  />
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ flexShrink: 0, whiteSpace: 'nowrap' }}
                    disabled={!offlineText.trim()}
                    onClick={applyOfflineFallback}
                  >
                    Odhadnout
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {(title || kcal) && (
        <form className="stack" style={{ gap: '0.75rem' }} onSubmit={handleSaveMeal}>
          {aiNote && <div className="notice accent">{aiNote}</div>}

          {items.length > 0 && (
            <div className="preview-box">
              <strong style={{ fontSize: '0.84rem' }}>Rozpoznané položky</strong>
              {items.map((it, idx) => (
                <div className="preview-item" key={`${it.name}-${idx}`}>
                  <span>
                    {it.name} <span className="subtle">· {it.portion}</span>
                  </span>
                  <span className="mono muted" style={{ fontSize: '0.8rem' }}>
                    {it.kcal} kcal · {Math.round(it.proteinG)} g B
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="field">
            <label htmlFor="pm-title">Název jídla (můžeš upravit)</label>
            <input
              id="pm-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="form-grid-4">
            <div className="field">
              <label htmlFor="pm-kcal">kcal</label>
              <input
                id="pm-kcal"
                type="number"
                min={0}
                required
                value={kcal}
                onChange={(e) => setKcal(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pm-p">B (g)</label>
              <input
                id="pm-p"
                type="number"
                min={0}
                value={proteinG}
                onChange={(e) => setProteinG(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pm-c">S (g)</label>
              <input
                id="pm-c"
                type="number"
                min={0}
                value={carbsG}
                onChange={(e) => setCarbsG(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pm-f">T (g)</label>
              <input
                id="pm-f"
                type="number"
                min={0}
                value={fatG}
                onChange={(e) => setFatG(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {prepared && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={saveThumb} onChange={(e) => setSaveThumb(e.target.checked)} />
                Uložit malou miniaturu fotky k záznamu
              </label>
            )}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
              <input type="checkbox" checked={saveFav} onChange={(e) => setSaveFav(e.target.checked)} />
              Přidat i do oblíbených jídel
            </label>
          </div>

          <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={handleClose}>
              Zrušit
            </button>
            <button type="submit" className="btn btn-primary">
              Uložit jídlo
            </button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
