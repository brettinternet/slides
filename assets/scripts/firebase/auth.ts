import type { FirebaseApp } from 'firebase/app'
import {
  GithubAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth'

import { ToastType, toast } from '../utils/toast'
import { handleSignedIn, handleSignOut } from './handlers'

const IGNORED_POPUP_ERROR_CODES = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
])

const getErrorCode = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : undefined

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : 'Authentication failed'

export default (
  app: FirebaseApp,
  onBeforeSignOut?: () => Promise<void> | void,
) => {
  const auth = getAuth(app)
  const provider = new GithubAuthProvider()

  onAuthStateChanged(
    auth,
    (user) => {
      if (user) {
        handleSignedIn(user)
      } else {
        handleSignOut()
      }
    },
    (error) => {
      toast(error.message, ToastType.Error)
    },
  )

  const signInButton = document.getElementById('sign-in')
  signInButton?.addEventListener('click', () => {
    void signInWithPopup(auth, provider).catch((error: unknown) => {
      const code = getErrorCode(error)
      if (!code || !IGNORED_POPUP_ERROR_CODES.has(code)) {
        toast(getErrorMessage(error), ToastType.Error)
      }
    })
  })

  const signOutButton = document.getElementById('sign-out')
  signOutButton?.addEventListener('click', () => {
    void (async () => {
      try {
        await onBeforeSignOut?.()
        await signOut(auth)
      } catch (error: unknown) {
        toast(getErrorMessage(error), ToastType.Error)
      }
    })()
  })
}
