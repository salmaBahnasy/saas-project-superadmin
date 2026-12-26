import { useState } from "react";
import { setCompanyNote } from "../../api/companies";

export const COMPANY_NOTE_MAX = 2000;

/** Modal to write / edit / clear the platform note of a company. */
export function CompanyNoteModal({ company, onClose, onSaved }) {
  const [note, setNote] = useState(company.note || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(value) {
    setSaving(true);
    setError("");
    try {
      const result = await setCompanyNote(company.id, value);
      onSaved({ note: result.data?.note ?? null, noteUpdatedAt: result.data?.noteUpdatedAt ?? null });
      onClose();
    } catch (err) {
      setError(err.message || "Could not save the note");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={() => { if (!saving) onClose(); }}>
      <div
        className="modal modal-note"
        role="dialog"
        aria-modal="true"
        aria-labelledby="company-note-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="spread">
          <h2 id="company-note-title">Note · {company.name}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>Close</button>
        </div>
        <p className="muted small">Internal note for the platform team. The company never sees it.</p>
        <textarea
          className="input note-textarea"
          dir="auto"
          rows={6}
          maxLength={COMPANY_NOTE_MAX}
          value={note}
          autoFocus
          placeholder="e.g. Called the owner, wants help connecting Bosta"
          onChange={(event) => setNote(event.target.value)}
        />
        <div className="spread note-footer">
          <span className="muted small">{note.length} / {COMPANY_NOTE_MAX}</span>
          <div className="note-actions">
            {company.note ? (
              <button type="button" className="btn btn-ghost" disabled={saving} onClick={() => void save("")}>
                Clear note
              </button>
            ) : null}
            <button type="button" className="btn btn-primary" disabled={saving || note.trim() === (company.note || "")} onClick={() => void save(note)}>
              {saving ? "Saving…" : "Save note"}
            </button>
          </div>
        </div>
        {error ? <p className="danger-note" role="alert">{error}</p> : null}
      </div>
    </div>
  );
}

/** Table cell: empty until a note exists; clicking opens the modal. */
export function CompanyNoteCell({ company, onEdit }) {
  return (
    <button
      type="button"
      className={`note-cell${company.note ? " has-note" : ""}`}
      title={company.note || "Add note"}
      aria-label={company.note ? `Edit note for ${company.name}` : `Add note for ${company.name}`}
      onClick={() => onEdit(company)}
      dir="auto"
    >
      {company.note || <span className="note-cell__empty">+ Note</span>}
    </button>
  );
}

/** Company details: shows the note and lets the admin add / edit it. */
export function CompanyNotePanel({ company, onSaved }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="panel stack">
      <div className="spread">
        <h2>Note</h2>
        <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
          {company.note ? "Edit note" : "Add note"}
        </button>
      </div>
      {company.note ? (
        <>
          <p className="note-panel__text" dir="auto">{company.note}</p>
          {company.noteUpdatedAt ? (
            <span className="muted small">Updated {new Date(company.noteUpdatedAt).toLocaleString()}</span>
          ) : null}
        </>
      ) : (
        <p className="muted">No note yet. Only the platform team sees notes.</p>
      )}
      {open ? <CompanyNoteModal company={company} onClose={() => setOpen(false)} onSaved={onSaved} /> : null}
    </section>
  );
}
