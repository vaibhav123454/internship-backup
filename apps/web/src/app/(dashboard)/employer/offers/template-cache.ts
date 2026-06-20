import { normalizeOfferTemplateCategory } from './template-categories';

const PENDING_TEMPLATE_STORAGE_KEY = 'ia:offer-template:last-saved';

export function normalizeOfferTemplateRecord(template: any) {
  if (!template || typeof template !== 'object' || !template.id) return null;

  return {
    ...template,
    name: String(template.name ?? 'Untitled Template'),
    category: normalizeOfferTemplateCategory(template.category),
    isActive: template.isActive !== false,
    isDefault: !!template.isDefault,
    currentVersion: Number.isFinite(Number(template.currentVersion)) ? Number(template.currentVersion) : 1,
    updatedAt: template.updatedAt ?? new Date().toISOString(),
    _count: {
      offerLetters: Number(template?._count?.offerLetters ?? 0),
    },
  };
}

export function persistPendingOfferTemplate(template: any) {
  if (typeof window === 'undefined') return;

  const normalizedTemplate = normalizeOfferTemplateRecord(template);
  if (!normalizedTemplate) return;

  window.sessionStorage.setItem(
    PENDING_TEMPLATE_STORAGE_KEY,
    JSON.stringify(normalizedTemplate),
  );
}

export function readPendingOfferTemplate() {
  if (typeof window === 'undefined') return null;

  const rawValue = window.sessionStorage.getItem(PENDING_TEMPLATE_STORAGE_KEY);
  if (!rawValue) return null;

  try {
    return normalizeOfferTemplateRecord(JSON.parse(rawValue));
  } catch {
    window.sessionStorage.removeItem(PENDING_TEMPLATE_STORAGE_KEY);
    return null;
  }
}

export function clearPendingOfferTemplate(templateId?: string) {
  if (typeof window === 'undefined') return;

  if (!templateId) {
    window.sessionStorage.removeItem(PENDING_TEMPLATE_STORAGE_KEY);
    return;
  }

  const pendingTemplate = readPendingOfferTemplate();
  if (pendingTemplate?.id === templateId) {
    window.sessionStorage.removeItem(PENDING_TEMPLATE_STORAGE_KEY);
  }
}

export function mergeOfferTemplates(templates: any[], pendingTemplate: any) {
  const normalizedPendingTemplate = normalizeOfferTemplateRecord(pendingTemplate);
  if (!normalizedPendingTemplate) return templates;

  return [
    normalizedPendingTemplate,
    ...templates.filter((template) => template?.id !== normalizedPendingTemplate.id),
  ];
}
