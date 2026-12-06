import * as params from '@params'
import type { FirebaseOptions } from 'firebase/app'
import type Reveal from 'reveal.js'

import setupFirebase from './firebase'
import setupReveal from './reveal'
import setupSync from './sync'
import { inIframe } from './utils/dom'

const config: FirebaseOptions = {
  apiKey: params.firebaseApiKey,
  authDomain: params.firebaseAuthDomain,
  databaseURL: params.firebaseDatabaseUrl,
  appId: params.firebaseAppId,
  projectId: params.firebaseProjectId,
  measurementId: params.firebaseMeasurementId,
}

const hasFirebaseAPIKey = Boolean(config.apiKey)

const parsePresenterUids = (raw: string): string[] =>
  raw
    .split(',')
    .map((uid) => uid.trim())
    .filter(Boolean)

const main = (reveal: Reveal | undefined) => {
  if (inIframe() || !reveal) {
    return
  }

  try {
    setupReveal(reveal)
  } catch {
    // Non-fatal UI enhancement failure
  }

  if (!hasFirebaseAPIKey) {
    return
  }

  try {
    const { app, instanceId, dbPaths, setupAuth } = setupFirebase(
      reveal,
      config,
    )
    const sync = setupSync({
      reveal,
      app,
      dbPaths,
      instanceId,
      presenterUids: parsePresenterUids(params.presenterUids),
    })
    setupAuth(() => sync.endPresenterSession())
  } catch {
    // Firebase sync is optional; slides remain usable offline
  }
}

main(window.Reveal)
