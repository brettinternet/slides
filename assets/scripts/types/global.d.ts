import type Reveal from 'reveal.js'

declare global {
  interface Window {
    Reveal?: Reveal
  }
}
