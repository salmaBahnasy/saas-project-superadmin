// Super Admin: how long ago a company signed up, and where it signed up from.

const DAY_MS = 86400000;

function cairoDayNumber(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" })
    .format(date).split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

function countLabel(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  return n <= 10 ? `${n} ${few}` : `${n} ${many}`;
}

/** "النهارده", "يوم", "يومين", "5 أيام", "12 يوم", "شهر", "شهرين و 5 أيام", "سنة و شهر و 10 أيام" (30-day months, Cairo days). */
export function signupAgeLabel(createdAt, now = Date.now()) {
  const start = cairoDayNumber(createdAt);
  const today = cairoDayNumber(now);
  if (start == null || today == null) return "—";
  const days = Math.max(0, today - start);
  if (days === 0) return "النهارده";
  const totalMonths = Math.floor(days / 30);
  const restDays = days % 30;
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts = [];
  if (years) parts.push(countLabel(years, "سنة", "سنتين", "سنين", "سنة"));
  if (months) parts.push(countLabel(months, "شهر", "شهرين", "شهور", "شهر"));
  if (restDays) parts.push(countLabel(restDays, "يوم", "يومين", "أيام", "يوم"));
  return parts.join(" و ");
}

export const FREE_TRIAL_DAYS = 14;

/** During the 14-day free trial: { daysLeft, label }; otherwise null. */
export function freeTrialInfo(createdAt, now = Date.now()) {
  const days = signupAgeDays(createdAt, now);
  if (days == null || days >= FREE_TRIAL_DAYS) return null;
  const daysLeft = FREE_TRIAL_DAYS - days;
  return { daysLeft, label: `فترة تجريبية · فاضل ${countLabel(daysLeft, "يوم", "يومين", "أيام", "يوم")}` };
}

/** Days since signup (Cairo days), for sorting. */
export function signupAgeDays(createdAt, now = Date.now()) {
  const start = cairoDayNumber(createdAt);
  const today = cairoDayNumber(now);
  return start == null || today == null ? null : Math.max(0, today - start);
}

const OS_LABELS = { ios: "آيفون", android: "أندرويد", windows: "Windows", mac: "Mac", linux: "Linux", other: "جهاز تاني" };
const APP_LABELS = { facebook: "من فيسبوك", instagram: "من إنستجرام" };

/** "موبايل · أندرويد · من فيسبوك" / "كمبيوتر · Windows", or "—" when unknown. */
export function signupDeviceLabel(signup) {
  const device = signup?.device;
  if (!device?.kind) return "—";
  const parts = [device.kind === "mobile" ? "موبايل" : "كمبيوتر"];
  if (device.os) parts.push(OS_LABELS[device.os] || device.os);
  if (device.inApp) parts.push(APP_LABELS[device.inApp] || device.inApp);
  return parts.join(" · ");
}

/** "48.45.185.2 · US · Microsoft" (what is known). */
export function signupNetworkLabel(signup) {
  if (!signup) return "";
  return [signup.ip, signup.country, signup.network].filter(Boolean).join(" · ");
}

const COUNTRY_LABELS = { EG: "مصر", SA: "السعودية", AE: "الإمارات", US: "أمريكا", GB: "بريطانيا", DE: "ألمانيا", FR: "فرنسا", NL: "هولندا", TR: "تركيا", KW: "الكويت", QA: "قطر", JO: "الأردن", LY: "ليبيا", MA: "المغرب" };

/** "مصر (EG)", the raw code for others, or null. */
export function signupCountryLabel(country) {
  if (!country) return null;
  const code = String(country).toUpperCase();
  return COUNTRY_LABELS[code] ? `${COUNTRY_LABELS[code]} (${code})` : code;
}

/** Why «راجعه» shows, in words; null when it doesn't. */
export function signupReviewReason(signup) {
  if (!signup?.needsReview) return null;
  return signup.country
    ? "سجّل من كمبيوتر (مش من إعلان على الموبايل) ومن بره مصر."
    : "سجّل من كمبيوتر (مش من إعلان على الموبايل) ودولته لسه مش معروفة.";
}
