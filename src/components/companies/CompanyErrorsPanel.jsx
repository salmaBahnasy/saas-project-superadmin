import { useEffect, useState } from "react";
import { getCompanyErrors } from "../../api/companies";
import { errorKindLabel, errorStepLabel, formatDateTime } from "../../lib/companyErrors";
import { Banner } from "../ui/Feedback.jsx";

/** Errors the company's users hit in the dashboard (newest first). */
export function CompanyErrorsPanel({ companyId }) {
  const [state, setState] = useState({ loading: true, rows: [], error: "" });

  useEffect(() => {
    const controller = new AbortController();
    getCompanyErrors(companyId, { signal: controller.signal })
      .then((res) => setState({ loading: false, rows: res.data || [], error: "" }))
      .catch((err) => {
        if (!controller.signal.aborted) setState({ loading: false, rows: [], error: err.message });
      });
    return () => controller.abort();
  }, [companyId]);

  return (
    <section className="company-panel panel table-wrap" role="tabpanel" id="company-panel-errors" aria-labelledby="company-tab-errors" dir="rtl">
      <div className="company-panel__intro">
        <h2>الأخطاء</h2>
        <p className="muted">
          أي خطوة عملها حد من الشركة في الداشبورد ورجعت بخطأ. الخطأ اللي يتكرر في نفس اليوم بيتجمع في سطر واحد مع عدد المرات.
        </p>
      </div>
      {state.error ? <Banner>{state.error}</Banner> : null}
      {state.loading ? <p className="muted empty">بيحمّل…</p> : null}
      {!state.loading && !state.error && state.rows.length === 0 ? (
        <p className="empty">مفيش أخطاء للشركة دي.</p>
      ) : null}
      {state.rows.length ? (
        <table className="errors-table">
          <thead>
            <tr>
              <th>آخر مرة</th>
              <th>الخطوة</th>
              <th>الرسالة اللي ظهرت</th>
              <th>النوع</th>
              <th>المرات</th>
              <th>الموظف</th>
            </tr>
          </thead>
          <tbody>
            {state.rows.map((row) => (
              <tr key={row.id}>
                <td className="nowrap">{formatDateTime(row.lastSeenAt)}</td>
                <td>
                  <div>{errorStepLabel(row.method, row.route)}</div>
                  <code className="muted small" dir="ltr">{row.method} {row.route}</code>
                </td>
                <td>
                  <div dir="auto">{row.message || <span className="muted">—</span>}</div>
                  {row.code ? <code className="muted small" dir="ltr">{row.code}</code> : null}
                </td>
                <td>
                  <span className={`badge ${row.status >= 500 ? "badge-danger" : "badge-warn"}`}>
                    {errorKindLabel(row.status)} · {row.status}
                  </span>
                </td>
                <td>{row.hits}</td>
                <td dir="auto">{row.employeeName || <span className="muted">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
