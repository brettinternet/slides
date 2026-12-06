import type { FirebaseApp } from 'firebase/app'
import { getAuth, onAuthStateChanged, type User } from 'firebase/auth'
import type { DatabaseReference, DataSnapshot } from 'firebase/database'
import * as firebaseDatabase from 'firebase/database'
import type Reveal from 'reveal.js'

import type { DbPaths } from '../firebase'
import { isNotALinkToSlide } from '../utils/url'
import {
  handleDisableSync,
  handleEnableSync,
  hideSyncButton,
  setupViewer,
  showSyncButton,
  teardownViewer,
} from './handlers'

type RevealEvent = Parameters<Parameters<Reveal['addEventListener']>[1]>[0]

type Indices = {
  h: number
  v: number
  f?: number | null
}

enum State {
  OVERVIEW_SHOWN = 'overviewshown',
  OVERVIEW_HIDDEN = 'overviewhidden',
}

type PresentationStore = {
  state: State
  indices: Indices
  autoSlide: boolean
  paused: boolean
  presenterUid?: string
  sourceInstanceId?: string
}

type Args = {
  app: FirebaseApp
  reveal: Reveal
  instanceId: string
  presenterUids: string[]
  dbPaths: DbPaths
}

const isValidState = (value: unknown): value is State =>
  value === State.OVERVIEW_SHOWN || value === State.OVERVIEW_HIDDEN

const parsePresentationStore = (raw: unknown): PresentationStore | null => {
  if (typeof raw !== 'object' || raw === null) {
    return null
  }
  const candidate = raw as Record<string, unknown>
  const indices = candidate.indices as Record<string, unknown> | undefined
  if (
    !isValidState(candidate.state) ||
    typeof indices !== 'object' ||
    indices === null ||
    typeof indices.h !== 'number' ||
    typeof indices.v !== 'number' ||
    typeof candidate.autoSlide !== 'boolean' ||
    typeof candidate.paused !== 'boolean'
  ) {
    return null
  }

  const fragment =
    typeof indices.f === 'number' || indices.f === null ? indices.f : null

  return {
    state: candidate.state,
    indices: {
      h: indices.h,
      v: indices.v,
      f: fragment,
    },
    autoSlide: candidate.autoSlide,
    paused: candidate.paused,
    presenterUid:
      typeof candidate.presenterUid === 'string'
        ? candidate.presenterUid
        : undefined,
    sourceInstanceId:
      typeof candidate.sourceInstanceId === 'string'
        ? candidate.sourceInstanceId
        : undefined,
  }
}

export class Sync {
  isSynced = false
  isActivePresentation = false
  instanceId: string
  app: FirebaseApp
  reveal: Reveal
  presenterUids: string[]
  presenterValues?: PresentationStore | null
  explicitUnfollow = false
  private ref: DatabaseReference
  private magneticTimeout?: number
  private magneticTimeoutTime = 1000
  private isApplyingRemoteUpdate = false
  private hasRegisteredDisconnect = false

  constructor({ app, reveal, instanceId, presenterUids, dbPaths }: Args) {
    this.app = app
    this.reveal = reveal
    this.presenterUids = presenterUids
    this.instanceId = instanceId
    const db = firebaseDatabase.getDatabase(app)
    this.ref = firebaseDatabase.ref(db, dbPaths.presentation)

    onAuthStateChanged(getAuth(app), (user: User | null) => {
      if (user && this.isAuthorizedPresenter()) {
        this.registerPresenterDisconnect()
        this.handleRevealEvent()
      }
    })
    reveal.addEventListener('slidechanged', this.handleRevealEvent)
    reveal.addEventListener('fragmentshown', this.handleRevealEvent)
    reveal.addEventListener('fragmenthidden', this.handleRevealEvent)
    reveal.addEventListener('overviewhidden', this.handleRevealEvent)
    reveal.addEventListener('overviewshown', this.handleRevealEvent)
    reveal.addEventListener('autoslidepaused', this.handleRevealEvent)
    reveal.addEventListener('autoslideresumed', this.handleRevealEvent)
    reveal.addEventListener('paused', this.handleRevealEvent)
    reveal.addEventListener('resumed', this.handleRevealEvent)

    const isReady = reveal.getRevealElement().classList.contains('ready')
    if (isReady) {
      this.handleRevealReady()
    } else {
      reveal.addEventListener('ready', this.handleRevealReady)
    }

    firebaseDatabase.onValue(this.ref, this.handleServerChange)

    const sync = document.getElementById('sync') as HTMLButtonElement | null
    if (sync) {
      sync.addEventListener('click', () => {
        if (this.isSynced) {
          this.stopSync(true)
        } else {
          this.startSync()
        }
      })
    }

    this.startSync()
  }

  private registerPresenterDisconnect = () => {
    if (this.hasRegisteredDisconnect) {
      return
    }
    this.hasRegisteredDisconnect = true
    void firebaseDatabase.onDisconnect(this.ref).remove()
  }

  public endPresenterSession = async () => {
    if (!this.isAuthorizedPresenter()) {
      return
    }
    if (this.hasRegisteredDisconnect) {
      this.hasRegisteredDisconnect = false
      await firebaseDatabase.onDisconnect(this.ref).cancel()
    }
    await firebaseDatabase.remove(this.ref)
  }

  private startSync = () => {
    this.isSynced = true
    this.explicitUnfollow = false
    handleEnableSync()
    if (!this.isAuthorizedPresenter()) {
      this.updateSlides()
    }
  }

  /**
   * Server value change from presenter
   */
  private handleServerChange = (snapshot: DataSnapshot) => {
    const values = this.getSnapshotValues(snapshot)
    this.presenterValues = values

    if (this.isAuthorizedPresenter()) {
      if (values && values.sourceInstanceId !== this.instanceId) {
        this.updateSlides(values)
      }
      return
    }

    if (values) {
      if (!this.isActivePresentation) {
        this.initializeViewerPresentation()
      }
      if (this.isSynced) {
        this.updateSlides(values)
      }
    } else {
      this.endPresentation()
    }
  }

  private updateSlides = (values = this.presenterValues) => {
    if (!values) {
      return
    }
    this.isApplyingRemoteUpdate = true
    try {
      if (values.paused !== this.reveal.isPaused()) {
        this.reveal.togglePause(values.paused)
      }

      if (values.autoSlide !== this.reveal.isAutoSliding()) {
        this.reveal.toggleAutoSlide(values.autoSlide)
      }

      this.setSlideLocation(values.indices)
      this.setSlideState(values.state)
    } finally {
      this.isApplyingRemoteUpdate = false
    }
  }

  private getSnapshotValues = (
    snapshot: DataSnapshot,
  ): PresentationStore | null =>
    snapshot.exists() ? parsePresentationStore(snapshot.val()) : null

  private stopSync = (explicit = false) => {
    this.explicitUnfollow = explicit
    this.isSynced = false
    handleDisableSync()
  }

  private getState = (): State =>
    this.reveal.isOverview() ? State.OVERVIEW_SHOWN : State.OVERVIEW_HIDDEN

  private handleRevealEvent = (_event?: RevealEvent) => {
    if (this.isApplyingRemoteUpdate) {
      return
    }
    if (this.isAuthorizedPresenter()) {
      this.emitRevealAction(this.getState(), this.reveal.getIndices())
    } else {
      this.handleRoamingUser(this.reveal.getIndices())
    }
  }

  /**
   * Magnetic follow - allow participants to roam and come back
   */
  private handleRoamingUser = (position?: Indices) => {
    if (this.magneticTimeout) {
      window.clearTimeout(this.magneticTimeout)
    }
    const autoSlide = this.reveal.isAutoSliding()
    const paused = this.reveal.isPaused()
    if (
      !this.explicitUnfollow &&
      this.presenterValues &&
      !this.isAuthorizedPresenter()
    ) {
      if (!this.isSynced) {
        this.magneticTimeout = window.setTimeout(() => {
          const currentPosition = this.reveal.getIndices()
          if (
            this.presenterValues &&
            this.presenterValues.state === State.OVERVIEW_HIDDEN &&
            this.isSameSlideLocation(
              currentPosition,
              this.presenterValues.indices,
            )
          ) {
            this.startSync()
          }
        }, this.magneticTimeoutTime)
      } else if (
        (position &&
          !this.isSameSlideLocation(position, this.presenterValues.indices)) ||
        autoSlide !== this.presenterValues.autoSlide ||
        paused !== this.presenterValues.paused
      ) {
        this.stopSync()
      }
    }
  }

  private isSameSlideLocation = (left: Indices, right: Indices): boolean =>
    left.h === right.h &&
    left.v === right.v &&
    (left.f ?? null) === (right.f ?? null)

  private setSlideState = (state?: State) => {
    switch (state) {
      case State.OVERVIEW_SHOWN:
        if (!this.reveal.isOverview()) {
          this.reveal.toggleOverview(true)
        }
        break
      default:
        if (this.reveal.isOverview()) {
          this.reveal.toggleOverview(false)
        }
        break
    }
  }

  private setSlideLocation = (indices: Indices = { h: 0, v: 0 }) => {
    this.reveal.slide(indices.h ?? 0, indices.v ?? 0, indices.f ?? undefined)
  }

  private emitRevealAction = (state: State, indices: Indices) => {
    this.registerPresenterDisconnect()
    const values: PresentationStore = {
      state,
      indices: {
        h: indices.h,
        v: indices.v,
        f: indices.f ?? null,
      },
      autoSlide: this.reveal.isAutoSliding(),
      paused: this.reveal.isPaused(),
      presenterUid: this.getActiveUser()?.uid,
      sourceInstanceId: this.instanceId,
    }
    void firebaseDatabase.set(this.ref, values)
  }

  private getActiveUser = (): User | null => getAuth(this.app).currentUser

  public isAuthorizedPresenter = (): boolean => {
    const currentUser = this.getActiveUser()
    return currentUser ? this.presenterUids.includes(currentUser.uid) : false
  }

  private initializeViewerPresentation = () => {
    if (!this.isAuthorizedPresenter()) {
      setupViewer(this.reveal)
      showSyncButton()
      this.isActivePresentation = true
      if (!this.isSynced) {
        this.startSync()
      }
    }
  }

  private endPresentation = () => {
    this.isActivePresentation = false
    this.isSynced = false
    window.clearTimeout(this.magneticTimeout)
    teardownViewer(this.reveal)
    hideSyncButton()
  }

  private handleRevealReady = () => {
    this.modifyExternalPresentationLinks()
  }

  /**
   * If link is external, open it in a new tab and pause the presentation
   */
  private modifyExternalPresentationLinks = () => {
    Array.from(document.links).forEach((anchor) => {
      anchor.addEventListener('click', (event) => {
        if (
          (isNotALinkToSlide(anchor.href) || anchor.target === '_blank') &&
          this.isAuthorizedPresenter()
        ) {
          event.preventDefault()
          if (!this.reveal.isPaused()) {
            this.reveal.togglePause()
          }
          window.open(anchor.href, '_blank', 'noopener,noreferrer')
        }
      })
    })
  }
}

export default (args: Args) => new Sync(args)
