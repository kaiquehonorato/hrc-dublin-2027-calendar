// Registers the jest-dom matchers (toBeInTheDocument, toHaveTextContent, ...) for every test file.
import '@testing-library/jest-dom/vitest'

// jsdom has <dialog> but not showModal() / close(). Setting `open` is enough for the tests.
const dialogPrototype = HTMLDialogElement.prototype as Partial<HTMLDialogElement>
if (!dialogPrototype.showModal) {
  dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  dialogPrototype.close = function close(this: HTMLDialogElement) {
    this.open = false
  }
}
