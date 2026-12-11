import { useState } from "react";
import { updateCompany } from "../../api/companies";
import { PRODUCTS, normalizeProduct } from "../../lib/products";
import { Banner } from "../ui/Feedback.jsx";

/** Shows and changes which product the company uses (Modeer or Modeer WhatsApp). */
export function CompanyProductSection({ company, onSaved }) {
  const current = normalizeProduct(company?.product);
  const [draft, setDraft] = useState(current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function save() {
    if (draft === current) return;
    const target = PRODUCTS.find((product) => product.key === draft);
    const confirmed = window.confirm(
      `Switch ${company.name} to ${target.label}? Its users will see the ${target.label} app the next time they open it.`,
    );
    if (!confirmed) return;
    try {
      setSaving(true);
      setError("");
      setNotice("");
      const result = await updateCompany(company.id, { product: draft });
      const saved = normalizeProduct(result?.data?.product ?? draft);
      onSaved?.(saved);
      setDraft(saved);
      setNotice("Product saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel stack">
      <div>
        <h2>Product</h2>
        <p className="muted small">Which app this company signs in to. Data stays the same when you switch.</p>
      </div>
      <div className="product-options" role="radiogroup" aria-label="Product">
        {PRODUCTS.map((product) => (
          <label
            key={product.key}
            className={`product-option product-option--${product.key}${draft === product.key ? " is-selected" : ""}`}
          >
            <input
              type="radio"
              name={`product-${company.id}`}
              value={product.key}
              checked={draft === product.key}
              onChange={() => setDraft(product.key)}
            />
            <span className="product-option__mark" aria-hidden="true" />
            <span>
              <strong>{product.label}</strong>
              <span className="muted small">{product.description}</span>
            </span>
            {current === product.key ? <span className="pill">Current</span> : null}
          </label>
        ))}
      </div>
      {error ? <Banner>{error}</Banner> : null}
      {notice ? <Banner tone="ok">{notice}</Banner> : null}
      <div>
        <button className="btn btn-primary" type="button" disabled={saving || draft === current} onClick={save}>
          {saving ? "Saving…" : "Save product"}
        </button>
      </div>
    </section>
  );
}
