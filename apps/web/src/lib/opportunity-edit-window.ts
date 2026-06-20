const EDIT_WINDOW_MS = 30 * 60 * 1000;

function getActivationDate(opportunity: any) {
  const value = opportunity?.approvedAt ?? opportunity?.publishedAt ?? opportunity?.createdAt ?? null;
  if (!value) return null;

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isOpportunityEditLocked(opportunity: any, nowMs = Date.now()) {
  if (!opportunity || opportunity.status !== 'ACTIVE') return false;

  const activationDate = getActivationDate(opportunity);
  if (!activationDate) return false;

  return nowMs - activationDate.getTime() >= EDIT_WINDOW_MS;
}

export function getOpportunityEditLockReason(opportunity: any, nowMs = Date.now()) {
  if (!isOpportunityEditLocked(opportunity, nowMs)) return '';
  return 'Active jobs can only be edited within 30 minutes of activation.';
}
