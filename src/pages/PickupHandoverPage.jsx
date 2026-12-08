import { useEffect, useMemo, useState } from 'react'
import StatusPill from '../components/StatusPill'
import CarOutline from '../components/inspections/CarOutline'
import MarkDialog from '../components/inspections/MarkDialog'
import CompletePickupDialog from '../components/bookings/CompletePickupDialog'
import { findBookingByCode } from '../api/bookingService'
import {
  completePickup,
  startPickupInspection,
} from '../api/inspectionService'
import {
  formatBookingDate,
  mapApiBooking,
} from '../utils/bookingsData'
import {
  getDamagedZoneCount,
  getPhotographedZoneCount,
  getZoneMarks,
  INSPECTION_ZONES,
  ZONE_COUNT,
} from '../utils/inspections'
import './HandoverPage.css'

const NOTES_LIMIT = 2000

function describeInactiveBooking(booking) {
  if (booking.rawStatus === 'in_progress') {
    return 'The pickup for this booking has already been completed. Use Start return from the booking detail when the car comes back.'
  }
  if (booking.rawStatus === 'pending_payment') {
    return 'This booking is waiting for payment. Pickup is only available once the booking is confirmed.'
  }
  return `A pickup can only be started for a confirmed booking. This booking is ${booking.status.toLowerCase()}.`
}

function PickupHandoverPage({ bookingCode, onBack, onComplete }) {
  const [booking, setBooking] = useState(null)
  const [inspection, setInspection] = useState(null)
  const [marks, setMarks] = useState([])
  const [notes, setNotes] = useState('')
  const [activeZoneId, setActiveZoneId] = useState('')
  const [showConfirm, setShowConfirm] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setError('')
    setInspection(null)
    setMarks([])
    setActiveZoneId('')
    setShowConfirm(false)

    async function load() {
      const detail = await findBookingByCode(bookingCode)
      const mapped = mapApiBooking(detail)

      if (mapped.rawStatus !== 'confirmed') {
        return { booking: mapped, inspection: null }
      }

      const started = await startPickupInspection(mapped.apiId)
      return { booking: mapped, inspection: started }
    }

    load()
      .then((result) => {
        if (!isMounted) return
        setBooking(result.booking)
        if (result.inspection) {
          setInspection(result.inspection)
          setMarks(Array.isArray(result.inspection.marks) ? result.inspection.marks : [])
          setNotes(typeof result.inspection.notes === 'string' ? result.inspection.notes : '')
        }
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to open the pickup handover.')
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [bookingCode, reloadKey])

  const activeZone = useMemo(
    () => INSPECTION_ZONES.find((zone) => zone.id === activeZoneId) ?? null,
    [activeZoneId]
  )

  const photographedCount = getPhotographedZoneCount(marks)
  const damagedCount = getDamagedZoneCount(marks)
  const missingZones = INSPECTION_ZONES
    .filter((zone) => getZoneMarks(marks, zone.id).length === 0)
    .map((zone) => zone.label)
  const progressPercent = Math.round((photographedCount / ZONE_COUNT) * 100)
  const isActive = booking?.rawStatus === 'confirmed' && Boolean(inspection)

  function handleAddMark(mark) {
    setMarks((current) => [...current, mark])
  }

  async function handleComplete() {
    await completePickup(booking.apiId, { notes: notes.trim() || undefined })
    onComplete()
  }

  if (isLoading) {
    return (
      <div className="handover-page">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>
        <section className="booking-detail-card handover-state">
          <h2>Opening pickup handover…</h2>
          <p>Preparing the inspection and loading any photos that were already taken.</p>
        </section>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="handover-page">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>
        <section className="booking-detail-card handover-state">
          <h2>Pickup unavailable</h2>
          <p>{error || 'That booking could not be found.'}</p>
          <div className="handover-state__actions">
            <button
              type="button"
              className="booking-btn booking-btn--primary"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Try again
            </button>
            <button type="button" className="booking-btn booking-btn--secondary" onClick={onBack}>
              Back to booking
            </button>
          </div>
        </section>
      </div>
    )
  }

  return (
    <div className="handover-page">
      <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>

      <header className="booking-detail-heading">
        <div>
          <h1>Pickup handover</h1>
          <p>
            #{booking.bookingCode} · {booking.customer} · {booking.car}
            {booking.licensePlate !== '—' ? ` (${booking.licensePlate})` : ''}
          </p>
        </div>
        <StatusPill status={booking.status} />
      </header>

      {!isActive ? (
        <section className="booking-detail-card handover-state">
          <h2>Pickup cannot be started</h2>
          <p>{describeInactiveBooking(booking)}</p>
          <button type="button" className="booking-btn booking-btn--primary" onClick={onBack}>
            Back to booking
          </button>
        </section>
      ) : (
        <>
          <section className="handover-progress" aria-label="Pickup progress">
            <div className="handover-progress__head">
              <div>
                <strong>{photographedCount} / {ZONE_COUNT} zones photographed</strong>
                <span>
                  {damagedCount === 0
                    ? 'No damage recorded so far'
                    : `${damagedCount} ${damagedCount === 1 ? 'zone' : 'zones'} with damage`}
                </span>
              </div>
              <span className="handover-progress__percent">{progressPercent}%</span>
            </div>
            <div
              className="handover-progress__bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={ZONE_COUNT}
              aria-valuenow={photographedCount}
              aria-valuetext={`${photographedCount} of ${ZONE_COUNT} zones photographed`}
            >
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <p>
              Photograph every zone, including the intact ones — a dated photo is what proves new damage later.
              {booking.startDate ? ` Rental starts ${formatBookingDate(booking.startDate)}.` : ''}
            </p>
          </section>

          <div className="handover-grid">
            <section className="booking-detail-card" aria-labelledby="handover-outline-title">
              <h2 id="handover-outline-title">Car outline</h2>
              <p className="booking-detail-empty">
                Tap a zone seen from above to add a photo. Green means photographed and intact, red means damage
                was recorded, grey is still untouched.
              </p>
              <CarOutline marks={marks} onSelect={setActiveZoneId} />
              <div className="handover-legend" aria-hidden="true">
                <span className="handover-legend__item handover-legend__item--ok">Intact photo</span>
                <span className="handover-legend__item handover-legend__item--damage">Damage</span>
                <span className="handover-legend__item handover-legend__item--empty">Not photographed</span>
              </div>
            </section>

            <aside className="handover-side">
              <section className="booking-detail-card" aria-labelledby="handover-zones-title">
                <h2 id="handover-zones-title">Zones</h2>
                <ul className="handover-zone-list">
                  {INSPECTION_ZONES.map((zone) => {
                    const zoneMarks = getZoneMarks(marks, zone.id)
                    const hasDamage = zoneMarks.some((mark) => mark.hasDamage)
                    const tone = !zoneMarks.length ? 'empty' : hasDamage ? 'damage' : 'ok'
                    return (
                      <li key={zone.id}>
                        <button
                          type="button"
                          className={`handover-zone handover-zone--${tone}`}
                          onClick={() => setActiveZoneId(zone.id)}
                        >
                          <span className="handover-zone__label">{zone.label}</span>
                          <span className="handover-zone__state">
                            {!zoneMarks.length
                              ? 'Not photographed'
                              : `${zoneMarks.length} photo${zoneMarks.length === 1 ? '' : 's'}${hasDamage ? ' · damage' : ''}`}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>

              <section className="booking-detail-card" aria-labelledby="handover-notes-title">
                <h2 id="handover-notes-title">Handover notes</h2>
                <label className="handover-notes">
                  <span>Fuel level, odometer, keys handed over… (optional)</span>
                  <textarea
                    value={notes}
                    maxLength={NOTES_LIMIT}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="e.g. Fuel full, odometer 42,180 km"
                  />
                  <span className="handover-notes__counter">{notes.length}/{NOTES_LIMIT}</span>
                </label>
                <p className="booking-detail-empty">Notes are saved when the pickup is completed.</p>
              </section>

              <section className="booking-detail-card handover-complete" aria-labelledby="handover-complete-title">
                <h2 id="handover-complete-title">Complete pickup</h2>
                <p>
                  {marks.length
                    ? 'Hand the keys over when the customer is ready. Photos can no longer be added after this.'
                    : 'Add at least one photo before completing the pickup.'}
                </p>
                {missingZones.length ? (
                  <p className="handover-missing">
                    {missingZones.length} zone{missingZones.length === 1 ? '' : 's'} still without a photo.
                  </p>
                ) : (
                  <p className="handover-all-zones">All {ZONE_COUNT} zones have a photo.</p>
                )}
                <button
                  type="button"
                  className="booking-btn booking-btn--primary handover-complete__button"
                  onClick={() => setShowConfirm(true)}
                  disabled={!marks.length}
                >
                  Complete pickup
                </button>
              </section>
            </aside>
          </div>
        </>
      )}

      {activeZone && inspection ? (
        <MarkDialog
          zone={activeZone}
          inspectionId={inspection.id}
          marks={getZoneMarks(marks, activeZone.id)}
          onAdd={handleAddMark}
          onClose={() => setActiveZoneId('')}
        />
      ) : null}

      {showConfirm ? (
        <CompletePickupDialog
          booking={booking}
          photographedCount={photographedCount}
          totalZones={ZONE_COUNT}
          missingZones={missingZones}
          onConfirm={handleComplete}
          onCancel={() => setShowConfirm(false)}
        />
      ) : null}
    </div>
  )
}

export default PickupHandoverPage
