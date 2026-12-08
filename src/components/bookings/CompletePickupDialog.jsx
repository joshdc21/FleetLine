import { useEffect, useRef, useState } from 'react'
import '../Dialog.css'

function CompletePickupDialog({ booking, photographedCount, totalZones, missingZones, onConfirm, onCancel }) {
  const dialogRef = useRef(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const [confirmError, setConfirmError] = useState('')

  useEffect(() => {
    dialogRef.current?.querySelector('.dialog__btn--primary')?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isConfirming) onCancel()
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
  }, [isConfirming, onCancel])

  async function handleConfirm() {
    setIsConfirming(true)
    setConfirmError('')
    try {
      await onConfirm()
    } catch (error) {
      setConfirmError(error instanceof Error ? error.message : 'Could not complete the pickup.')
      setIsConfirming(false)
    }
  }

  return (
    <div
      className="dialog-overlay"
      onClick={isConfirming ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-pickup-title"
    >
      <div
        className="dialog dialog--confirm"
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dialog__header">
          <h2 id="complete-pickup-title" className="dialog__title">Hand over the car?</h2>
          <button
            type="button"
            className="dialog__close"
            onClick={onCancel}
            aria-label="Close dialog"
            disabled={isConfirming}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p className="dialog__user-identity">#{booking.bookingCode} · {booking.customer}</p>
        <p className="dialog__message">
          {photographedCount} of {totalZones} zones have a photo. The booking will move to{' '}
          <strong>in progress</strong>, the pickup time is recorded and photos can no longer be added to the
          pickup record.
        </p>
        {missingZones.length ? (
          <p className="dialog__message">
            Not photographed yet: {missingZones.join(', ')}. You can still complete the pickup, but these zones
            will have no evidence.
          </p>
        ) : null}
        {confirmError ? <p className="dialog__error" role="alert">{confirmError}</p> : null}
        <p className="dialog__warning">This cannot be undone.</p>
        <div className="dialog__actions">
          <button
            type="button"
            className="dialog__btn dialog__btn--cancel"
            onClick={onCancel}
            disabled={isConfirming}
          >
            Keep photographing
          </button>
          <button
            type="button"
            className="dialog__btn dialog__btn--primary"
            onClick={handleConfirm}
            disabled={isConfirming}
          >
            {isConfirming ? 'Completing…' : 'Complete pickup'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CompletePickupDialog
