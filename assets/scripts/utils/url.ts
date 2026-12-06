const normalizeDeckPath = (pathname: string) =>
  pathname.replace(/\/index\.html$/, '').replace(/\/$/, '')

/**
 * Return true when href points to an external http(s) URL outside the current slide deck.
 */
export const isNotALinkToSlide = (href: string): boolean => {
  if (!href) {
    return false
  }
  try {
    const target = new URL(href, window.location.href)
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      return false
    }
    return (
      target.origin !== window.location.origin ||
      normalizeDeckPath(target.pathname) !==
        normalizeDeckPath(window.location.pathname)
    )
  } catch {
    return false
  }
}

const sanitizeSlug = (raw: string): string =>
  raw.replace(/[.#$[\]/]/g, '-').replace(/^-+|-+$/g, '')

export const getSlug = (): string => {
  const headerSlug = document.getElementById('header')?.dataset.slug
  if (headerSlug) {
    return sanitizeSlug(headerSlug)
  }
  const normalized = normalizeDeckPath(window.location.pathname)
  const segment = normalized.substring(normalized.lastIndexOf('/') + 1)
  return sanitizeSlug(segment) || 'root'
}
