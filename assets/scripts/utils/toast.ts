export enum ToastType {
  Info = 0,
  Warn = 1,
  Error = 2,
}

const typeClasses: Record<ToastType, string> = {
  [ToastType.Info]: 'toast-info',
  [ToastType.Warn]: 'toast-warn',
  [ToastType.Error]: 'toast-error',
}

const TOAST_DURATION_MS = 5000

/**
 * App-wide non-blocking toast notification
 */
export const toast = (message: string, type: ToastType = ToastType.Info) => {
  const el = document.createElement('p')
  el.setAttribute('role', 'alert')
  el.classList.add('toast', typeClasses[type])
  el.textContent = message

  const dismiss = () => {
    window.clearTimeout(timer)
    el.remove()
  }

  const timer = window.setTimeout(dismiss, TOAST_DURATION_MS)
  el.addEventListener('click', dismiss)
  document.body.appendChild(el)
}
