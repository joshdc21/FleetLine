import { useEffect, useRef, useState } from 'react'
import './Dialog.css'

function DeleteCarDialog({ car, onConfirm, onCancel }) {
  const dialogRef = useRef(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    dialogRef.current?.querySelector('.dialog__btn--danger')?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isDeleting) onCancel()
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
  }, [isDeleting, onCancel])

  async function handleConfirm() {
    setIsDeleting(true)
    setDeleteError('')
    let deleted = false
    try {
      await onConfirm()
      deleted = true
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete the car.')
    } finally {
      if (!deleted) setIsDeleting(false)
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
          <button type="button" className="dialog__close" onClick={onCancel} disabled={isDeleting} aria-label="Close dialog">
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
        <p className="dialog__warning">This action cannot be undone.</p>
        <div className="dialog__actions">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onCancel} disabled={isDeleting}>Cancel</button>
          <button type="button" className="dialog__btn dialog__btn--danger" onClick={handleConfirm} disabled={isDeleting}>
            {isDeleting ? 'Deleting…' : 'Delete car'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteCarDialog
