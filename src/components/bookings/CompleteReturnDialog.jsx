import { useEffect, useRef, useState } from 'react'
import { formatDateOnly, formatMoney } from '../../utils/bookingsData'
import '../Dialog.css'
import './CompleteReturnDialog.css'

function CompleteReturnDialog({
  booking,
  decision,
  depositNote,
  photographedCount,
  totalZones,
  newDamageCount,
  pendingExtensions = [],
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null)
  const [isConfirming, setIsConfirming] = useState(false)
  const [confirmError, setConfirmError] = useState('')
  const [extensionBlocked, setExtensionBlocked] = useState(false)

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
    setExtensionBlocked(false)
    try {
      await onConfirm()
    } catch (error) {
      setConfirmError(error instanceof Error ? error.message : 'Could not complete the return.')
      setExtensionBlocked(error?.details?.reason === 'extension_pending')
      setIsConfirming(false)
    }
  }

  return (
    <div
      className="dialog-overlay"
      onClick={isConfirming ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-return-title"
    >
      <div
        className="dialog dialog--confirm"
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dialog__header">
          <h2 id="complete-return-title" className="dialog__title">Complete the return?</h2>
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
        <dl className="return-confirm-summary">
          <div>
            <dt>Deposit</dt>
            <dd>{decision === 'withhold' ? 'Withhold' : 'Refund'}</dd>
          </div>
          {decision === 'withhold' && depositNote ? (
            <div>
              <dt>Reason</dt>
              <dd>{depositNote}</dd>
            </div>
          ) : null}
          <div>
            <dt>Photos</dt>
            <dd>{photographedCount} of {totalZones} zones</dd>
          </div>
          <div>
            <dt>New damage</dt>
            <dd>{newDamageCount === 0 ? 'None found' : `${newDamageCount} zone${newDamageCount === 1 ? '' : 's'}`}</dd>
          </div>
        </dl>
        {decision === 'refund' ? (
          <p className="dialog__message">
            The deposit status becomes <strong>refunded</strong>. The refund itself must be processed manually —
            Midtrans does not issue it automatically.
          </p>
        ) : (
          <p className="dialog__message">
            The deposit status becomes <strong>withheld</strong> and the reason is recorded on the booking.
          </p>
        )}
        {confirmError ? <p className="dialog__error" role="alert">{confirmError}</p> : null}
        {extensionBlocked ? (
          <div className="return-extension-block">
            <p className="dialog__message">
              The customer has an unpaid extension. They must pay it, or wait until it expires, before the return
              can be completed.
            </p>
            {pendingExtensions.length ? (
              <ul className="return-extension-block__list">
                {pendingExtensions.map((extension, index) => (
                  <li key={extension.id ?? index}>
                    <span>
                      Extension {index + 1}
                      {extension.newEndDate ? ` · new return ${formatDateOnly(extension.newEndDate)}` : ''}
                    </span>
                    {extension.extraAmount !== null && extension.extraAmount !== undefined ? (
                      <span>{formatMoney(extension.extraAmount)}</span>
                    ) : null}
                    <span className="return-extension-block__status">
                      {String(extension.status ?? 'pending').replace(/[_-]+/g, ' ')}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <p className="dialog__warning">This cannot be undone.</p>
        <div className="dialog__actions">
          <button
            type="button"
            className="dialog__btn dialog__btn--cancel"
            onClick={onCancel}
            disabled={isConfirming}
          >
            Keep editing
          </button>
          <button
            type="button"
            className="dialog__btn dialog__btn--primary"
            onClick={handleConfirm}
            disabled={isConfirming || extensionBlocked}
          >
            {isConfirming ? 'Completing…' : 'Complete return'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CompleteReturnDialog
