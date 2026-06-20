function getAssetBaseUrl() {
  const apiBase = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (apiBase) {
    return apiBase.replace(/\/api\/v1\/?$/, '').replace(/\/$/, '');
  }

  if (typeof window !== 'undefined') {
    return window.location.origin.replace(/\/$/, '');
  }

  return '';
}

export function resolveAssetUrl(url?: string | null) {
  const rawUrl = String(url ?? '').trim();
  if (!rawUrl) return '';

  if (/^(?:https?:|data:|blob:)/i.test(rawUrl)) {
    return rawUrl;
  }

  if (rawUrl.startsWith('//')) {
    return `https:${rawUrl}`;
  }

  const baseUrl = getAssetBaseUrl();
  const normalizedPath = rawUrl.startsWith('/')
    ? rawUrl
    : rawUrl.includes('/uploads/')
    ? rawUrl.slice(rawUrl.indexOf('/uploads/'))
    : `/${rawUrl}`;

  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
}
