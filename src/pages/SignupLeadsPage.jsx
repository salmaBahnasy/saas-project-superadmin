import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listSignupLeads, updateSignupLead } from "../api/signupLeads";
import { Banner } from "../components/ui/Feedback.jsx";
import { formatDate } from "../lib/providers";
import { LEAD_FILTERS, leadStageLabel, whatsappLink } from "../lib/signupLeads";
import { getLastSeen, isNewSince, markSeen } from "../lib/newItems";
import { getPlatformUser } from "../auth/session";

function LeadNote({ lead, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(lead.note || "");
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const result = await updateSignupLead(lead.id, { note });
      onSaved(result.data);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button type="button" className="btn btn-ghost btn-small lead-note" onClick={() => setEditing(true)}>
        {lead.note || "Add note"}
      </button>
    );
  }
  return (
    <div className="lead-note__edit">
      <textarea value={note} maxLength={1000} rows={2} onChange={(e) => setNote(e.target.value)} />
      <div className="lead-note__actions">
        <button type="button" className="btn btn-primary btn-small" onClick={save} disabled={saving}>
          Save
        </button>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditing(false)} disabled={saving}>
          Cancel
        </button>
      </div>
    </div>
  );
}

export function SignupLeadsPage() {
  const [status, setStatus] = useState("incomplete");
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  // Signups newer than the last visit get a "New" chip; opening the page clears the sidebar badge.
  const [seenSince] = useState(() => {
    const user = getPlatformUser();
    return getLastSeen("signups", user?.id || user?.email || "");
  });
  useEffect(() => {
    const user = getPlatformUser();
    markSeen("signups", user?.id || user?.email || "");
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    listSignupLeads({ status, signal: controller.signal })
      .then((result) => setRows(result.data || []))
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [status]);

  function replace(updated) {
    setRows((current) => current.map((row) => (row.id === updated.id ? updated : row)));
  }

  async function toggleContacted(lead) {
    try {
      const result = await updateSignupLead(lead.id, { contacted: !lead.contactedAt });
      replace(result.data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="stack">
      <div>
        <p className="eyebrow">Signups</p>
        <h1>Incomplete signups</h1>
        <p className="muted">
          People who entered their name and phone on the signup page but did not create their company yet.
        </p>
      </div>
      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Status">
          {LEAD_FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={status === tab.key}
              className={`segmented__item${status === tab.key ? " is-active" : ""}`}
              onClick={() => {
                if (tab.key === status) return;
                setLoading(true);
                setError("");
                setStatus(tab.key);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      {error ? <Banner>{error}</Banner> : null}
      {loading ? (
        <p className="muted">Loading signups…</p>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Started</th>
                <th>Stage</th>
                <th>Contacted</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((lead) => (
                <tr key={lead.id} className={isNewSince(lead, seenSince) ? "row-new" : undefined}>
                  <td>
                    {lead.name}
                    {isNewSince(lead, seenSince) ? <span className="new-chip">New</span> : null}
                    {lead.product === "whatsapp" ? <span className="badge badge-ok lead-product">WhatsApp</span> : null}
                  </td>
                  <td>
                    <span dir="ltr">{lead.phone}</span>
                    <div className="lead-actions">
                      <a className="btn btn-secondary btn-small" href={whatsappLink(lead.phone)} target="_blank" rel="noreferrer">
                        WhatsApp
                      </a>
                      <a className="btn btn-ghost btn-small" href={`tel:${lead.phone}`}>
                        Call
                      </a>
                    </div>
                  </td>
                  <td>{lead.email || <span className="muted">—</span>}</td>
                  <td>{formatDate(lead.createdAt)}</td>
                  <td>
                    {lead.completedAt && lead.companyId ? (
                      <Link to={`/platform/companies/${lead.companyId}`}>Signed up</Link>
                    ) : (
                      <span className={`badge ${lead.stage === "account" ? "badge-warn" : "badge-off"}`}>
                        {leadStageLabel(lead)}
                      </span>
                    )}
                  </td>
                  <td>
                    <label className="lead-contacted">
                      <input type="checkbox" checked={Boolean(lead.contactedAt)} onChange={() => toggleContacted(lead)} />
                      {lead.contactedAt ? formatDate(lead.contactedAt) : "Not yet"}
                    </label>
                  </td>
                  <td>
                    <LeadNote lead={lead} onSaved={replace} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? <p className="empty">No signups here.</p> : null}
        </div>
      )}
    </div>
  );
}
