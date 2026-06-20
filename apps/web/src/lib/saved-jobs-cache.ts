'use client';

import type { QueryClient } from '@tanstack/react-query';

const SAVED_JOBS_STORAGE_KEY = 'ia-saved-jobs-cache';

export function normalizeSavedJobsResponse(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.results)) return payload.results;
  return [];
}

export function mergeSavedJobsResponse(previous: any, nextItems: any[]) {
  if (Array.isArray(previous)) return nextItems;
  if (previous && typeof previous === 'object' && Array.isArray(previous.data)) {
    return { ...previous, data: nextItems };
  }
  return nextItems;
}

export function readSavedJobsCache(): any[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(SAVED_JOBS_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeSavedJobsCache(items: any[]) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(SAVED_JOBS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or serialization issues; network data remains source of truth.
  }
}

export async function invalidateSavedJobsViews(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['saved-jobs'] }),
    queryClient.invalidateQueries({ queryKey: ['analytics', 'candidate'] }),
    queryClient.invalidateQueries({ queryKey: ['analytics', 'candidate', 'dashboard'] }),
  ]);
}

function getSavedJobIdentity(item: any) {
  return item?.opportunityId ?? item?.opportunity?.id ?? item?.id ?? null;
}

export function mergeSavedJobsItems(...collections: any[][]) {
  const merged = new Map<string, any>();

  for (const items of collections) {
    for (const item of items ?? []) {
      const key = getSavedJobIdentity(item);
      if (!key) continue;

      const previous = merged.get(key);
      if (!previous) {
        merged.set(key, item);
        continue;
      }

      merged.set(key, {
        ...previous,
        ...item,
        opportunity: item?.opportunity ?? previous?.opportunity,
      });
    }
  }

  return Array.from(merged.values());
}
