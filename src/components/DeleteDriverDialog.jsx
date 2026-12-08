import { useEffect, useRef, useState } from 'react'
import './Dialog.css'

function DeleteDriverDialog({ driver, onConfirm, onCancel, onSoftDelete }) {
  const dialogRef = useRef(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const [isRetiring, setIsRetiring] = useState(false)
  const [isSoftAvailable, setIsSoftAvailable] = useState(false)
  const [confirmError, setConfirmError] = useState('')
  const isBusy = isConfirming || isRetiring

  useEffect(() => {
    dialogRef.current?.querySelector('.dialog__btn--danger')?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isBusy) onCancel()
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll('button:not(:disabled)')
      if (!focusable?.length) return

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
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isBusy, onCancel])

  async function handleConfirm() {
    setIsConfirming(true)
    setConfirmError('')
    let confirmed = false
    try {
      await onConfirm()
      confirmed = true
    } catch (error) {
      setConfirmError(error instanceof Error ? error.message : 'Could not delete the driver.')
      setIsSoftAvailable(
        error?.status === 409 || error?.details?.reason === 'driver_has_active_bookings'
      )
    } finally {
      if (!confirmed) setIsConfirming(false)
    }
  }

  async function handleSoftDelete() {
    if (!onSoftDelete) return

    setIsRetiring(true)
    setConfirmError('')
    try {
      await onSoftDelete()
    } catch (error) {
      setConfirmError(error instanceof Error ? error.message : 'Could not retire the driver.')
    } finally {
      setIsRetiring(false)
    }
  }

  return (
    <div
      className="dialog-overlay"
      onClick={isConfirming ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-driver-title"
    >
      <div
        className="dialog dialog--confirm"
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dialog__header">
          <h2 id="delete-driver-title" className="dialog__title">Delete driver?</h2>
          <button
            type="button"
            className="dialog__close"
            onClick={onCancel}
            aria-label="Close dialog"
            disabled={isBusy}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p className="dialog__user-identity">{driver.fullName} · {driver.id}</p>
        <p className="dialog__message">
          This driver profile and photo will be permanently deleted. Review any upcoming assignments first.
        </p>
        {confirmError ? <p className="dialog__error" role="alert">{confirmError}</p> : null}
        {isSoftAvailable ? (
          <p className="dialog__soft-hint">
            This driver still has an active booking, so the profile cannot be deleted. You can retire
            them instead — history is kept and they simply cannot be assigned to new rentals.
          </p>
        ) : null}
        <p className="dialog__warning">This action cannot be undone.</p>
        <div className="dialog__actions">
          <button
            type="button"
            className="dialog__btn dialog__btn--cancel"
            onClick={onCancel}
            disabled={isBusy}
          >
            Cancel
          </button>
          {isSoftAvailable ? (
            <button
              type="button"
              className="dialog__btn dialog__btn--soft"
              onClick={handleSoftDelete}
              disabled={isBusy}
            >
              {isRetiring ? 'Retiring…' : 'Retire driver instead'}
            </button>
          ) : null}
          <button
            type="button"
            className="dialog__btn dialog__btn--danger"
            onClick={handleConfirm}
            disabled={isBusy}
          >
            {isConfirming ? 'Deleting…' : 'Delete driver'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteDriverDialog
