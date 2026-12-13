import { apiRequest } from "./client";

/** People who started the public signup. status: incomplete | contacted | completed | all. */
export function listSignupLeads({ status = "incomplete", signal } = {}) {
  return apiRequest(`/api/platform/signup-leads?status=${encodeURIComponent(status)}`, { signal });
}

export function updateSignupLead(leadId, { contacted, note } = {}) {
  return apiRequest(`/api/platform/signup-leads/${encodeURIComponent(leadId)}`, {
    method: "PATCH",
    body: {
      ...(typeof contacted === "boolean" ? { contacted } : {}),
      ...(note !== undefined ? { note } : {}),
    },
  });
}
