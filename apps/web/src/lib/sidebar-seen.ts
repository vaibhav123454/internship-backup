'use client'

export type SidebarRole = 'candidate' | 'employer' | 'institute' | 'admin'

export const SIDEBAR_SEEN_STORAGE_KEY = 'ia-sidebar-seen-counts-v1'
export const SIDEBAR_SEEN_UPDATED_EVENT = 'ia-sidebar-seen-updated'

export type SidebarSeenMap = Record<string, number>
export type SidebarBucketTotals = Record<string, number>

export function readSidebarSeenMap(): SidebarSeenMap {
  if (typeof window === 'undefined') return {}

  try {
    const raw = window.localStorage.getItem(SIDEBAR_SEEN_STORAGE_KEY)
    if (!raw) return {}

    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as SidebarSeenMap) : {}
  } catch {
    return {}
  }
}

export function writeSidebarSeenMap(value: SidebarSeenMap) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(SIDEBAR_SEEN_STORAGE_KEY, JSON.stringify(value))
    window.dispatchEvent(new Event(SIDEBAR_SEEN_UPDATED_EVENT))
  } catch {
    // no-op
  }
}

export function getSidebarSeenKey(role: SidebarRole, href: string) {
  return `${role}:${href}`
}

export function getSidebarBucketSeenKey(role: SidebarRole, href: string, bucket: string) {
  return `${role}:${href}::${bucket}`
}

export function clampSidebarSeenBuckets(role: SidebarRole, href: string, totals: SidebarBucketTotals) {
  if (typeof window === 'undefined') return

  const current = readSidebarSeenMap()
  const next = { ...current }
  let changed = false

  Object.entries(totals).forEach(([bucket, total]) => {
    const safeTotal = Math.max(0, Number(total ?? 0))
    const key = getSidebarBucketSeenKey(role, href, bucket)
    const currentSeen = Math.max(0, Number(next[key] ?? 0))

    if (currentSeen > safeTotal) {
      next[key] = safeTotal
      changed = true
    }
  })

  if (changed) {
    writeSidebarSeenMap(next)
  }
}

export function markSidebarBucketsSeen(role: SidebarRole, href: string, totals: SidebarBucketTotals, buckets?: string[]) {
  if (typeof window === 'undefined') return

  const current = readSidebarSeenMap()
  const next = { ...current }
  const targetBuckets = Array.isArray(buckets) && buckets.length > 0 ? buckets : Object.keys(totals)
  let changed = false

  targetBuckets.forEach((bucket) => {
    if (!(bucket in totals)) return
    const key = getSidebarBucketSeenKey(role, href, bucket)
    const safeTotal = Math.max(0, Number(totals[bucket] ?? 0))

    if (Number(next[key] ?? 0) !== safeTotal) {
      next[key] = safeTotal
      changed = true
    }
  })

  if (changed) {
    writeSidebarSeenMap(next)
  }
}

export function getSidebarBucketUnseenTotal(role: SidebarRole, href: string, totals: SidebarBucketTotals, seenMap?: SidebarSeenMap) {
  const source = seenMap ?? readSidebarSeenMap()

  return Object.entries(totals).reduce((sum, [bucket, total]) => {
    const safeTotal = Math.max(0, Number(total ?? 0))
    const seen = Math.max(0, Number(source[getSidebarBucketSeenKey(role, href, bucket)] ?? 0))
    return sum + Math.max(0, safeTotal - seen)
  }, 0)
}
