import { initializeAnalytics } from 'firebase/analytics'
import { type FirebaseOptions, initializeApp } from 'firebase/app'
import type Reveal from 'reveal.js'

import { getSlug } from '../utils/url'
import setupAuth from './auth'
import header from './header'

export type DbPaths = {
  presentation: string
}

const getInstanceId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`

const getDbPaths = (slug: string): DbPaths => ({
  presentation: `presentations/${slug}`,
})

export default (reveal: Reveal, config: FirebaseOptions) => {
  const dbPaths = getDbPaths(getSlug())
  const instanceId = getInstanceId()

  const app = initializeApp(config)
  if (config.measurementId) {
    initializeAnalytics(app)
  }

  header(reveal)

  return {
    app,
    dbPaths,
    instanceId,
    setupAuth: (onBeforeSignOut?: () => Promise<void> | void) =>
      setupAuth(app, onBeforeSignOut),
  }
}
