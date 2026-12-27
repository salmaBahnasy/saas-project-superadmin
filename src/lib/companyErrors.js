// Super Admin: dashboard errors a company hit, in plain words.

const AREAS = [
  [/^\/api\/orders\/import|^\/api\/import-sources/, "استيراد الطلبات"],
  [/^\/api\/orders\/[^/]+\/(send-to|bosta|ship)/, "شحن الطلب"],
  [/^\/api\/(orders|added-orders)/, "الطلبات"],
  [/^\/api\/returns|^\/api\/exchanges/, "المرتجعات والاستبدال"],
  [/^\/api\/products/, "المنتجات والمخزون"],
  [/^\/api\/locations/, "المخازن"],
  [/^\/api\/company\/integrations|^\/api\/integrations\/(salla|zid|shopify)|^\/api\/salla|^\/api\/easyorder/, "ربط المتجر"],
  [/^\/api\/whatsapp-campaigns/, "حملات واتساب"],
  [/^\/api\/integrations\/whatsapp/, "واتساب"],
  [/^\/api\/(bosta|shipblu|jtexpress)/, "شركة الشحن"],
  [/^\/api\/employees/, "الموظفين"],
  [/^\/api\/(costs|accounts)/, "الحسابات والمصاريف"],
  [/^\/api\/analytics/, "التقارير"],
  [/^\/api\/customer-service/, "خدمة العملاء"],
  [/^\/api\/ai/, "المساعد الذكي"],
  [/^\/api\/company/, "إعدادات الشركة"],
];

const ACTIONS = { GET: "فتح", POST: "إضافة", PUT: "تعديل", PATCH: "تعديل", DELETE: "حذف" };

/** "إضافة · الطلبات" from POST /api/orders. Pure; tested. */
export function errorStepLabel(method, route) {
  const area = AREAS.find(([pattern]) => pattern.test(String(route || "")))?.[1] || "صفحة تانية";
  const action = ACTIONS[String(method || "").toUpperCase()] || method || "";
  return action ? `${action} · ${area}` : area;
}

/** "خطأ في السيرفر" for 5xx, "طلب مرفوض" for 4xx. Pure; tested. */
export function errorKindLabel(status) {
  const n = Number(status);
  if (n >= 500) return "خطأ عندنا";
  if (n === 403) return "مش مسموح";
  if (n === 404) return "مش موجود";
  if (n === 409) return "تعارض";
  if (n === 429) return "طلبات كتير";
  if (n >= 400) return "بيانات مرفوضة";
  return String(status || "");
}

/** List badge: { tone, label } or null when the company had no errors this week. */
export function companyErrorsBadge(errors) {
  if (errors?.last24h > 0) return { tone: "danger", label: `${errors.last24h} ايرور آخر 24 ساعة` };
  if (errors?.last7d > 0) return { tone: "off", label: `${errors.last7d} ايرور الأسبوع ده` };
  return null;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    timeZone: "Africa/Cairo", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
  }).format(date);
}
