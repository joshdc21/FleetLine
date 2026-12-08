import { useEffect, useRef } from 'react'
import './LogoutConfirmDialog.css'

function LogoutConfirmDialog({ onConfirm, onCancel }) {
  const panelRef = useRef(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement
    const panel = panelRef.current
    const originalOverflow = document.body.style.overflow

    panel?.focus()
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
        return
      }

      if (event.key !== 'Tab' || !panel) return

      const focusable = panel.querySelectorAll('button')
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = originalOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [onCancel])

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) onCancel()
  }

  return (
    <div className="logout-dialog" onClick={handleBackdropClick}>
      <div
        ref={panelRef}
        className="logout-dialog__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-dialog-title"
        aria-describedby="logout-dialog-description"
        tabIndex={-1}
      >
        <div className="logout-dialog__header">
          <h2 className="logout-dialog__title" id="logout-dialog-title">
            Log out of Fleetline?
          </h2>
          <button
            type="button"
            className="logout-dialog__close"
            aria-label="Close dialog"
            onClick={onCancel}
          >
            ×
          </button>
        </div>

        <p className="logout-dialog__description" id="logout-dialog-description">
          You’ll be signed out of the admin workspace. You can sign in again
          whenever you need.
        </p>

        <div className="logout-dialog__actions">
          <button
            type="button"
            className="logout-dialog__button logout-dialog__button--cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="logout-dialog__button logout-dialog__button--confirm"
            onClick={onConfirm}
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  )
}

export default LogoutConfirmDialog
