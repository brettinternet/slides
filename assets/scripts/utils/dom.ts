/**
 * Stop event bubbling
 */
export const stopPropagation = (ev: Event) => {
  ev.stopPropagation()
}

/**
 * Determine if page is loaded in iFrame (such as notes window)
 * @source https://stackoverflow.com/a/326076/6817437
 */
export const inIframe = () => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
}
