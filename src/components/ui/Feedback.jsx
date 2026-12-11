export function Banner({ tone = "error", children }) {
  if (!children) return null;
  return <div className={`banner banner-${tone}`}>{children}</div>;
}

export function StatusBadge({ active, onLabel = "Active", offLabel = "Disabled" }) {
  return (
    <span className={`badge ${active ? "badge-ok" : "badge-off"}`}>
      {active ? onLabel : offLabel}
    </span>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p className="muted">{children}</p>
      {action}
    </div>
  );
}

const STATUS_TONES = { active: "badge-ok", pending: "badge-warn", suspended: "badge-danger" };

/** Company account status with a color per state. */
export function AccountStatusBadge({ status }) {
  const value = String(status || "active").toLowerCase();
  return (
    <span className={`badge badge-dot ${STATUS_TONES[value] || "badge-off"}`}>
      {value[0].toUpperCase() + value.slice(1)}
    </span>
  );
}

/** Modeer or Modeer WhatsApp. */
export function ProductBadge({ product }) {
  const whatsapp = String(product || "").toLowerCase() === "whatsapp";
  return (
    <span className={`product-badge ${whatsapp ? "product-badge--whatsapp" : "product-badge--modeer"}`}>
      <span className="product-badge__mark" aria-hidden="true" />
      {whatsapp ? "WhatsApp" : "Modeer"}
    </span>
  );
}
