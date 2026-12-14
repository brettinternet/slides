import { type User, updateProfile } from 'firebase/auth'

import { stopPropagation } from '../utils/dom'

const withElement = (id: string, callback: (element: HTMLElement) => void) => {
  const element = document.getElementById(id)
  if (element) {
    callback(element)
  }
}

const setVisible = (id: string, visible: boolean) => {
  withElement(id, (element) => {
    element.style.display = visible ? '' : 'none'
    element.setAttribute('aria-hidden', String(!visible))
  })
}

/**
 * Header
 */

export const showHeader = () => {
  setVisible('header', true)
}

export const showUserMenu = (ev: MouseEvent) => {
  stopPropagation(ev)
  withElement('user-dropdown', (userDropdown) => {
    userDropdown.onclick = stopPropagation
    setVisible('user-dropdown', true)
    document.addEventListener('click', handleDocumentDropdownClick)
  })
  withElement('user-menu', (userMenu) => {
    userMenu.classList.add('opaque')
    userMenu.setAttribute('aria-expanded', 'true')
    userMenu.onclick = hideUserMenu
  })
}

export const hideUserMenu = () => {
  setVisible('user-dropdown', false)
  document.removeEventListener('click', handleDocumentDropdownClick)
  withElement('user-menu', (userMenu) => {
    userMenu.classList.remove('opaque')
    userMenu.setAttribute('aria-expanded', 'false')
    userMenu.onclick = showUserMenu
  })
}

function handleDocumentDropdownClick() {
  hideUserMenu()
}

/**
 * Auth
 */

export const handleSignOut = () => {
  hideUserMenu()
  showSignInButton()
  const userIcon = document.getElementById('user-icon')
  if (userIcon) {
    userIcon.classList.remove('with-image')
    userIcon.querySelector('img')?.remove()
  }
}

export const showSignInButton = () => {
  setAuthControlsVisibility(true)
}

const setAuthControlsVisibility = (showSignIn: boolean) => {
  setVisible('sign-in', showSignIn)
  setVisible('user-menu', !showSignIn)
}

/**
 * Login side effects
 */

const hideSignIn = () => {
  setAuthControlsVisibility(false)
}

const setDisplayName = (user: User) => {
  let displayName = user.displayName
  if (!displayName) {
    displayName = 'anonymous'
    void updateProfile(user, { displayName })
  }

  const username = document.getElementById('username')
  if (username) {
    username.textContent = displayName
    username.style.display = 'block'
  }
}

const setUserImage = (user: User) => {
  const userIcon = document.getElementById('user-icon')
  if (userIcon) {
    userIcon.classList.remove('with-image')
    userIcon.querySelector('img')?.remove()
    if (user.photoURL) {
      userIcon.classList.add('with-image')
      const image = document.createElement('img')
      image.src = user.photoURL
      image.alt = user.displayName || ''
      userIcon.appendChild(image)
    }
  }
}

export const handleSignedIn = (user: User) => {
  hideSignIn()

  setDisplayName(user)
  setUserImage(user)
}
