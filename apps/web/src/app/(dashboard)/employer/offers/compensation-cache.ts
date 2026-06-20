const PENDING_COMPENSATION_STORAGE_KEY = 'ia:compensation:last-saved';

export function normalizeCompensationStructureRecord(structure: any) {
  if (!structure || typeof structure !== 'object' || !structure.id) return null;

  return {
    ...structure,
    name: String(structure.name ?? 'Untitled Structure'),
    grade: structure.grade ?? '',
    minCtc: structure.minCtc ?? 0,
    maxCtc: structure.maxCtc ?? 0,
    components: Array.isArray(structure.components) ? structure.components : structure.components ?? [],
    isActive: structure.isActive !== false,
    updatedAt: structure.updatedAt ?? new Date().toISOString(),
  };
}

export function persistPendingCompensationStructure(structure: any) {
  if (typeof window === 'undefined') return;

  const normalizedStructure = normalizeCompensationStructureRecord(structure);
  if (!normalizedStructure) return;

  window.sessionStorage.setItem(
    PENDING_COMPENSATION_STORAGE_KEY,
    JSON.stringify(normalizedStructure),
  );
}

export function readPendingCompensationStructure() {
  if (typeof window === 'undefined') return null;

  const rawValue = window.sessionStorage.getItem(PENDING_COMPENSATION_STORAGE_KEY);
  if (!rawValue) return null;

  try {
    return normalizeCompensationStructureRecord(JSON.parse(rawValue));
  } catch {
    window.sessionStorage.removeItem(PENDING_COMPENSATION_STORAGE_KEY);
    return null;
  }
}

export function clearPendingCompensationStructure(structureId?: string) {
  if (typeof window === 'undefined') return;

  if (!structureId) {
    window.sessionStorage.removeItem(PENDING_COMPENSATION_STORAGE_KEY);
    return;
  }

  const pendingStructure = readPendingCompensationStructure();
  if (pendingStructure?.id === structureId) {
    window.sessionStorage.removeItem(PENDING_COMPENSATION_STORAGE_KEY);
  }
}

export function mergeCompensationStructures(structures: any[], pendingStructure: any) {
  const normalizedPendingStructure = normalizeCompensationStructureRecord(pendingStructure);
  if (!normalizedPendingStructure) return structures;

  return [
    normalizedPendingStructure,
    ...structures.filter((structure) => structure?.id !== normalizedPendingStructure.id),
  ];
}
