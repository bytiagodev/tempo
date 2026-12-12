import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// jsdom has the dialog element but not its modal methods
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true
}

HTMLDialogElement.prototype.close ??= function close() {
  this.open = false
  this.dispatchEvent(new Event('close'))
}

// jsdom does not lay out the page, so it has nothing to scroll
Element.prototype.scrollIntoView ??= function scrollIntoView() {}

// jsdom does not evaluate media queries
window.matchMedia ??= (query) =>
  Object.assign(new EventTarget(), { media: query, matches: false })

afterEach(() => {
  cleanup()
})
