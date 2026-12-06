import type Reveal from 'reveal.js'

export const setupViewer = (reveal: Reveal) => {
  reveal.getRevealElement().classList.add('viewer-synced')

  const resumeButtons = document.getElementsByClassName(
    'resume-button',
  ) as HTMLCollectionOf<HTMLElement>
  Array.from(resumeButtons).forEach((el) => {
    el.remove()
  })
}

export const teardownViewer = (reveal: Reveal) => {
  reveal.getRevealElement().classList.remove('viewer-synced')
}

const setSyncStatus = (enabled: boolean) => {
  const sync = document.getElementById('sync')
  const syncStatusIconActive = document.getElementById(
    'sync-status-icon-active',
  )
  const syncStatusIconInactive = document.getElementById(
    'sync-status-icon-inactive',
  )
  const syncStatusText = document.getElementById('sync-status-text')
  if (sync) {
    sync.classList.toggle('active', enabled)
    sync.title = enabled ? 'Unfollow' : 'Follow'
  }
  if (syncStatusIconInactive) {
    syncStatusIconInactive.style.display = enabled ? 'none' : ''
  }
  if (syncStatusIconActive) {
    syncStatusIconActive.style.display = enabled ? '' : 'none'
  }
  if (syncStatusText) {
    syncStatusText.textContent = enabled ? 'Following' : 'Not following'
  }
}

export const handleEnableSync = () => setSyncStatus(true)

export const handleDisableSync = () => setSyncStatus(false)

export const showSyncButton = () => {
  const syncButton = document.getElementById('sync')
  if (syncButton) {
    syncButton.style.display = ''
  }
}

export const hideSyncButton = () => {
  const syncButton = document.getElementById('sync')
  if (syncButton) {
    syncButton.style.display = 'none'
    handleDisableSync()
  }
}
