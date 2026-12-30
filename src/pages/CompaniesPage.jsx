import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listCompanies, setCompanyActive } from "../api/companies";
import { AccountStatusBadge, Banner, ProductBadge } from "../components/ui/Feedback.jsx";
import { STATUS_FILTERS, filterCompanies, normalizeStatus, summarizeCompanies } from "../lib/products";
import { formatDate, providerLabel } from "../lib/providers";
import { companyErrorsBadge } from "../lib/companyErrors";
import { brokenIntegrationsBadge } from "../lib/connectionHealth";
import { freeTrialInfo, signupAgeLabel, signupDeviceLabel, signupNetworkLabel } from "../lib/signupInfo";
import { CREATED_FILTERS, integrationProviderOptions, matchesCompanyFilters } from "../lib/companyFilters";
import { getLastSeen, isNewSince, markSeen } from "../lib/newItems";
import { getPlatformUser } from "../auth/session";
import { CompanyNoteCell, CompanyNoteModal } from "../components/companies/CompanyNote.jsx";
import { FollowupField } from "../components/companies/CompanyFollowup.jsx";
import { FOLLOWUP_FILTERS, matchesFollowupFilter } from "../lib/companyFollowup.js";
import { isPlatformAdminSession } from "../auth/session";
import { PermanentDeleteCompanyModal } from "../components/companies/PermanentDeleteCompanyModal";
import { ActionsMenu } from "../components/ui/ActionsMenu.jsx";

function MenuIcon({ d }) {
  return (
    <svg className="menu__icon" aria-hidden="true" viewBox="0 0 24 24">
      <path d={d} />
    </svg>
  );
}

const ICON_VIEW = "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z";
const ICON_EDIT = "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4";
const ICON_PAUSE = "M9 5v14M15 5v14";
const ICON_PLAY = "M7 5l12 7-12 7z";
const ICON_TRASH = "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7";

export function CompaniesPage() {
  const [deletionCompany, setDeletionCompany] = useState(null);
  const showDeletion = isPlatformAdminSession();
  const [notice, setNotice] = useState("");
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState("");
  const [product, setProduct] = useState("all");
  const [status, setStatus] = useState("all");
  const [created, setCreated] = useState("all");
  const [integration, setIntegration] = useState("all");
  const [followupFilter, setFollowupFilter] = useState("all");
  const [noteCompany, setNoteCompany] = useState(null);
  // Companies newer than the last visit get a "New" chip; opening the page clears the sidebar badge.
  const [seenSince] = useState(() => {
    const user = getPlatformUser();
    return getLastSeen("companies", user?.id || user?.email || "");
  });
  useEffect(() => {
    const user = getPlatformUser();
    markSeen("companies", user?.id || user?.email || "");
  }, []);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load(signal) {
    setLoading(true);
    setError("");
    try {
      const companiesRes = await listCompanies({ signal });
      if (signal?.aborted) return;
      setRows(companiesRes.data || []);
    } catch (err) {
      if (!signal?.aborted) setError(err.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  const summary = useMemo(() => summarizeCompanies(rows), [rows]);
  const filtered = useMemo(
    () => filterCompanies(rows, { product, status, query })
      .filter((row) => matchesCompanyFilters(row, { created, integration }))
      .filter((row) => matchesFollowupFilter(row, followupFilter)),
    [rows, product, status, query, created, integration, followupFilter],
  );
  const providerOptions = useMemo(() => integrationProviderOptions(rows), [rows]);
  const productTabs = [
    { key: "all", label: "All", count: summary.total },
    { key: "modeer", label: "Modeer", count: summary.modeer },
    { key: "whatsapp", label: "WhatsApp", count: summary.whatsapp },
  ];

  async function toggle(company) {
    try {
      const activating = normalizeStatus(company) !== "active";
      if (!activating) {
        const confirmed = window.confirm(
          "Suspend this company? Employees will not be able to sign in until it is activated again.",
        );
        if (!confirmed) return;
      }
      await setCompanyActive(company.id, activating);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function rowActions(company) {
    const active = normalizeStatus(company) === "active";
    const items = [
      { label: "View", to: `/platform/companies/${company.id}`, icon: <MenuIcon d={ICON_VIEW} /> },
      { label: company.note ? "Edit note" : "Add note", onClick: () => setNoteCompany(company), icon: <MenuIcon d={ICON_EDIT} /> },
      { label: "Edit branding", to: `/platform/companies/${company.id}?tab=branding`, icon: <MenuIcon d={ICON_EDIT} /> },
      active
        ? { label: "Suspend", tone: "warn", onClick: () => toggle(company), icon: <MenuIcon d={ICON_PAUSE} /> }
        : { label: "Activate", tone: "primary", onClick: () => toggle(company), icon: <MenuIcon d={ICON_PLAY} /> },
    ];
    if (showDeletion) {
      items.push({
        label: "Delete permanently",
        tone: "danger",
        divider: true,
        disabled: active,
        title: active ? "Suspend the company before deleting it" : undefined,
        onClick: () => setDeletionCompany(company),
        icon: <MenuIcon d={ICON_TRASH} />,
      });
    }
    return items;
  }

  return (
    <div className="stack">
      <div className="spread">
        <div>
          <p className="eyebrow">Tenants</p>
          <h1>Companies</h1>
          <p className="muted">Newest workspaces appear first, including public signups.</p>
        </div>
        <Link className="btn btn-secondary" to="/platform/companies/new">
          Create company manually
        </Link>
      </div>
      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Product">
          {productTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={product === tab.key}
              className={`segmented__item segmented__item--${tab.key}${product === tab.key ? " is-active" : ""}`}
              onClick={() => setProduct(tab.key)}
            >
              {tab.label}
              <span className="segmented__count">{tab.count}</span>
            </button>
          ))}
        </div>
        <div className="toolbar__filters">
          <div className="search">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              className="input"
              placeholder="Search companies"
              aria-label="Search companies"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <select
            className="select-compact"
            aria-label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            {STATUS_FILTERS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
                {item.key !== "all" ? ` (${summary[item.key] ?? 0})` : ""}
              </option>
            ))}
          </select>
          <select
            className="select-compact"
            aria-label="Created"
            value={created}
            onChange={(event) => setCreated(event.target.value)}
          >
            {CREATED_FILTERS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.key === "all" ? "Created: any time" : item.label}
              </option>
            ))}
          </select>
          <select
            className="select-compact"
            aria-label="Integrations"
            value={integration}
            onChange={(event) => setIntegration(event.target.value)}
          >
            <option value="all">Integrations: all</option>
            <option value="any">With integrations</option>
            <option value="none">No integrations</option>
            {providerOptions.map((provider) => (
              <option key={provider} value={provider}>
                {providerLabel(provider)}
              </option>
            ))}
          </select>
          <select
            className="select-compact"
            aria-label="Follow-up"
            dir="auto"
            value={followupFilter}
            onChange={(event) => setFollowupFilter(event.target.value)}
          >
            {FOLLOWUP_FILTERS.map((item) => (
              <option key={item.key} value={item.key}>{item.label}</option>
            ))}
          </select>
        </div>
      </div>
      {error ? <Banner>{error}</Banner> : null}
      {notice ? <Banner tone="ok">{notice}</Banner> : null}
      {loading ? (
        <p className="muted">Loading companies…</p>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Product</th>
                <th>Admin phone</th>
                <th>Slug</th>
                <th>Status</th>
                <th>Integrations</th>
                <th className="followup-col">المجال</th>
                <th className="followup-col">تاريخ التواصل</th>
                <th className="followup-col--wide">الرد</th>
                <th>الاهتمام</th>
                <th className="followup-col">تاريخ المتابعة</th>
                <th className="followup-col">التسجيل</th>
                <th>Note</th>
                <th>Signup</th>
                <th>Age</th>
                <th>Created</th>
                <th className="th-actions"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((company) => (
                <tr key={company.id} className={isNewSince(company, seenSince) ? "row-new" : undefined}>
                  <td>
                    <div className="company-cell">
                      <span className={`avatar avatar--${company.product === "whatsapp" ? "whatsapp" : "modeer"}`} aria-hidden="true">
                        {String(company.name || "?").trim().charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <Link className="company-cell__name" to={`/platform/companies/${company.id}`}>
                          {company.name}
                        </Link>
                        {isNewSince(company, seenSince) ? <span className="new-chip">New</span> : null}
                        {brokenIntegrationsBadge(company.brokenIntegrations) ? (
                          <Link
                            className="badge badge-danger errors-chip"
                            to={`/platform/companies/${company.id}?tab=integrations`}
                            dir="rtl"
                          >
                            {brokenIntegrationsBadge(company.brokenIntegrations)}
                          </Link>
                        ) : null}
                        {companyErrorsBadge(company.errors) ? (
                          <Link
                            className={`badge badge-${companyErrorsBadge(company.errors).tone} errors-chip`}
                            to={`/platform/companies/${company.id}?tab=errors`}
                            dir="rtl"
                          >
                            {companyErrorsBadge(company.errors).label}
                          </Link>
                        ) : null}
                        {company.adminEmail ? (
                          <div className="muted small">{company.adminEmail}</div>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td>
                    <ProductBadge product={company.product} />
                  </td>
                  <td dir="ltr">{company.adminPhone || "—"}</td>
                  <td><code className="slug">{company.slug}</code></td>
                  <td>
                    <AccountStatusBadge status={normalizeStatus(company)} />
                  </td>
                  <td title={(company.integrationProviders || []).map(providerLabel).join(", ") || undefined}>
                    {company.integrationsCount ?? 0}
                  </td>
                  {["industry", "contactedOn", "response", "interest", "followUpOn", "registration"].map((field) => (
                    <td key={field}>
                      <FollowupField
                        compact
                        company={company}
                        field={field}
                        onSaved={(patch) => setRows((current) => current.map((row) => (row.id === company.id ? { ...row, ...patch } : row)))}
                      />
                    </td>
                  ))}
                  <td>
                    <CompanyNoteCell company={company} onEdit={setNoteCompany} />
                  </td>
                  <td className="signup-cell" title={company.signup?.userAgent || undefined}>
                    <div dir="auto">{signupDeviceLabel(company.signup)}</div>
                    {signupNetworkLabel(company.signup) ? (
                      <div className="muted small" dir="ltr">{signupNetworkLabel(company.signup)}</div>
                    ) : null}
                    {company.signup?.needsReview ? <span className="badge badge-warn">راجعه</span> : null}
                  </td>
                  <td className="nowrap age-cell" dir="rtl">
                    <div>{signupAgeLabel(company.created_at)}</div>
                    {freeTrialInfo(company.created_at) ? (
                      <span className="badge badge-trial">{freeTrialInfo(company.created_at).label}</span>
                    ) : null}
                  </td>
                  <td>{formatDate(company.created_at)}</td>
                  <td>
                    <ActionsMenu label={`Actions for ${company.name}`} items={rowActions(company)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? <p className="empty">No companies match these filters.</p> : null}
        </div>
      )}
      {noteCompany ? (
        <CompanyNoteModal
          key={noteCompany.id}
          company={noteCompany}
          onClose={() => setNoteCompany(null)}
          onSaved={(patch) =>
            setRows((current) => current.map((row) => (row.id === noteCompany.id ? { ...row, ...patch } : row)))
          }
        />
      ) : null}
      {deletionCompany ? (
        <PermanentDeleteCompanyModal
          key={deletionCompany.id}
          company={deletionCompany}
          onClose={() => setDeletionCompany(null)}
          onDeleted={(result) => {
            setRows((current) => current.filter((row) => row.id !== deletionCompany.id));
            setNotice(
              result?.archived
                ? `${deletionCompany.name} has history that cannot be deleted, so it was archived and hidden.`
                : `${deletionCompany.name} was deleted permanently.`,
            );
            setDeletionCompany(null);
          }}
        />
      ) : null}
    </div>
  );
}
