import { useEffect, useRef, useState } from 'react'
import './Dialog.css'

function DeleteBookingDialog({ booking, onConfirm, onCancel }) {
  const dialogRef = useRef(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    dialogRef.current?.querySelector('.dialog__btn--danger')?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isDeleting) onCancel()
      if (event.key !== 'Tab') return
      const buttons = dialogRef.current?.querySelectorAll('button:not(:disabled)')
      if (!buttons?.length) return
      const first = buttons[0]
      const last = buttons[buttons.length - 1]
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

  function handleConfirm() {
    setIsDeleting(true)
    window.setTimeout(onConfirm, 300)
  }

  return (
    <div
      className="dialog-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-booking-title"
      onClick={isDeleting ? undefined : onCancel}
    >
      <div className="dialog dialog--confirm" ref={dialogRef} onClick={(event) => event.stopPropagation()}>
        <header className="dialog__header">
          <h2 id="delete-booking-title" className="dialog__title">Delete booking?</h2>
          <button type="button" className="dialog__close" onClick={onCancel} disabled={isDeleting} aria-label="Close dialog">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p className="dialog__user-identity">#{booking.id} · {booking.customer}</p>
        <p className="dialog__message">
          This booking and its rental assignment will be removed from the local booking list.
        </p>
        <p className="dialog__warning">This action cannot be undone.</p>
        <div className="dialog__actions">
          <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onCancel} disabled={isDeleting}>Cancel</button>
          <button type="button" className="dialog__btn dialog__btn--danger" onClick={handleConfirm} disabled={isDeleting}>
            {isDeleting ? 'Deleting…' : 'Delete booking'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteBookingDialog
