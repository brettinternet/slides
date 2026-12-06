import type { FirebaseApp } from 'firebase/app'
import type Reveal from 'reveal.js'

import type { DbPaths } from '../firebase'
import slideSync from './sync'

type Args = {
  reveal: Reveal
  app: FirebaseApp
  instanceId: string
  presenterUids: string[]
  dbPaths: DbPaths
}

export default ({ reveal, app, instanceId, presenterUids, dbPaths }: Args) =>
  slideSync({
    app,
    reveal,
    instanceId,
    presenterUids,
    dbPaths,
  })
