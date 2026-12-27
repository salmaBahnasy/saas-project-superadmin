import test from "node:test";
import assert from "node:assert/strict";
import { companyErrorsBadge, errorKindLabel, errorStepLabel } from "./companyErrors.js";

test("error steps read in plain words", () => {
  assert.equal(errorStepLabel("POST", "/api/orders"), "إضافة · الطلبات");
  assert.equal(errorStepLabel("PATCH", "/api/products/:id"), "تعديل · المنتجات والمخزون");
  assert.equal(errorStepLabel("POST", "/api/company/integrations/:id/test"), "إضافة · ربط المتجر");
  assert.equal(errorStepLabel("POST", "/api/orders/import/jobs"), "إضافة · استيراد الطلبات");
  assert.equal(errorStepLabel("GET", "/api/integrations/whatsapp/health"), "فتح · واتساب");
  assert.equal(errorStepLabel("GET", "/api/something"), "فتح · صفحة تانية");
  assert.equal(errorKindLabel(500), "خطأ عندنا");
  assert.equal(errorKindLabel(422), "بيانات مرفوضة");
});

test("list badge", () => {
  assert.deepEqual(companyErrorsBadge({ last24h: 3, last7d: 5 }), { tone: "danger", label: "3 ايرور آخر 24 ساعة" });
  assert.deepEqual(companyErrorsBadge({ last24h: 0, last7d: 5 }), { tone: "off", label: "5 ايرور الأسبوع ده" });
  assert.equal(companyErrorsBadge({ last24h: 0, last7d: 0 }), null);
  assert.equal(companyErrorsBadge(null), null);
});
