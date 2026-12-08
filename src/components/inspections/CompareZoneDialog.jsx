import { useEffect, useRef } from 'react'
import { formatDateTime } from '../../utils/bookingsData'
import { formatCompareStatus, formatDamageType } from '../../utils/inspections'
import '../Dialog.css'
import './CompareZoneDialog.css'

function ComparePhotos({ photos = [], zoneLabel, emptyMessage }) {
  if (!photos.length) {
    return <p className="compare-zone-empty">{emptyMessage}</p>
  }

  return (
    <ul className="compare-photo-list">
      {photos.map((photo) => (
        <li key={photo.id} className="compare-photo">
          {photo.photoUrl ? (
            <a
              className="compare-photo__link"
              href={photo.photoUrl}
              target="_blank"
              rel="noreferrer"
              title="Open full size"
            >
              <img
                src={photo.photoUrl}
                alt={`${zoneLabel} photo recorded ${formatDateTime(photo.takenAt)}`}
                loading="lazy"
              />
            </a>
          ) : (
            <div className="compare-photo__missing">Photo unavailable</div>
          )}
          <div className="compare-photo__meta">
            <strong>{photo.hasDamage ? formatDamageType(photo.damageType) || 'Damage' : 'No damage'}</strong>
            <span className="compare-photo__date">{formatDateTime(photo.takenAt)}</span>
            {photo.note ? <p>{photo.note}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  )
}

function CompareZoneDialog({ zone, pickupCompletedAt, returnCompletedAt, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    dialogRef.current?.querySelector('.dialog__close')?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll(
        'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)'
      )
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
  }, [onClose])

  return (
    <div
      className="dialog-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-zone-title"
    >
      <div
        className="dialog compare-zone-dialog"
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dialog__header">
          <div>
            <h2 id="compare-zone-title" className="dialog__title">{zone.label}</h2>
            <p className="dialog__subtitle">
              Pickup on the left, return on the right. Tap a photo to open it full size. Dates are when the
              server recorded each photo (WIB).
            </p>
          </div>
          <button
            type="button"
            className="dialog__close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className="compare-zone-status-row">
          <span className={`compare-status compare-status--${zone.status.replace(/_/g, '-')}`}>
            {formatCompareStatus(zone.status)}
          </span>
          <span className="compare-zone-status-row__count">
            {zone.pickup.length + zone.return.length} photo
            {zone.pickup.length + zone.return.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="compare-zone-columns">
          <section className="compare-zone-column" aria-labelledby="compare-pickup-title">
            <header className="compare-zone-column__head">
              <h3 id="compare-pickup-title">Pickup</h3>
              <span>
                {pickupCompletedAt ? formatDateTime(pickupCompletedAt) : 'Pickup not completed'}
              </span>
            </header>
            <ComparePhotos
              photos={zone.pickup}
              zoneLabel={zone.label}
              emptyMessage="No photo of this zone was taken at pickup."
            />
          </section>

          <section className="compare-zone-column" aria-labelledby="compare-return-title">
            <header className="compare-zone-column__head">
              <h3 id="compare-return-title">Return</h3>
              <span>
                {returnCompletedAt ? formatDateTime(returnCompletedAt) : 'Return not completed yet'}
              </span>
            </header>
            <ComparePhotos
              photos={zone.return}
              zoneLabel={zone.label}
              emptyMessage={
                returnCompletedAt
                  ? 'No photo of this zone was taken at return.'
                  : 'The return inspection has not been completed yet.'
              }
            />
          </section>
        </div>
      </div>
    </div>
  )
}

export default CompareZoneDialog
