import { useEffect, useRef, useState } from 'react'
import './Dialog.css'

function DeleteCarDialog({ car, onConfirm, onCancel, onSoftDelete }) {
  const dialogRef = useRef(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isHiding, setIsHiding] = useState(false)
  const [isSoftAvailable, setIsSoftAvailable] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const isBusy = isDeleting || isHiding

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
    setIsDeleting(true)
    setDeleteError('')
    let deleted = false
    try {
      await onConfirm()
      deleted = true
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete the car.')
      setIsSoftAvailable(
        error?.status === 409 || error?.details?.reason === 'car_has_active_bookings'
      )
    } finally {
      if (!deleted) setIsDeleting(false)
    }
  }

  async function handleSoftDelete() {
    if (!onSoftDelete) return

    setIsHiding(true)
    setDeleteError('')
    try {
      await onSoftDelete()
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not hide the car.')
    } finally {
      setIsHiding(false)
    }
  }

  return (
    <div
      className="dialog-overlay"
      onClick={isDeleting ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-car-title"
    >
      <div className="dialog dialog--confirm" ref={dialogRef} onClick={(event) => event.stopPropagation()}>
        <header className="dialog__header">
          <h2 id="delete-car-title" className="dialog__title">Delete car?</h2>
          <button type="button" className="dialog__close" onClick={onCancel} disabled={isBusy} aria-label="Close dialog">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p className="dialog__user-identity">{car.carModel} · {car.licensePlate}</p>
        <p className="dialog__message">
          This car will be removed from your fleet. Any related booking records are not affected.
        </p>
        {deleteError ? <p className="dialog__error" role="alert">{deleteError}</p> : null}
        {isSoftAvailable ? (
          <p className="dialog__soft-hint">
            This car is still on an active booking, so it cannot be deleted. You can hide it instead —
            bookings stay intact and the car simply stops appearing as available.
          </p>
        ) : null}
        <p className="dialog__warning">This action cannot be undone.</p>
        <div className="dialog__actions">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onCancel} disabled={isBusy}>Cancel</button>
          {isSoftAvailable ? (
            <button type="button" className="dialog__btn dialog__btn--soft" onClick={handleSoftDelete} disabled={isBusy}>
              {isHiding ? 'Hiding…' : 'Hide car instead'}
            </button>
          ) : null}
          <button type="button" className="dialog__btn dialog__btn--danger" onClick={handleConfirm} disabled={isBusy}>
            {isDeleting ? 'Deleting…' : 'Delete car'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteCarDialog
