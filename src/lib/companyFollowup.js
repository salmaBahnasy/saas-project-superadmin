/** Sales follow-up for a company (the «اعلانات مدير» sheet, now in Super Admin). */

export const RESPONSE_OPTIONS = [
  { value: "no_reply_whatsapp_sent", label: "لم يتم الرد وتم ارسال واتس", tone: "muted" },
  { value: "follow_up_later", label: "محتاج متابعة في وقت تاني", tone: "warn" },
  { value: "not_tried_yet", label: "لسه مجربش ومحتاج متابعة", tone: "warn" },
  { value: "needs_demo", label: "محتاج ديمو وشرح", tone: "info" },
  { value: "integrated", label: "تم الربط والانتجريشن", tone: "ok" },
];

export const REGISTRATION_OPTIONS = [
  { value: "subscribed", label: "اشترك", tone: "ok" },
  { value: "trial", label: "لسه تجربة", tone: "info" },
  { value: "not_continuing", label: "مش هيكمل", tone: "danger" },
];

export const INTEREST_OPTIONS = [
  { value: 1, label: "1", tone: "danger" },
  { value: 2, label: "2", tone: "warn" },
  { value: 3, label: "3", tone: "ok" },
];

export function optionLabel(options, value) {
  return options.find((o) => String(o.value) === String(value))?.label || "";
}

export function optionTone(options, value) {
  return options.find((o) => String(o.value) === String(value))?.tone || "muted";
}

function todayYmd(now = new Date()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "overdue" | "today" | "upcoming" | null for the follow-up date. Pure; tested. */
export function followUpDue(followup, now = new Date()) {
  const day = String(followup?.followUpOn || "").slice(0, 10);
  if (!day) return null;
  const today = todayYmd(now);
  if (day < today) return "overdue";
  if (day === today) return "today";
  return "upcoming";
}

export const FOLLOWUP_FILTERS = [
  { key: "all", label: "Follow-up: all" },
  { key: "due", label: "متابعة النهارده أو متأخرة" },
  { key: "none", label: "لسه محدش كلّمه" },
  ...RESPONSE_OPTIONS.map((o) => ({ key: `response:${o.value}`, label: `الرد: ${o.label}` })),
  ...REGISTRATION_OPTIONS.map((o) => ({ key: `registration:${o.value}`, label: `التسجيل: ${o.label}` })),
];

/** Pure; tested. */
export function matchesFollowupFilter(company, key = "all", now = new Date()) {
  const f = company?.followup || {};
  if (!key || key === "all") return true;
  if (key === "due") return ["overdue", "today"].includes(followUpDue(f, now));
  if (key === "none") return !f.contactedOn && !f.response;
  const [field, value] = key.split(":");
  if (field === "response") return f.response === value;
  if (field === "registration") return f.registration === value;
  return true;
}
