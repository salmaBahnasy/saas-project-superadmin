import {
  freeTrialInfo,
  signupAgeLabel,
  signupCountryLabel,
  signupDeviceLabel,
  signupReviewReason,
} from "../../lib/signupInfo";
import { formatDate } from "../../lib/providers";

function Row({ label, children, ltr = false }) {
  return (
    <div className="kv__row">
      <dt>{label}</dt>
      <dd dir={ltr ? "ltr" : "auto"}>{children || <span className="muted">—</span>}</dd>
    </div>
  );
}

/** Where and when the company signed up (Super Admin, read-only). */
export function CompanySignupPanel({ company }) {
  const signup = company.signup;
  const trial = freeTrialInfo(company.created_at);
  const reason = signupReviewReason(signup);
  return (
    <section className="panel stack" dir="rtl" aria-labelledby="company-signup-title">
      <div className="spread">
        <h2 id="company-signup-title">التسجيل</h2>
        {reason ? <span className="badge badge-warn">راجعه</span> : null}
      </div>
      {reason ? <div className="review-note">{reason}</div> : null}
      <dl className="kv">
        <Row label="اتسجلت">{formatDate(company.created_at)}</Row>
        <Row label="من">
          {signupAgeLabel(company.created_at)}
          {trial ? <span className="badge badge-trial">{trial.label}</span> : null}
        </Row>
        <Row label="الجهاز">{signup ? signupDeviceLabel(signup) : null}</Row>
        <Row label="الـ IP" ltr>{signup?.ip}</Row>
        <Row label="الدولة">{signupCountryLabel(signup?.country)}</Row>
        <Row label="الشبكة" ltr>{signup?.network}</Row>
      </dl>
      {signup?.userAgent ? (
        <details className="ua-details">
          <summary>تفاصيل المتصفح</summary>
          <code dir="ltr">{signup.userAgent}</code>
        </details>
      ) : null}
      {!signup ? <p className="muted small">مفيش بيانات تسجيل للشركة دي (اتعملت قبل ما نبدأ نسجّلها).</p> : null}
      {signup?.source === "backfill" ? <p className="muted small">البيانات دي اتجابت من لوجات السيرفر القديمة.</p> : null}
    </section>
  );
}
