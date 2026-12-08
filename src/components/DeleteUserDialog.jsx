import { useEffect, useRef, useState } from 'react'
import './Dialog.css'

function DeleteUserDialog({ user, onConfirm, onCancel, onSoftDelete }) {
  const dialogRef = useRef(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const [isSoftDeleting, setIsSoftDeleting] = useState(false)
  const [isSoftAvailable, setIsSoftAvailable] = useState(false)
  const [confirmError, setConfirmError] = useState('')
  const isBusy = isConfirming || isSoftDeleting

  useEffect(() => {
    const confirmBtn = dialogRef.current?.querySelector('.dialog__btn--danger')
    confirmBtn?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isBusy) onCancel()
      if (e.key === 'Tab') trapFocus(e)
    }
    document.addEventListener('keydown', handleKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isBusy, onCancel])

  function trapFocus(e) {
    const focusable = dialogRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    if (!focusable?.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  async function handleConfirm() {
    setIsConfirming(true)
    setConfirmError('')
    let confirmed = false
    try {
      await onConfirm()
      confirmed = true
    } catch (error) {
      setConfirmError(error instanceof Error ? error.message : 'Could not delete the user.')
      setIsSoftAvailable(
        error?.status === 409 || error?.details?.reason === 'user_has_active_bookings'
      )
    } finally {
      if (!confirmed) setIsConfirming(false)
    }
  }

  async function handleSoftDelete() {
    if (!onSoftDelete) return

    setIsSoftDeleting(true)
    setConfirmError('')
    try {
      await onSoftDelete()
    } catch (error) {
      setConfirmError(
        error instanceof Error ? error.message : 'Could not disable the account.'
      )
    } finally {
      setIsSoftDeleting(false)
    }
  }

  return (
    <div className="dialog-overlay" onClick={isConfirming ? undefined : onCancel} role="dialog" aria-modal="true" aria-labelledby="delete-user-title">
      <div className="dialog dialog--confirm" ref={dialogRef} onClick={(e) => e.stopPropagation()}>
        <header className="dialog__header">
          <h2 id="delete-user-title" className="dialog__title">Delete user?</h2>
          <button type="button" className="dialog__close" onClick={onCancel} aria-label="Close dialog" disabled={isConfirming}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p className="dialog__user-identity">{user?.fullName} · {user?.id}</p>
        <p className="dialog__message">
          This customer record will be permanently deleted. Review any linked bookings before continuing.
        </p>
        {confirmError ? <p className="dialog__error" role="alert">{confirmError}</p> : null}
        {isSoftAvailable ? (
          <p className="dialog__soft-hint">
            This account still has an active booking, so it cannot be deleted. You can disable it
            instead — the history is kept and it simply cannot sign in or book again.
          </p>
        ) : null}
        <p className="dialog__warning">This action cannot be undone.</p>
        <div className="dialog__actions">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onCancel} disabled={isBusy}>
            Cancel
          </button>
          {isSoftAvailable ? (
            <button type="button" className="dialog__btn dialog__btn--soft" onClick={handleSoftDelete} disabled={isBusy}>
              {isSoftDeleting ? 'Disabling…' : 'Disable account instead'}
            </button>
          ) : null}
          <button type="button" className="dialog__btn dialog__btn--danger" onClick={handleConfirm} disabled={isBusy}>
            {isConfirming ? 'Deleting…' : 'Delete user'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteUserDialog