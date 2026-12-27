import { useRef, useState, type ChangeEvent } from 'react';
import { CheckCircle2, FileUp, Upload } from 'lucide-react';
import {
  applyFitnessImport,
  parseFitnessFiles,
  type FitnessImportResult,
} from '../lib/fitnessImport';
import type { AppState } from '../lib/types';
import { ModalDialog } from './ModalDialog';

interface FitnessImportModalProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onApplyImport: (nextState: AppState, summaryMsg: string) => void;
}

export function FitnessImportModal({
  open,
  onClose,
  state,
  onApplyImport,
}: FitnessImportModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<FitnessImportResult | null>(null);
  const [busy, setBusy] = useState(false);

  function handleClose() {
    setParsed(null);
    setBusy(false);
    onClose();
  }

  async function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0) return;

    setBusy(true);
    try {
      const payload = await Promise.all(
        fileList.map(async (f) => ({ name: f.name, content: await f.text() }))
      );
      setParsed(parseFitnessFiles(payload));
    } finally {
      setBusy(false);
    }
  }

  function handleConfirm() {
    if (!parsed) return;
    const { nextState, summary } = applyFitnessImport(state, parsed);
    const parts: string[] = [];
    if (summary.stepsUpdated > 0) parts.push(`${summary.stepsUpdated} dní kroků`);
    if (summary.weightsUpdated > 0) parts.push(`${summary.weightsUpdated} vážení`);
    if (summary.sleepUpdated > 0) parts.push(`${summary.sleepUpdated} nocí spánku`);
    if (summary.workoutsAdded > 0) parts.push(`${summary.workoutsAdded} aktivit`);
    const skipNote = summary.workoutsSkipped > 0 ? ` (${summary.workoutsSkipped} duplicit přeskočeno)` : '';
    const msg =
      parts.length > 0
        ? `Importováno: ${parts.join(', ')}${skipNote}.`
        : `Všechna data už byla v aplikaci uložena${skipNote}.`;
    onApplyImport(nextState, msg);
    handleClose();
  }

  const stepsCount = parsed?.dayPatches.filter((p) => p.steps !== undefined).length ?? 0;
  const weightCount = parsed?.dayPatches.filter((p) => p.weightKg !== undefined).length ?? 0;
  const sleepCount = parsed?.dayPatches.filter((p) => p.sleepHours !== undefined).length ?? 0;
  const workoutCount = parsed?.workouts.length ?? 0;
  const hasAnything = stepsCount + weightCount + sleepCount + workoutCount > 0;

  return (
    <ModalDialog open={open} onClose={handleClose} title="Import z Google Fit, Garminu a Stravy">
      <div className="preview-box" style={{ gap: '0.45rem' }}>
        <strong style={{ fontSize: '0.88rem' }}>Jak snadno přetáhnout data z Google Fit (0 Kč)</strong>
        <ol className="coach-list" style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <li>
            Otevři{' '}
            <a
              href="https://takeout.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent)', fontWeight: 600 }}
            >
              Google Takeout
            </a>{' '}
            a zaškrtni jen položku <strong>Fit</strong>.
          </li>
          <li>Po stažení a rozbalení ZIPu vyber soubor <strong>Denní agregace.csv</strong> (nebo <em>Daily activity metrics.csv</em>) případně soubory aktivit <strong>.tcx</strong>.</li>
          <li>Funguje i pro exporty <strong>.tcx</strong> a <strong>.gpx</strong> z Garminu, Stravy, Mapy.cz nebo chytrých hodinek.</li>
        </ol>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tcx,.gpx,text/csv,application/xml,text/xml"
        multiple
        hidden
        onChange={(e) => void handleFiles(e)}
      />

      <button
        type="button"
        className="btn"
        style={{ minHeight: '54px' }}
        disabled={busy}
        onClick={() => fileRef.current?.click()}
      >
        <Upload size={18} />
        {busy ? 'Načítám soubory…' : 'Vybrat soubory (.csv, .tcx, .gpx)'}
      </button>

      {parsed && (
        <div className="stack" style={{ gap: '0.75rem' }}>
          <div className="import-summary-grid">
            <div className="kpi-tile" style={{ padding: '0.7rem 0.85rem' }}>
              <span className="kpi-label">Kroky</span>
              <span className="kpi-value" style={{ fontSize: '1.15rem' }}>{stepsCount} dní</span>
            </div>
            <div className="kpi-tile" style={{ padding: '0.7rem 0.85rem' }}>
              <span className="kpi-label">Váha</span>
              <span className="kpi-value" style={{ fontSize: '1.15rem' }}>{weightCount} záznamů</span>
            </div>
            <div className="kpi-tile" style={{ padding: '0.7rem 0.85rem' }}>
              <span className="kpi-label">Spánek</span>
              <span className="kpi-value" style={{ fontSize: '1.15rem' }}>{sleepCount} nocí</span>
            </div>
            <div className="kpi-tile" style={{ padding: '0.7rem 0.85rem' }}>
              <span className="kpi-label">Aktivity</span>
              <span className="kpi-value" style={{ fontSize: '1.15rem' }}>{workoutCount}×</span>
            </div>
          </div>

          {parsed.warnings.length > 0 && (
            <div className="notice amber" style={{ flexDirection: 'column', gap: '0.25rem' }}>
              {parsed.warnings.slice(0, 4).map((w, i) => (
                <span key={i}>{w}</span>
              ))}
            </div>
          )}

          {hasAnything ? (
            <div className="notice accent">
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              Připraveno ke sloučení ze {parsed.filesProcessed} {parsed.filesProcessed === 1 ? 'souboru' : parsed.filesProcessed <= 4 ? 'souborů' : 'souborů'} bez duplicit.
            </div>
          ) : (
            <div className="notice">V těchto souborech nebyla rozpoznána žádná importovatelná data.</div>
          )}

          <div className="btn-row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={handleClose}>
              Zrušit
            </button>
            <button type="button" className="btn btn-primary" disabled={!hasAnything} onClick={handleConfirm}>
              <FileUp size={16} /> Importovat do Rytmusu
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
