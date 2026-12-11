import { useEffect, useState } from "react";
import { deleteCompanyPermanently, getCompany } from "../../api/companies";
import { canDeletePermanently } from "../../lib/companyDeletion";

/** Permanent company deletion: shows what will be removed and needs the exact slug. */
export function PermanentDeleteCompanyModal({ company, onClose, onDeleted }) {
  const [typedSlug, setTypedSlug] = useState("");
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let mounted = true;
    getCompany(company.id)
      .then((result) => { if (mounted) setUsage(result?.data?.usage || {}); })
      .catch(() => { if (mounted) setUsage({}); });
    return () => { mounted = false; };
  }, [company.id]);

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && !deleting) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleting, onClose]);

  async function submit(event) {
    event.preventDefault();
    if (!canDeletePermanently(company, typedSlug, deleting)) return;
    setDeleting(true);
    setError("");
    try {
      const result = await deleteCompanyPermanently(company.id, typedSlug);
      onDeleted?.(result?.data || { companyId: company.id });
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  const counts = [
    ["Employees", usage?.employees],
    ["Orders", usage?.orders],
    ["Products", usage?.products],
    ["Integrations", usage?.integrations],
  ];

  return (
    <div className="modal-backdrop" onClick={() => { if (!deleting) onClose(); }}>
      <div className="modal modal-danger" role="dialog" aria-modal="true" aria-labelledby="company-deletion-title" onClick={(event) => event.stopPropagation()}>
        <div className="spread">
          <h2 id="company-deletion-title">Delete {company.name} permanently</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={deleting}>Close</button>
        </div>
        <p className="danger-note">
          This removes the company, its employees, and all of its data from the database. It cannot be undone.
        </p>
        <p className="muted small">
          If the company has history that cannot be deleted (returns, refunds), it is archived instead:
          it disappears from Super Admin, nobody can sign in, and its integrations and WhatsApp are turned off.
        </p>
        <div className="delete-counts" aria-live="polite">
          {counts.map(([label, value]) => (
            <div key={label} className="delete-counts__item">
              <span className="muted small">{label}</span>
              <strong>{usage ? Number(value || 0).toLocaleString("en-US") : "…"}</strong>
            </div>
          ))}
        </div>
        {error ? <p className="banner banner-error" role="alert">{error}</p> : null}
        <form className="stack" onSubmit={submit}>
          <label htmlFor="company-deletion-slug">
            Type the company slug to confirm: <code className="slug">{company.slug}</code>
          </label>
          <input
            id="company-deletion-slug"
            className="input"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            value={typedSlug}
            onChange={(event) => setTypedSlug(event.target.value)}
            disabled={deleting}
          />
          <div className="wrap">
            <button className="btn btn-danger-solid" type="submit" disabled={!canDeletePermanently(company, typedSlug, deleting)}>
              {deleting ? "Deleting…" : "Delete permanently"}
            </button>
            <button className="btn btn-secondary" type="button" onClick={onClose} disabled={deleting}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
