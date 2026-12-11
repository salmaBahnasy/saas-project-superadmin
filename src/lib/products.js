// Which product a company subscribed to (companies.product).
export const PRODUCTS = [
  { key: "modeer", label: "Modeer", description: "Full ERP: orders, stock, shipping, accounts." },
  { key: "whatsapp", label: "Modeer WhatsApp", description: "WhatsApp confirmations, chats and shipping updates only." },
];

export function normalizeProduct(value) {
  return String(value ?? "").trim().toLowerCase() === "whatsapp" ? "whatsapp" : "modeer";
}

export function productLabel(value) {
  const key = normalizeProduct(value);
  return PRODUCTS.find((product) => product.key === key).label;
}

export function normalizeStatus(company) {
  const status = String(company?.account_status || "").trim().toLowerCase();
  if (status) return status;
  return company?.is_active === false ? "suspended" : "active";
}

export const STATUS_FILTERS = [
  { key: "all", label: "All statuses" },
  { key: "active", label: "Active" },
  { key: "pending", label: "Pending" },
  { key: "suspended", label: "Suspended" },
];

/** Count companies per product and per status for the filters and dashboard. */
export function summarizeCompanies(rows) {
  const summary = { total: 0, modeer: 0, whatsapp: 0, active: 0, pending: 0, suspended: 0 };
  for (const row of Array.isArray(rows) ? rows : []) {
    summary.total += 1;
    summary[normalizeProduct(row.product)] += 1;
    const status = normalizeStatus(row);
    if (status in summary) summary[status] += 1;
  }
  return summary;
}

export function filterCompanies(rows, { product = "all", status = "all", query = "" } = {}) {
  const needle = String(query || "").trim().toLowerCase();
  return (Array.isArray(rows) ? rows : []).filter((row) => {
    if (product !== "all" && normalizeProduct(row.product) !== product) return false;
    if (status !== "all" && normalizeStatus(row) !== status) return false;
    if (!needle) return true;
    return [row.name, row.slug, row.adminName, row.adminEmail, row.adminPhone].some((value) =>
      String(value || "").toLowerCase().includes(needle),
    );
  });
}
