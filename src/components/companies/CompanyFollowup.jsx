import { useState } from "react";
import { setCompanyFollowup } from "../../api/companies";
import {
  INTEREST_OPTIONS,
  REGISTRATION_OPTIONS,
  RESPONSE_OPTIONS,
  followUpDue,
  optionTone,
} from "../../lib/companyFollowup.js";

/**
 * One follow-up field, edited in place (table cell or details panel). Saves on
 * change and hands the new follow-up back with onSaved({ followup }).
 */
export function FollowupField({ company, field, onSaved, compact = false }) {
  const followup = company.followup || {};
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState(null);

  async function save(value) {
    const current = followup[field] ?? "";
    if (String(value ?? "") === String(current)) return;
    setSaving(true);
    setError("");
    try {
      const result = await setCompanyFollowup(company.id, { [field]: value === "" ? null : value });
      onSaved({ followup: result.data?.followup || { ...followup, [field]: value || null } });
    } catch (err) {
      setError(err.message || "Could not save");
    } finally {
      setSaving(false);
      setDraft(null);
    }
  }

  const common = {
    disabled: saving,
    title: error || undefined,
    "aria-invalid": error ? "true" : undefined,
  };
  const cls = (extra = "") => `followup-input${compact ? " followup-input--compact" : ""}${error ? " is-error" : ""}${extra}`;

  if (field === "response" || field === "registration" || field === "interest") {
    const options = field === "response" ? RESPONSE_OPTIONS : field === "registration" ? REGISTRATION_OPTIONS : INTEREST_OPTIONS;
    const value = followup[field] ?? "";
    return (
      <select
        {...common}
        dir="rtl"
        className={cls(` followup-tone--${value === "" ? "empty" : optionTone(options, value)}`)}
        value={String(value)}
        onChange={(event) => void save(field === "interest" && event.target.value ? Number(event.target.value) : event.target.value)}
      >
        <option value="">—</option>
        {options.map((o) => <option key={o.value} value={String(o.value)}>{o.label}</option>)}
      </select>
    );
  }
  if (field === "contactedOn" || field === "followUpOn") {
    const due = field === "followUpOn" ? followUpDue(followup) : null;
    return (
      <input
        {...common}
        type="date"
        className={cls(due ? ` followup-due--${due}` : "")}
        value={followup[field] || ""}
        onChange={(event) => void save(event.target.value)}
      />
    );
  }
  // industry: free text, saved on blur / Enter.
  const value = draft ?? (followup.industry || "");
  return (
    <input
      {...common}
      dir="auto"
      className={cls()}
      value={value}
      maxLength={120}
      placeholder="—"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => { if (draft != null) void save(draft.trim()); }}
      onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
    />
  );
}

const PANEL_FIELDS = [
  ["industry", "المجال"],
  ["contactedOn", "تاريخ التواصل"],
  ["response", "الرد"],
  ["interest", "درجة الاهتمام (1–3)"],
  ["followUpOn", "تاريخ المتابعة"],
  ["registration", "التسجيل"],
];

/** Company details: the whole follow-up, editable. */
export function CompanyFollowupPanel({ company, onSaved }) {
  const due = followUpDue(company.followup);
  return (
    <section className="panel stack followup-panel" dir="rtl">
      <div className="spread">
        <h2>المتابعة</h2>
        {due === "overdue" ? <span className="badge badge-danger">المتابعة متأخرة</span> : null}
        {due === "today" ? <span className="badge badge-warn">متابعة النهارده</span> : null}
      </div>
      <dl className="kv followup-kv">
        {PANEL_FIELDS.map(([field, label]) => (
          <div key={field} className="kv__row">
            <dt>{label}</dt>
            <dd><FollowupField company={company} field={field} onSaved={onSaved} /></dd>
          </div>
        ))}
      </dl>
      <p className="muted small">بيتحفظ أول ما تغيّر أي خانة. الملاحظات في خانة الـ Note.</p>
    </section>
  );
}
