import { ResponsibleUserSection } from "../components/companies/ResponsibleUserSection.jsx";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { deleteCompanyEmployee, getCompany, setCompanyActive, updateCompany, updateCompanyAdmin } from "../api/companies";
import {
  listCompanyEmployees,
  listCompanyFeatures,
  updateCompanyFeature,
} from "../api/companyOps";
import {
  connectSallaIntegration,
  connectZidIntegration,
  syncZidWebhooks,
  createCompanyIntegration,
  deleteCompanyIntegration,
  listCompanyIntegrations,
  rotateWebhook,
  testIntegration,
  updateCompanyIntegration,
} from "../api/companyIntegrations";
import { IntegrationEditor } from "../components/integrationForms/IntegrationEditor.jsx";
import { AccountStatusBadge, Banner, EmptyState, ProductBadge, StatusBadge } from "../components/ui/Feedback.jsx";
import { CompanyProductSection } from "../components/companies/CompanyProductSection.jsx";
import { CompanyNotePanel } from "../components/companies/CompanyNote.jsx";
import { CompanySignupPanel } from "../components/companies/CompanySignupPanel.jsx";
import { CompanyFollowupPanel } from "../components/companies/CompanyFollowup.jsx";
import { CompanyErrorsPanel } from "../components/companies/CompanyErrorsPanel.jsx";
import { companyErrorsBadge, formatDateTime } from "../lib/companyErrors";
import { brokenIntegrationsBadge, brokenReason, brokenSinceLabel } from "../lib/connectionHealth";
import { freeTrialInfo, signupAgeLabel } from "../lib/signupInfo";
import { FEATURE_GROUP_HINTS, FEATURE_GROUP_LABELS, summaryLabel } from "../lib/companyOps";
import { formatDate, providerLabel } from "../lib/providers";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "employees", label: "Employees" },
  { id: "features", label: "Features" },
  { id: "integrations", label: "Integrations" },
  { id: "errors", label: "Errors" },
  { id: "branding", label: "Branding" },
];

function isSpreadsheetSource(connection) {
  return String(connection?.provider || "").toLowerCase() === "spreadsheet";
}

function connectionErrorMessage(err) {
  if (err?.code === "INTEGRATION_IN_USE") {
    return "This connection still has attributed orders, products, or shipping data and cannot be deleted. Disable it instead.";
  }
  if (err?.code === "SHOPIFY_CREDENTIALS_INVALID") {
    return "Shopify credentials are invalid or revoked.";
  }
  if (err?.code === "SHOPIFY_PROVIDER_UNAVAILABLE" || err?.code === "SHOPIFY_GRAPHQL_ERROR") {
    return "Shopify is temporarily unavailable. Try again shortly.";
  }
  if (
    err?.code === "SHOPIFY_SHOP_DOMAIN_INVALID" ||
    err?.code === "SHOPIFY_SHOP_DOMAIN_REQUIRED"
  ) {
    return "Shopify shop domain is invalid. Use store-name.myshopify.com.";
  }
  if (err?.code === "SHOPIFY_SHOP_DOMAIN_MISMATCH") {
    return "The shop domain does not match this Shopify store.";
  }
  if (err?.code === "SALLA_AUTHORIZATION_PENDING") {
    return "Salla authorization is pending. Click Connect Salla.";
  }
  if (err?.code === "SALLA_AUTHORIZATION_REVOKED" || err?.code === "SALLA_CREDENTIALS_INVALID") {
    return "Salla authorization is revoked. Reconnect this store.";
  }
  if (err?.code === "SALLA_AUTHORIZATION_LEGACY") {
    return "This Salla connection uses a legacy token and must be reconnected with OAuth.";
  }
  if (err?.code === "SALLA_MERCHANT_MISMATCH") {
    return "That Salla merchant does not match this connection. Create a new Salla integration for a different store.";
  }
  if (err?.code === "ZID_OAUTH_NOT_CONFIGURED") {
    return "Zid Partner App OAuth is not configured on the server (ZID_OAUTH_* env).";
  }
  if (err?.code === "SALLA_OAUTH_NOT_CONFIGURED") {
    return "Salla Partner App OAuth is not configured on the server.";
  }
  return err?.message || "Request failed.";
}

function sallaStatusLabel(connection) {
  const status = connection?.authorizationStatus || (connection?.configured ? "connected" : "pending");
  if (status === "connected") return "connected";
  if (status === "revoked") return "revoked";
  if (status === "legacy_unmanaged") return "legacy token";
  return "pending";
}

export function CompanyDetailsPage() {
  const { companyId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const requestedTab = params.get("tab");
  const tab = TABS.some((item) => item.id === requestedTab) ? requestedTab : "overview";
  const [company, setCompany] = useState(null);
  const [integrations, setIntegrations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [deletingEmployeeId, setDeletingEmployeeId] = useState(null);
  const [features, setFeatures] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [revealedWebhooks, setRevealedWebhooks] = useState({});
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [editingAdminId, setEditingAdminId] = useState("");
  const [adminDraft, setAdminDraft] = useState("");
  const [savingAdmin, setSavingAdmin] = useState(false);

  async function loadCompany(isCurrent = () => true, signal) {
    const requestedId = String(companyId || "").trim();
    const companyRes = await getCompany(requestedId, { signal });
    if (!isCurrent()) return null;
    const data = companyRes.data;
    if (String(data?.id || "") !== requestedId) {
      throw new Error("Company response did not match the open company.");
    }
    setCompany(data);
    setEditForm({
      companyId: data.id,
      name: data.name || "",
      slug: data.slug || "",
      logo_url: data.logo_url || "",
      primary_color: data.primary_color || "",
      secondary_color: data.secondary_color || "",
    });
    return data;
  }

  async function loadEmployeesTab(signal) {
    const employeesRes = await listCompanyEmployees(companyId, { signal });
    if (!signal?.aborted) setEmployees(employeesRes.data || []);
  }

  async function loadFeaturesTab(signal) {
    const featuresRes = await listCompanyFeatures(companyId, { signal });
    if (!signal?.aborted) setFeatures(featuresRes.data || []);
  }

  async function loadIntegrationsTab(signal) {
    const integrationsRes = await listCompanyIntegrations(companyId, { signal });
    if (!signal?.aborted) setIntegrations(integrationsRes.data || []);
  }

  async function load() {
    setLoading(true);
    setError("");
    try {
      await loadCompany();
      if (tab === "employees") await loadEmployeesTab();
      if (tab === "features") await loadFeaturesTab();
      if (tab === "integrations") await loadIntegrationsTab();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      setError("");
      try {
        await loadCompany(() => !cancelled, controller.signal);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
      if (cancelled) return;
      const search = new URLSearchParams(window.location.search);
      const zid = search.get("zid");
      if (zid === "connected" || zid === "error") {
        if (zid === "connected") setNotice("Zid connected.");
        else setError(connectionErrorMessage({ code: search.get("code"), message: "Zid authorization failed." }));
        setParams((current) => {
          const next = new URLSearchParams(current);
          next.delete("zid");
          next.delete("code");
          next.set("tab", "integrations");
          return next;
        }, { replace: true });
      }
      const salla = search.get("salla");
      const code = search.get("code");
      if (salla === "connected") {
        setNotice("Salla connected.");
        setParams((current) => {
          const next = new URLSearchParams(current);
          next.delete("salla");
          next.delete("code");
          next.set("tab", "integrations");
          return next;
        }, { replace: true });
      } else if (salla === "error") {
        setError(connectionErrorMessage({ code, message: "Salla authorization failed." }));
        setParams((current) => {
          const next = new URLSearchParams(current);
          next.delete("salla");
          next.delete("code");
          next.set("tab", "integrations");
          return next;
        }, { replace: true });
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [companyId]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setEmployees([]);
    setFeatures([]);
    setIntegrations([]);
    async function loadTab() {
      try {
        if (tab === "employees") await loadEmployeesTab(controller.signal);
        if (tab === "features") await loadFeaturesTab(controller.signal);
        if (tab === "integrations") await loadIntegrationsTab(controller.signal);
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }
    loadTab();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [tab, companyId]);

  const commerce = useMemo(
    () => integrations.filter((row) => row.category === "commerce" && !isSpreadsheetSource(row)),
    [integrations],
  );
  const historical = useMemo(
    () => integrations.filter((row) => isSpreadsheetSource(row)),
    [integrations],
  );
  const shipping = useMemo(
    () => integrations.filter((row) => row.category === "shipping"),
    [integrations],
  );
  const featureGroups = useMemo(() => {
    const groups = { core: [], operational: [], legacy: [], other: [] };
    for (const feature of features) {
      const group = groups[feature.group] ? feature.group : "other";
      groups[group].push(feature);
    }
    return groups;
  }, [features]);

  async function copyWebhook(url) {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Webhook URL copied.");
    } catch {
      setNotice("Copy the webhook URL from the field.");
    }
  }

  async function handleRotate(connection) {
    const confirmed = window.confirm(
      connection.provider === "shopify"
        ? "The existing webhook URL will stop working immediately. Update the webhook destination in Shopify to the new URL. The HMAC secret is not rotated. Continue?"
        : "The existing webhook URL will stop working immediately. Continue?",
    );
    if (!confirmed) return;
    try {
      const result = await rotateWebhook(companyId, connection.id);
      setNotice(
        connection.provider === "shopify"
          ? "Webhook URL rotated. HMAC secret is unchanged. Update the callback URL in Shopify."
          : "Webhook rotated. Copy the new URL into the provider dashboard.",
      );
      await load();
      if (result?.data?.webhookUrl) {
        setRevealedWebhooks((prev) => ({
          ...prev,
          [connection.id]: result.data.webhookUrl,
        }));
        await navigator.clipboard.writeText(result.data.webhookUrl);
        setNotice(
          connection.provider === "shopify"
            ? "New Shopify webhook URL copied. HMAC secret is unchanged — update only the destination URL in Shopify."
            : "Webhook rotated and new URL copied.",
        );
      }
    } catch (err) {
      setError(connectionErrorMessage(err));
    }
  }

  async function handleDeleteEmployee(employee) {
    const confirmed = window.confirm(
      `Delete ${employee.name || employee.email} (${employee.email}) from ${company?.name || "this company"}?\n\nTheir login stops working right away. This cannot be undone.`,
    );
    if (!confirmed) return;
    setDeletingEmployeeId(employee.id);
    try {
      await deleteCompanyEmployee(companyId, employee.id);
      setEmployees((current) => current.filter((row) => row.id !== employee.id));
      setCompany((current) => {
        if (!current) return current;
        const usageNow = current.usage || {};
        return {
          ...current,
          companyAdmins: (current.companyAdmins || []).filter((user) => user.id !== employee.id),
          usage: { ...usageNow, employees: Math.max(0, (usageNow.employees ?? 1) - 1) },
        };
      });
      setNotice(`${employee.name || employee.email} was deleted.`);
    } catch (err) {
      const code = err?.code;
      setError(
        code === "LAST_ADMIN_REQUIRED"
          ? "This is the company's only active admin, so it cannot be deleted. Add another admin first."
          : code === "EMPLOYEE_HAS_HISTORY"
            ? "This employee has work recorded in the company (orders, imports or returns), so they cannot be deleted. Deactivate them instead."
            : err?.message || "Could not delete the employee.",
      );
    } finally {
      setDeletingEmployeeId(null);
    }
  }

  async function handleToggle(connection) {
    try {
      await updateCompanyIntegration(companyId, connection.id, {
        enabled: !connection.enabled,
      });
      await load();
    } catch (err) {
      setError(connectionErrorMessage(err));
    }
  }

  async function handleDelete(connection) {
    const confirmed = window.confirm(
      `Disconnect “${connection.name}”? Incoming webhooks for this connection will stop working.`,
    );
    if (!confirmed) return;
    try {
      await deleteCompanyIntegration(companyId, connection.id);
      await load();
    } catch (err) {
      setError(connectionErrorMessage(err));
    }
  }

  async function handleSallaConnect(connection) {
    try {
      const result = await connectSallaIntegration(companyId, connection.id);
      const authorizationUrl = result?.data?.authorizationUrl;
      if (!authorizationUrl) {
        setError("Salla authorization URL was not returned.");
        return;
      }
      window.location.assign(authorizationUrl);
    } catch (err) {
      setError(connectionErrorMessage(err));
    }
  }

  async function handleZidConnect(connection) {
    try {
      const result = await connectZidIntegration(companyId, connection.id);
      const authorizationUrl = result?.data?.authorizationUrl;
      if (!authorizationUrl) {
        setError("Zid authorization URL was not returned.");
        return;
      }
      window.location.assign(authorizationUrl);
    } catch (err) {
      setError(connectionErrorMessage(err));
    }
  }

  async function handleZidWebhooks(connection) {
    try {
      const result = await syncZidWebhooks(companyId, connection.id);
      const created = result?.data?.created || [];
      setNotice(created.length ? `Zid webhooks subscribed: ${created.join(", ")}` : "Zid webhooks are already subscribed.");
    } catch (err) {
      setError(connectionErrorMessage(err));
    }
  }

  async function handleTest(connection) {
    try {
      const result = await testIntegration(companyId, connection.id);
      const data = result?.data || {};
      if (data.connected && data.shopName) {
        setNotice(
          data.shopDomain
            ? `${connection.name} connected to ${data.shopName} (${data.shopDomain}).`
            : `${connection.name} connected to ${data.shopName}.`,
        );
      } else if (data.connected && data.merchantName) {
        setNotice(
          data.merchantId
            ? `${connection.name} connected to ${data.merchantName} (${data.merchantId}).`
            : `${connection.name} connected to ${data.merchantName}.`,
        );
      } else {
        setNotice(
          data.ok
            ? `${connection.name} is configured and enabled.`
            : `${connection.name} is not fully configured.`,
        );
      }
    } catch (err) {
      setError(connectionErrorMessage(err));
    }
    // The test updates whether the connection works; show it.
    loadIntegrationsTab().catch(() => {});
  }

  async function handleSaveConnection(payload) {
    setSaving(true);
    setError("");
    try {
      if (editor?.id) {
        await updateCompanyIntegration(companyId, editor.id, payload);
      } else {
        const created = await createCompanyIntegration(companyId, payload);
        const createdId = created?.data?.id;
        const webhookUrl = created?.data?.webhookUrl;
        if (createdId && webhookUrl) {
          setRevealedWebhooks((prev) => ({ ...prev, [createdId]: webhookUrl }));
        }
      }
      setEditor(null);
      await load();
    } catch (err) {
      setError(connectionErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function cancelCompanyName() {
    setEditingName(false);
    setNameDraft(company?.name || "");
  }

  async function saveCompanyName(event) {
    event.preventDefault();
    const requestedId = String(companyId || "").trim();
    const loadedId = String(company?.id || "").trim();
    const name = String(nameDraft || "").trim();
    if (!requestedId || loadedId !== requestedId) {
      setError("This form belongs to a different company. Reload before saving.");
      return;
    }
    if (!name) {
      setError("Company name is required.");
      return;
    }
    try {
      setSavingName(true);
      setError("");
      const result = await updateCompany(requestedId, { name });
      const savedName = result?.data?.name || name;
      setCompany((current) => (current ? { ...current, name: savedName } : current));
      setEditForm((current) => (current ? { ...current, name: savedName } : current));
      setNameDraft(savedName);
      setEditingName(false);
      setNotice("Company name saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingName(false);
    }
  }

  function startAdminEdit(admin) {
    setEditingAdminId(admin.id);
    setAdminDraft(admin.name || "");
    setError("");
  }

  async function saveAdminName(event) {
    event.preventDefault();
    const requestedId = String(companyId || "").trim();
    const loadedId = String(company?.id || "").trim();
    const name = String(adminDraft || "").trim();
    if (!requestedId || loadedId !== requestedId || !editingAdminId) {
      setError("This form belongs to a different company. Reload before saving.");
      return;
    }
    if (!name) {
      setError("Admin name is required.");
      return;
    }
    try {
      setSavingAdmin(true);
      setError("");
      const result = await updateCompanyAdmin(requestedId, editingAdminId, { name });
      const savedName = result?.data?.name || name;
      setCompany((current) => {
        if (!current) return current;
        return {
          ...current,
          responsibleUser: current.responsibleUser?.id === editingAdminId ? { ...current.responsibleUser, name: savedName } : current.responsibleUser,
          companyAdmins: (current.companyAdmins || []).map((admin) =>
            admin.id === editingAdminId ? { ...admin, name: savedName } : admin,
          ),
        };
      });
      setEditingAdminId("");
      setNotice("Company admin name saved.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingAdmin(false);
    }
  }

  async function saveBranding(event) {
    event.preventDefault();
    const requestedId = String(companyId || "").trim();
    const formCompanyId = String(editForm?.companyId || "").trim();
    const loadedId = String(company?.id || "").trim();
    if (!requestedId || formCompanyId !== requestedId || loadedId !== requestedId) {
      setError("This form belongs to a different company. Reload before saving.");
      return;
    }
    const name = String(editForm.name || "").trim();
    if (!name) {
      setError("Company name is required.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      await updateCompany(requestedId, {
        name,
        slug: editForm.slug,
        logo_url: editForm.logo_url,
        primary_color: editForm.primary_color,
        secondary_color: editForm.secondary_color,
      });
      setNotice("Company name saved.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleActiveToggle() {
    const activating = company.account_status !== "active";
    if (!activating) {
      const confirmed = window.confirm(
        "Suspend this company? Employees will not be able to sign in until it is activated again.",
      );
      if (!confirmed) return;
    }
    try {
      await setCompanyActive(company.id, activating);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleFeatureToggle(feature) {
    try {
      const result = await updateCompanyFeature(companyId, feature.key, !feature.is_enabled);
      setFeatures((current) =>
        current.map((row) =>
          row.key === feature.key
            ? { ...row, is_enabled: result.data?.is_enabled ?? !feature.is_enabled }
            : row,
        ),
      );
      setNotice(`${feature.name} ${result.data?.is_enabled ? "enabled" : "disabled"}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  function ConnectionList({ title, rows }) {
    return (
      <section className="panel">
        <div className="spread">
          <h2>{title}</h2>
        </div>
        {rows.length === 0 ? (
          <p className="muted">No {title.toLowerCase()} configured yet.</p>
        ) : (
          rows.map((connection) => (
            <div className="connection" key={connection.id}>
              <div>
                <strong>{connection.name}</strong>
                <div className="muted">
                  {providerLabel(connection.provider)} · {isSpreadsheetSource(connection) ? "historical source" : connection.configured ? "configured" : "not configured"}
                  {connection.shopDomain ? ` · ${connection.shopDomain}` : ""}
                  {connection.provider === "zid"
                    ? ` · ${sallaStatusLabel(connection)}${connection.merchantName ? ` · ${connection.merchantName}` : ""}${connection.providerAccountId ? ` · store ${connection.providerAccountId}` : ""}${connection.webhookSyncError ? ` · webhooks: ${connection.webhookSyncError}` : ""}`
                    : ""}
                  {connection.provider === "salla"
                    ? ` · ${sallaStatusLabel(connection)}${connection.merchantName ? ` · ${connection.merchantName}` : ""}${connection.providerAccountId ? ` · ${connection.providerAccountId}` : ""}`
                    : ""}
                </div>
                {connection.health?.status === "broken" ? (
                  <div className="health-broken" dir="rtl">
                    <strong>{brokenSinceLabel(connection.health)}</strong>
                    <div>{brokenReason(connection.health)}</div>
                    <div className="muted small">
                      الطلبات الجديدة مش هتوصل لحد ما التاجر يعيد الربط. بعد ما يصلّحه اضغط «Test connection».
                      {connection.health.code ? <code dir="ltr"> {connection.health.code}</code> : null}
                    </div>
                  </div>
                ) : null}
                {!isSpreadsheetSource(connection) &&
                (revealedWebhooks[connection.id] || connection.webhookUrl) ? (
                  <div className="webhook" style={{ marginTop: 10 }}>
                    <input
                      className="input"
                      readOnly
                      value={revealedWebhooks[connection.id] || connection.webhookUrl}
                    />
                    <button
                      className="btn btn-secondary btn-small"
                      type="button"
                      onClick={() =>
                        copyWebhook(revealedWebhooks[connection.id] || connection.webhookUrl)
                      }
                    >
                      Copy
                    </button>
                    <button className="btn btn-secondary btn-small" type="button" onClick={() => handleRotate(connection)}>
                      Rotate Webhook
                    </button>
                  </div>
                ) : !isSpreadsheetSource(connection) && connection.webhookConfigured ? (
                  <div className="webhook" style={{ marginTop: 10 }}>
                    <p className="muted">Configured — rotate to generate a new URL.</p>
                    <button className="btn btn-secondary btn-small" type="button" onClick={() => handleRotate(connection)}>
                      Rotate Webhook
                    </button>
                  </div>
                ) : !isSpreadsheetSource(connection) ? (
                  <div className="webhook" style={{ marginTop: 10 }}>
                    <button className="btn btn-secondary btn-small" type="button" onClick={() => handleRotate(connection)}>
                      Rotate Webhook
                    </button>
                  </div>
                ) : null}
                {connection.provider === "shopify" && !isSpreadsheetSource(connection) ? (
                  <div className="help-box">
                    <p>
                      Point these Shopify webhook topics at the URL above:
                    </p>
                    <ul className="topic-list">
                      <li>orders/create</li>
                      <li>orders/updated</li>
                      <li>orders/cancelled</li>
                    </ul>
                    <p>
                      The webhook HMAC secret on this connection must match the
                      secret Shopify uses to sign these webhooks. The secret is
                      never shown after save.
                    </p>
                    <p className="muted">
                      {connection.webhookSecretConfigured
                        ? "HMAC secret is configured."
                        : "HMAC secret is not configured yet — Shopify webhooks will be rejected."}
                    </p>
                  </div>
                ) : null}
              </div>
              <div className="connection-actions">
                {connection.health?.status === "broken" ? (
                  <span className="badge badge-danger badge-block" dir="rtl">واقف</span>
                ) : (
                  <StatusBadge active={connection.enabled} />
                )}
                {connection.health?.status === "ok" && connection.health.checkedAt ? (
                  <span className="muted small" dir="rtl">شغال · آخر فحص {formatDateTime(connection.health.checkedAt)}</span>
                ) : null}
                <button className="btn btn-secondary btn-small" type="button" onClick={() => setEditor(connection)}>
                  Edit
                </button>
                <button className="btn btn-secondary btn-small" type="button" onClick={() => handleToggle(connection)}>
                  {connection.enabled ? "Disable" : "Enable"}
                </button>
                {connection.provider === "salla" && !isSpreadsheetSource(connection) ? (
                  <button className="btn btn-primary btn-small" type="button" onClick={() => handleSallaConnect(connection)}>
                    {connection.authorizationStatus === "connected" || connection.authorizationStatus === "revoked" || connection.authorizationStatus === "legacy_unmanaged"
                      ? "Reconnect / Re-authorize"
                      : "Connect Salla"}
                  </button>
                ) : null}
                {connection.provider === "zid" ? (
                  <button className="btn btn-primary btn-small" type="button" onClick={() => handleZidConnect(connection)}>
                    {connection.authorizationStatus === "connected" || connection.authorizationStatus === "revoked" ? "Reconnect Zid" : "Connect Zid"}
                  </button>
                ) : null}
                {connection.provider === "zid" && connection.authorizationStatus === "connected" ? (
                  <button className="btn btn-secondary btn-small" type="button" onClick={() => handleZidWebhooks(connection)}>
                    Sync Zid webhooks
                  </button>
                ) : null}
                {!isSpreadsheetSource(connection) ? (
                  <button className="btn btn-secondary btn-small" type="button" onClick={() => handleTest(connection)}>
                    Test connection
                  </button>
                ) : null}
                <button className="btn btn-danger btn-small" type="button" onClick={() => handleDelete(connection)}>
                  Disconnect
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    );
  }

  if (loading || (company && String(company.id) !== String(companyId))) return <p className="muted">Loading company…</p>;
  if (!company) return <Banner>{error || "Company not found."}</Banner>;

  const usage = company.usage || {};
  function tabCount(id) {
    if (id === "employees") return usage.employees ?? null;
    if (id === "integrations") return usage.integrations ?? null;
    if (id === "errors") return company.errors?.last7d || null;
    return null;
  }

  function assignResponsible(admin) {
    setEmployees((current) => current.filter((employee) => employee.id !== admin.id));
    setCompany((current) => {
      if (String(current?.id) !== String(admin.companyId)) return current;
      const others = (current.companyAdmins || []).filter((user) => user.id !== admin.id);
      // A login added while the company already has a responsible user (its creator) doesn't replace them.
      const becomesResponsible = admin.isResponsible !== false;
      return {
        ...current,
        ...(becomesResponsible ? { responsibleUser: admin, responsible_employee_id: admin.id } : {}),
        companyAdmins: [...others, admin],
      };
    });
  }

  return (
    <div className="company-page">
      <header className="company-hero panel">
        <div className="company-hero__main">
        <span className={`avatar avatar--lg avatar--${company.product === "whatsapp" ? "whatsapp" : "modeer"}`} aria-hidden="true">
          {String(company.name || "?").trim().charAt(0).toUpperCase()}
        </span>
        <div className="company-hero__identity">
          <p className="eyebrow">Company</p>
          {editingName ? (
            <form className="row" onSubmit={saveCompanyName}>
              <input
                className="input"
                aria-label="Company name"
                value={nameDraft}
                maxLength={120}
                onChange={(event) => setNameDraft(event.target.value)}
              />
              <button className="btn btn-primary btn-small" type="submit" disabled={savingName}>
                {savingName ? "Saving…" : "Save"}
              </button>
              <button className="btn btn-secondary btn-small" type="button" onClick={cancelCompanyName} disabled={savingName}>
                Cancel
              </button>
            </form>
          ) : (
            <div className="row">
              <h1>{company.name}</h1>
              <button
                className="btn btn-secondary btn-small"
                type="button"
                onClick={() => {
                  setNameDraft(company.name || "");
                  setEditingName(true);
                  setError("");
                }}
              >
                Edit
              </button>
            </div>
          )}
          <div className="company-hero__meta">
            <span className="slug" dir="ltr">{company.slug}</span>
            <span className="muted">Joined {formatDate(company.created_at)}</span>
            <span className="muted" dir="rtl">من {signupAgeLabel(company.created_at)}</span>
            {freeTrialInfo(company.created_at) ? (
              <span className="badge badge-trial" dir="rtl">{freeTrialInfo(company.created_at).label}</span>
            ) : null}
            {company.signup?.needsReview ? <span className="badge badge-warn" dir="rtl">راجعه</span> : null}
            {brokenIntegrationsBadge(company.brokenIntegrations) ? (
              <button
                type="button"
                className="badge badge-danger badge-button"
                dir="rtl"
                onClick={() => setParams({ tab: "integrations" })}
              >
                {brokenIntegrationsBadge(company.brokenIntegrations)}
              </button>
            ) : null}
            {companyErrorsBadge(company.errors) ? (
              <button
                type="button"
                className={`badge badge-${companyErrorsBadge(company.errors).tone} badge-button`}
                dir="rtl"
                onClick={() => setParams({ tab: "errors" })}
              >
                {companyErrorsBadge(company.errors).label}
              </button>
            ) : null}
          </div>
        </div>
        </div>
        <div className="company-hero__actions">
          <ProductBadge product={company.product} />
          <AccountStatusBadge status={company.account_status || "active"} />
          <button
            className={company.account_status !== "active" ? "btn btn-primary" : "btn btn-danger"}
            type="button"
            onClick={handleActiveToggle}
          >
            {company.account_status !== "active" ? "Activate" : "Suspend"}
          </button>
          <button className="btn btn-secondary" type="button" onClick={() => navigate("/platform/companies")}>
            Back
          </button>
        </div>
      </header>

      <nav className="company-tabs" role="tablist" aria-label="Company sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            id={`company-tab-${item.id}`}
            className={`company-tabs__item${tab === item.id ? " is-active" : ""}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`company-panel-${item.id}`}
            onClick={() => setParams({ tab: item.id })}
          >
            {item.label}
            {tabCount(item.id) != null ? <span className="company-tabs__count">{tabCount(item.id)}</span> : null}
          </button>
        ))}
      </nav>

      {error ? <Banner>{error}</Banner> : null}
      {notice ? <Banner tone="ok">{notice}</Banner> : null}

      {tab === "overview" ? (
        <div className="company-panel stack" role="tabpanel" id="company-panel-overview" aria-labelledby="company-tab-overview">
          <div className="cards">
            <div className="card stat-card stat-card--modeer">
              <div className="muted">Orders</div>
              <div className="stat">{usage.orders ?? 0}</div>
            </div>
            <div className="card stat-card">
              <div className="muted">Products</div>
              <div className="stat">{usage.products ?? 0}</div>
            </div>
            <div className="card stat-card">
              <div className="muted">Employees</div>
              <div className="stat">{usage.employees ?? 0}</div>
            </div>
            <div className="card stat-card stat-card--whatsapp">
              <div className="muted">Connected integrations</div>
              <div className="stat">{usage.integrations ?? 0}</div>
            </div>
          </div>
          <div className="company-overview">
          <div className="company-overview__main stack">
          <ResponsibleUserSection
            key={company.id}
            company={company}
            onAssigned={assignResponsible}
          />
          <section className="panel stack">
            <h2>Workspace</h2>
            <p className="muted">Subscription status is read-only. Billing is not managed here.</p>
            <div className="muted">Status: {company.subscription_status || "none"}</div>
            <div>
              <strong>Company admin</strong>
              {(company.companyAdmins || []).length > 0 ? (
                (company.companyAdmins || []).map((admin) => (
                  <div className="stack admin-row" key={admin.id || admin.email}>
                    {editingAdminId === admin.id ? (
                      <form className="row" onSubmit={saveAdminName}>
                        <input
                          className="input"
                          aria-label="Company admin name"
                          value={adminDraft}
                          maxLength={120}
                          onChange={(event) => setAdminDraft(event.target.value)}
                        />
                        <button className="btn btn-primary btn-small" type="submit" disabled={savingAdmin}>
                          {savingAdmin ? "Saving…" : "Save"}
                        </button>
                        <button
                          className="btn btn-secondary btn-small"
                          type="button"
                          disabled={savingAdmin}
                          onClick={() => setEditingAdminId("")}
                        >
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <div className="spread">
                        <div>{admin.name || "Unnamed admin"}</div>
                        <button
                          className="btn btn-secondary btn-small"
                          type="button"
                          onClick={() => startAdminEdit(admin)}
                        >
                          Edit Admin
                        </button>
                      </div>
                    )}
                    <div className="muted" dir="ltr">{admin.email || "No email"}</div>
                    <div dir="ltr">{admin.phone || "No phone on file"}</div>
                  </div>
                ))
              ) : (
                <div className="muted">No company admin contact on file.</div>
              )}
            </div>
          </section>
          <section className="panel stack">
            <h2>Integrations summary</h2>
            <p className="muted">
              Company Admin normally manages their own integrations from the Company Dashboard.
              Super Admin connection tools are for support and emergency configuration only.
            </p>
            {(company.integrationsSummary || []).map((row) => (
              <div className="spread" key={row.provider}>
                <strong>{row.label || providerLabel(row.provider)}</strong>
                <span className="muted">{summaryLabel(row)}</span>
              </div>
            ))}
            {(company.integrationsSummary || []).length === 0 ? <div className="muted">No integrations yet.</div> : null}
          </section>
          </div>
          <aside className="company-overview__side stack">
            <CompanyFollowupPanel
              company={company}
              onSaved={(patch) => setCompany((current) => (current ? { ...current, ...patch } : current))}
            />
            <CompanySignupPanel company={company} />
            <CompanyNotePanel
              company={company}
              onSaved={(patch) => setCompany((current) => (current ? { ...current, ...patch } : current))}
            />
            <CompanyProductSection
              key={`${company.id}:${company.product || "modeer"}`}
              company={company}
              onSaved={(product) => setCompany((current) => (current ? { ...current, product } : current))}
            />
          </aside>
          </div>
        </div>
      ) : null}

      {tab === "employees" ? (
        <section className="company-panel panel table-wrap" role="tabpanel" id="company-panel-employees" aria-labelledby="company-tab-employees">
          <div className="company-panel__intro">
            <h2>Employees</h2>
            <p className="muted">Support view. Passwords are never shown. Deleting an employee cannot be undone.</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {employees.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.name}</strong>
                    {row.isCompanyAdmin ? <span className="pill">company_admin</span> : null}
                  </td>
                  <td>{row.email}</td>
                  <td dir="ltr">{row.phone || "—"}</td>
                  <td>{row.role}</td>
                  <td>
                    <StatusBadge active={row.is_active !== false} offLabel="Inactive" />
                  </td>
                  <td>
                    <button
                      className="btn btn-danger btn-small"
                      type="button"
                      disabled={deletingEmployeeId === row.id}
                      onClick={() => handleDeleteEmployee(row)}
                    >
                      {deletingEmployeeId === row.id ? "Deleting…" : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {employees.length === 0 ? <p className="empty">No employees found.</p> : null}
        </section>
      ) : null}

      {tab === "features" ? (
        <div className="company-panel stack" role="tabpanel" id="company-panel-features" aria-labelledby="company-tab-features">
          {Object.entries(featureGroups).map(([group, rows]) =>
            rows.length ? (
              <section className="panel stack" key={group}>
                <div>
                  <h2>{FEATURE_GROUP_LABELS[group] || group}</h2>
                  <p className="muted">{FEATURE_GROUP_HINTS[group]}</p>
                </div>
                {rows.map((feature) => (
                  <div className="feature-row" key={feature.key}>
                    <div>
                      <strong>{feature.name}</strong>
                      <div className="muted">{feature.key}</div>
                    </div>
                    <button
                      className="btn btn-secondary btn-small"
                      type="button"
                      onClick={() => handleFeatureToggle(feature)}
                    >
                      {feature.is_enabled ? "Disable" : "Enable"}
                    </button>
                  </div>
                ))}
              </section>
            ) : null,
          )}
        </div>
      ) : null}

      {tab === "integrations" ? (
        <div className="company-panel stack" role="tabpanel" id="company-panel-integrations" aria-labelledby="company-tab-integrations">
          <div className="company-toolbar">
            <div>
              <h2>Integrations</h2>
              <p className="muted">
                Company Admin manages stores and shipping from the company dashboard.
                Use this tab only for support. A company can have more than one store or shipping account of the same provider.
              </p>
            </div>
            <button className="btn btn-primary" type="button" onClick={() => setEditor({})}>
              + Add Integration
            </button>
          </div>
          {commerce.length === 0 && shipping.length === 0 && historical.length === 0 ? (
            <EmptyState
              title="No integrations configured yet."
              action={
                <button className="btn btn-primary" type="button" onClick={() => setEditor({})}>
                  Add Integration
                </button>
              }
            >
              Use this only for support. Customers can connect stores themselves.
            </EmptyState>
          ) : (
            <>
              <ConnectionList title="Commerce / Stores" rows={commerce} />
              {historical.length ? (
                <ConnectionList title="Historical Data" rows={historical} />
              ) : null}
              <ConnectionList title="Shipping" rows={shipping} />
            </>
          )}
        </div>
      ) : null}

      {tab === "errors" ? <CompanyErrorsPanel key={company.id} companyId={company.id} /> : null}

      {tab === "branding" ? (
        <form className="company-panel panel stack" role="tabpanel" id="company-panel-branding" aria-labelledby="company-tab-branding" onSubmit={saveBranding}>
          <h2>Branding and details</h2>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="company-name">Company name</label>
              <input
                id="company-name"
                className="input"
                value={editForm.name}
                maxLength={120}
                onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
              />
              <p className="muted">
                Renaming updates the name shown in this company’s dashboard. The tenant ID and linked orders, employees, and data stay the same.
              </p>
            </div>
            <div className="field">
              <label htmlFor="company-tenant-id">Tenant ID</label>
              <input id="company-tenant-id" className="input" value={company.id} readOnly dir="ltr" />
            </div>
            <div className="field">
              <label>Slug</label>
              <input className="input" value={editForm.slug} onChange={(event) => setEditForm({ ...editForm, slug: event.target.value })} />
            </div>
          </div>
          <div className="field">
            <label>Logo URL</label>
            <input className="input" value={editForm.logo_url} onChange={(event) => setEditForm({ ...editForm, logo_url: event.target.value })} />
          </div>
          <div className="grid-2">
            <div className="field">
              <label>Primary color</label>
              <div className="row">
                <span className="color-dot" style={{ background: editForm.primary_color || "#0f6b57" }} />
                <input className="input" value={editForm.primary_color} onChange={(event) => setEditForm({ ...editForm, primary_color: event.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Secondary color</label>
              <div className="row">
                <span className="color-dot" style={{ background: editForm.secondary_color || "#14201b" }} />
                <input className="input" value={editForm.secondary_color} onChange={(event) => setEditForm({ ...editForm, secondary_color: event.target.value })} />
              </div>
            </div>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save company"}
          </button>
        </form>
      ) : null}

      {editor ? (
        <IntegrationEditor
          company={company}
          existing={editor.id ? editor : null}
          saving={saving}
          error={error}
          onClose={() => setEditor(null)}
          onSubmit={handleSaveConnection}
        />
      ) : null}
    </div>
  );
}
