// Super Admin: how long ago a company signed up, and where it signed up from.

const DAY_MS = 86400000;

function cairoDayNumber(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" })
    .format(date).split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

/** "النهارده", "1 يوم", "14 يوم", "شهر", "شهر و 2 يوم", "2 شهر", "سنة و 3 شهر"… (30-day months, Cairo days). */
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
  if (years) parts.push(years === 1 ? "سنة" : `${years} سنة`);
  if (months) parts.push(months === 1 ? "شهر" : `${months} شهر`);
  if (restDays) parts.push(`${restDays} يوم`);
  return parts.join(" و ");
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
