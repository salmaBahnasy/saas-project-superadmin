import { apiRequest } from "./client";

export function getCompanyDeletionReadiness(companyId) {
  return apiRequest(`/api/platform/companies/${encodeURIComponent(companyId)}/deletion-readiness`);
}

export function getCompanyDeletionJobStatus(jobId) {
  return apiRequest(`/api/platform/company-deletion-jobs/${encodeURIComponent(jobId)}`);
}

export function listCompanies({ signal } = {}) {
  return apiRequest("/api/platform/companies", { signal });
}

export function getCompany(companyId, { signal } = {}) {
  return apiRequest(`/api/platform/companies/${companyId}`, { signal });
}

export function createCompany(payload) {
  return apiRequest("/api/platform/companies", {
    method: "POST",
    body: payload,
  });
}

export function updateCompany(companyId, payload) {
  return apiRequest(`/api/platform/companies/${companyId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function updateCompanyAdmin(companyId, employeeId, payload) {
  return apiRequest(`/api/platform/companies/${companyId}/admins/${employeeId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function setCompanyActive(companyId, isActive) {
  return apiRequest(`/api/platform/companies/${companyId}/active`, {
    method: "PATCH",
    body: { is_active: isActive },
  });
}

export function assignCompanyResponsible(companyId, { name, email, password }) {
  return apiRequest(`/api/platform/companies/${encodeURIComponent(companyId)}/responsible`, {
    method: "POST", body: { name, email, password },
  });
}

export function updateCompanyResponsible(companyId, payload) {
  return apiRequest(`/api/platform/companies/${encodeURIComponent(companyId)}/responsible`, { method: "PATCH", body: payload });
}

/** Permanently deletes a pending or suspended company. confirmSlug must equal its slug. */
export function deleteCompanyPermanently(companyId, confirmSlug) {
  return apiRequest(`/api/platform/companies/${encodeURIComponent(companyId)}`, {
    method: "DELETE",
    body: { confirmSlug },
  });
}

/** Internal platform note about the company (never shown to the merchant). Empty note clears it. */
export function setCompanyNote(companyId, note) {
  return apiRequest(`/api/platform/companies/${encodeURIComponent(companyId)}/note`, {
    method: "PUT",
    body: { note },
  });
}

export function getCompanyErrors(companyId, { signal } = {}) {
  return apiRequest(`/api/platform/companies/${companyId}/errors`, { signal });
}

/** Sales follow-up fields (migration 173). Only the fields sent change; "" clears one. */
export function setCompanyFollowup(companyId, patch) {
  return apiRequest(`/api/platform/companies/${encodeURIComponent(companyId)}/followup`, {
    method: "PUT",
    body: patch,
  });
}

/** Permanently deletes one employee. The server refuses the company's last active admin (LAST_ADMIN_REQUIRED) and employees with recorded work (EMPLOYEE_HAS_HISTORY). */
export function deleteCompanyEmployee(companyId, employeeId) {
  return apiRequest(
    `/api/platform/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}`,
    { method: "DELETE" },
  );
}
