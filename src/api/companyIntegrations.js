import { apiRequest } from "./client";

export function listIntegrationsOverview({ signal } = {}) {
  return apiRequest("/api/platform/integrations", { signal });
}

export function listCompanyIntegrations(companyId, { signal } = {}) {
  return apiRequest(`/api/platform/companies/${companyId}/integrations`, { signal });
}

export function getCompanyIntegration(companyId, integrationId) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}`,
  );
}

export function createCompanyIntegration(companyId, payload) {
  return apiRequest(`/api/platform/companies/${companyId}/integrations`, {
    method: "POST",
    body: payload,
  });
}

export function updateCompanyIntegration(companyId, integrationId, payload) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
}

export function deleteCompanyIntegration(companyId, integrationId) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}`,
    { method: "DELETE" },
  );
}

export function rotateWebhook(companyId, integrationId) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}/rotate-webhook`,
    { method: "POST" },
  );
}

export function connectSallaIntegration(companyId, integrationId) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}/salla/connect`,
    { method: "POST" },
  );
}

export function connectZidIntegration(companyId, integrationId) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}/zid/connect`,
    { method: "POST" },
  );
}

export function syncZidWebhooks(companyId, integrationId) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}/zid/webhooks/sync`,
    { method: "POST" },
  );
}

export function testIntegration(companyId, integrationId) {
  return apiRequest(
    `/api/platform/companies/${companyId}/integrations/${integrationId}/test`,
    { method: "POST" },
  );
}
