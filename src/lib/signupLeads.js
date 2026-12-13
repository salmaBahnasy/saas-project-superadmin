export const LEAD_FILTERS = [
  { key: "incomplete", label: "Incomplete" },
  { key: "contacted", label: "Contacted" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
];

/** Where the person stopped in the signup. */
export function leadStageLabel(lead) {
  if (lead?.completedAt) return "Signed up";
  if (lead?.stage === "account") return "Stopped at company details";
  return "Stopped after name + phone";
}

/** wa.me link for an Egyptian or international number. */
export function whatsappLink(phone) {
  let digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) digits = `2${digits}`;
  return `https://wa.me/${digits}`;
}
