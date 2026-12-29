// Super Admin: is a store / shipping connection still working?
import { formatDateTime } from "./companyErrors.js";

const REASONS = {
  SHOPIFY_CREDENTIALS_INVALID: "شوبيفاي رفض بيانات الربط: التاجر غالبًا شال صلاحية الأب أو غيّر الـ Client Secret أو مسح الأب.",
  SHOPIFY_SCOPE_INSUFFICIENT: "الأب في شوبيفاي ناقصه صلاحيات (زي read_orders).",
  SHOPIFY_SHOP_DOMAIN_MISMATCH: "دومين المتجر مش مطابق للمتجر اللي في شوبيفاي.",
  SHOPIFY_SHOP_DOMAIN_REQUIRED: "دومين المتجر ناقص أو غلط.",
  SHOPIFY_WEBHOOKS_FAILED: "تسجيل الويبهوكس في شوبيفاي فشل، فالطلبات مش هتوصل.",
  SALLA_AUTHORIZATION_REVOKED: "التاجر لغى صلاحية الأب في سلة.",
  SALLA_CREDENTIALS_INVALID: "سلة رفضت بيانات الربط.",
  SALLA_AUTHORIZATION_LEGACY: "ربط سلة قديم ومحتاج يتعمل تاني.",
  ZID_AUTHORIZATION_REVOKED: "التاجر لغى صلاحية الأب في زد.",
  BOSTA_AUTH_FAILED: "بوسطة رفضت مفتاح الـ API المتسجل: غالبًا التاجر غيّره من داشبورد بوسطة.",
  BOSTA_STATUS_CREDENTIALS: "بوسطة رفضت مفتاح الـ API المتسجل.",
  BOSTA_CREDENTIALS_INVALID: "بوسطة رفضت مفتاح الـ API المتسجل.",
  BOSTA_ITEM_ACCOUNT_UNAVAILABLE: "حساب Fulfillment في بوسطة رفض الطلب (المفتاح أو صلاحيات الحساب).",
  BOSTA_LINK_CREDENTIALS: "بيانات ربط بوسطة مرفوضة.",
  SHIPBLU_CREDENTIALS_INVALID: "ShipBlu رفضت مفتاح الـ API المتسجل.",
  JTEXPRESS_CREDENTIALS_INVALID: "حساب J&T ناقص أو بياناته مرفوضة.",
  WUILT_CREDENTIALS_INVALID: "ويلت رفض مفتاح الـ API أو معرّف المتجر: غالبًا التاجر مسح المفتاح أو غيّر صلاحياته.",
  TURBO_CREDENTIALS_INVALID: "تربو رفضت مفتاح الربط أو كود العميل: غالبًا المفتاح اتغيّر عند تربو.",
};

const PROVIDER_NAMES = { shopify: "شوبيفاي", salla: "سلة", zid: "زد", bosta: "بوسطة", shipblu: "ShipBlu", jtexpress: "J&T", easyorders: "EasyOrders", wuilt: "ويلت", turbo: "تربو" };

/** Reason in words for a broken connection. Pure; tested. */
export function brokenReason(health) {
  if (!health || health.status !== "broken") return null;
  return REASONS[health.code] || health.detail || "الربط رجّع خطأ ومحتاج يتعاد.";
}

/** "واقف من 26 ديسمبر ٩:٠٤ م" or "واقف". */
export function brokenSinceLabel(health) {
  if (!health || health.status !== "broken") return null;
  return health.since ? `واقف من ${formatDateTime(health.since)}` : "واقف";
}

/** List badge for companies with stopped connections, e.g. "ربط شوبيفاي واقف". Pure; tested. */
export function brokenIntegrationsBadge(providers) {
  const list = [...new Set((providers || []).filter(Boolean))];
  if (!list.length) return null;
  if (list.length === 1) return `ربط ${PROVIDER_NAMES[list[0]] || list[0]} واقف`;
  return `${list.length} ربط واقفين`;
}
