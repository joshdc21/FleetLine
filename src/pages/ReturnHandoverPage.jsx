import { useEffect, useMemo, useState } from 'react'
import StatusPill from '../components/StatusPill'
import CarOutline from '../components/inspections/CarOutline'
import MarkDialog from '../components/inspections/MarkDialog'
import CompleteReturnDialog from '../components/bookings/CompleteReturnDialog'
import { findBookingByCode } from '../api/bookingService'
import {
  completeReturn,
  getInspections,
  startReturnInspection,
} from '../api/inspectionService'
import { formatBookingDate, mapApiBooking } from '../utils/bookingsData'
import {
  getPhotographedZoneCount,
  getZoneComparison,
  getZoneMarks,
  INSPECTION_ZONES,
  ZONE_COUNT,
} from '../utils/inspections'
import './HandoverPage.css'

const NOTES_LIMIT = 2000
const DEPOSIT_NOTE_LIMIT = 500

function describeInactiveBooking(booking) {
  if (booking.rawStatus === 'completed') {
    return 'This booking has already been returned. The deposit decision is on the booking detail.'
  }
  if (booking.rawStatus === 'confirmed') {
    return 'The car has not been picked up yet. Complete the pickup handover before starting the return.'
  }
  if (booking.rawStatus === 'pending_payment') {
    return 'This booking is waiting for payment, so the car has not gone out yet.'
  }
  return `A return can only be started while a booking is in progress. This booking is ${booking.status.toLowerCase()}.`
}

function ReturnHandoverPage({ bookingCode, onBack, onComplete, onCompare }) {
  const [booking, setBooking] = useState(null)
  const [inspection, setInspection] = useState(null)
  const [returnMarks, setReturnMarks] = useState([])
  const [pickupMarks, setPickupMarks] = useState([])
  const [notes, setNotes] = useState('')
  const [depositDecision, setDepositDecision] = useState('refund')
  const [depositTouched, setDepositTouched] = useState(false)
  const [depositNote, setDepositNote] = useState('')
  const [depositError, setDepositError] = useState('')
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
    setReturnMarks([])
    setPickupMarks([])
    setActiveZoneId('')
    setShowConfirm(false)
    setDepositTouched(false)
    setDepositDecision('refund')
    setDepositNote('')
    setDepositError('')

    async function load() {
      const detail = await findBookingByCode(bookingCode)
      const mapped = mapApiBooking(detail)

      if (mapped.rawStatus !== 'in_progress') {
        return { booking: mapped, inspection: null, pickupMarks: [] }
      }

      let pickup = []
      try {
        const inspections = await getInspections(mapped.apiId)
        pickup = Array.isArray(inspections.pickup?.marks) ? inspections.pickup.marks : []
      } catch {
        // The pickup reference is helpful but not required to start the return.
        pickup = []
      }

      const started = await startReturnInspection(mapped.apiId)
      return { booking: mapped, inspection: started, pickupMarks: pickup }
    }

    load()
      .then((result) => {
        if (!isMounted) return
        setBooking(result.booking)
        setPickupMarks(result.pickupMarks)
        if (result.inspection) {
          setInspection(result.inspection)
          setReturnMarks(Array.isArray(result.inspection.marks) ? result.inspection.marks : [])
          setNotes(typeof result.inspection.notes === 'string' ? result.inspection.notes : '')
        }
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to open the return handover.')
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

  const comparison = useMemo(
    () => getZoneComparison(pickupMarks, returnMarks),
    [pickupMarks, returnMarks]
  )
  const photographedCount = getPhotographedZoneCount(returnMarks)
  const missingZones = INSPECTION_ZONES
    .filter((zone) => getZoneMarks(returnMarks, zone.id).length === 0)
    .map((zone) => zone.label)
  const progressPercent = Math.round((photographedCount / ZONE_COUNT) * 100)
  const isActive = booking?.rawStatus === 'in_progress' && Boolean(inspection)

  // Preselect the decision the evidence suggests, unless the operator has
  // already chosen something.
  const suggestedDecision = comparison.newDamage.length ? 'withhold' : 'refund'
  const effectiveDecision = depositTouched ? depositDecision : suggestedDecision

  const pendingExtensions = (booking?.extensions ?? []).filter(
    (extension) => String(extension.status ?? '').toLowerCase() !== 'paid'
  )

  function handleAddMark(mark) {
    setReturnMarks((current) => [...current, mark])
  }

  function handleChooseDecision(value) {
    setDepositDecision(value)
    setDepositTouched(true)
    setDepositError('')
  }

  function handleOpenConfirm() {
    if (effectiveDecision === 'withhold' && !depositNote.trim()) {
      setDepositError('Explain what was damaged so the reason is recorded on the booking.')
      return
    }
    setDepositError('')
    setShowConfirm(true)
  }

  async function handleComplete() {
    await completeReturn(booking.apiId, {
      depositDecision: effectiveDecision,
      depositNote: effectiveDecision === 'withhold' ? depositNote.trim() : undefined,
      notes: notes.trim() || undefined,
    })
    onComplete()
  }

  if (isLoading) {
    return (
      <div className="handover-page">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>
        <section className="booking-detail-card handover-state">
          <h2>Opening return handover…</h2>
          <p>Preparing the inspection and loading the pickup photos for comparison.</p>
        </section>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="handover-page">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>
        <section className="booking-detail-card handover-state">
          <h2>Return unavailable</h2>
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
          <h1>Return handover</h1>
          <p>
            #{booking.bookingCode} · {booking.customer} · {booking.car}
            {booking.licensePlate !== '—' ? ` (${booking.licensePlate})` : ''}
          </p>
        </div>
        <StatusPill status={booking.status} />
      </header>

      {!isActive ? (
        <section className="booking-detail-card handover-state">
          <h2>Return cannot be started</h2>
          <p>{describeInactiveBooking(booking)}</p>
          <button type="button" className="booking-btn booking-btn--primary" onClick={onBack}>
            Back to booking
          </button>
        </section>
      ) : (
        <>
          <section className="handover-progress" aria-label="Return progress">
            <div className="handover-progress__head">
              <div>
                <strong>{photographedCount} / {ZONE_COUNT} zones photographed</strong>
                <span>
                  {comparison.preExisting.length} pre-existing · {comparison.newDamage.length} new damage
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
              Photograph every zone so it can be compared with the pickup. Open a zone to see its pickup photo next
              to the camera.
              {booking.endDate ? ` Rental ends ${formatBookingDate(booking.endDate)}.` : ''}
            </p>
          </section>

          <div className="handover-grid">
            <section className="booking-detail-card" aria-labelledby="return-outline-title">
              <h2 id="return-outline-title">Car outline</h2>
              <p className="booking-detail-empty">
                Tap a zone seen from above to add a return photo. Green means photographed and intact, red means
                damage was recorded, grey is still untouched.
              </p>
              <CarOutline marks={returnMarks} onSelect={setActiveZoneId} />
              <div className="handover-legend" aria-hidden="true">
                <span className="handover-legend__item handover-legend__item--ok">Intact photo</span>
                <span className="handover-legend__item handover-legend__item--damage">Damage</span>
                <span className="handover-legend__item handover-legend__item--empty">Not photographed</span>
              </div>
            </section>

            <aside className="handover-side">
              <section className="booking-detail-card" aria-labelledby="return-zones-title">
                <h2 id="return-zones-title">Zones</h2>
                <ul className="handover-zone-list">
                  {INSPECTION_ZONES.map((zone) => {
                    const zoneMarks = getZoneMarks(returnMarks, zone.id)
                    const hasDamage = zoneMarks.some((mark) => mark.hasDamage)
                    const flaggedAtPickup = getZoneMarks(pickupMarks, zone.id).some((mark) => mark.hasDamage)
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
                            {flaggedAtPickup ? ' · flagged at pickup' : ''}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </section>

              <section className="booking-detail-card handover-compare-card" aria-labelledby="return-compare-title">
                <h2 id="return-compare-title">Damage comparison</h2>
                <div className="handover-compare-stats">
                  <div>
                    <strong>{comparison.preExisting.length}</strong>
                    <span>Pre-existing</span>
                  </div>
                  <div className={comparison.newDamage.length ? 'handover-compare-stats__alert' : ''}>
                    <strong>{comparison.newDamage.length}</strong>
                    <span>New damage</span>
                  </div>
                </div>
                {comparison.newDamage.length ? (
                  <p className="handover-missing">
                    New: {comparison.newDamage.map((zone) => zone.label).join(', ')}
                  </p>
                ) : (
                  <p className="handover-all-zones">No new damage compared with the pickup photos.</p>
                )}
                <button type="button" className="booking-btn booking-btn--secondary" onClick={onCompare}>
                  Compare pickup and return photos
                </button>
              </section>

              <section className="booking-detail-card" aria-labelledby="return-deposit-title">
                <h2 id="return-deposit-title">Deposit decision</h2>
                <fieldset className="handover-decision">
                  <legend className="handover-decision__legend">Choose one *</legend>
                  <label className={`handover-decision__option${effectiveDecision === 'refund' ? ' handover-decision__option--active' : ''}`}>
                    <input
                      type="radio"
                      name="deposit-decision"
                      value="refund"
                      checked={effectiveDecision === 'refund'}
                      onChange={() => handleChooseDecision('refund')}
                    />
                    <span className="handover-decision__text">
                      <strong>Refund the deposit</strong>
                      <span>No charge for damage. The money must be returned manually.</span>
                    </span>
                  </label>
                  <label className={`handover-decision__option${effectiveDecision === 'withhold' ? ' handover-decision__option--active' : ''}`}>
                    <input
                      type="radio"
                      name="deposit-decision"
                      value="withhold"
                      checked={effectiveDecision === 'withhold'}
                      onChange={() => handleChooseDecision('withhold')}
                    />
                    <span className="handover-decision__text">
                      <strong>Withhold the deposit</strong>
                      <span>New damage was found. A reason is required.</span>
                    </span>
                  </label>
                </fieldset>
                <p className="handover-decision__hint">
                  {depositTouched
                    ? 'Your choice overrides the suggestion.'
                    : comparison.newDamage.length
                      ? 'Withhold is pre-selected because new damage was recorded.'
                      : 'Refund is pre-selected because no new damage was recorded.'}
                </p>
                {effectiveDecision === 'withhold' ? (
                  <label className="handover-notes">
                    <span>Reason for withholding *</span>
                    <textarea
                      value={depositNote}
                      maxLength={DEPOSIT_NOTE_LIMIT}
                      onChange={(event) => {
                        setDepositNote(event.target.value)
                        setDepositError('')
                      }}
                      placeholder="e.g. New dent on the rear bumper (see return photo)"
                      aria-invalid={Boolean(depositError)}
                    />
                    <span className="handover-notes__counter">{depositNote.length}/{DEPOSIT_NOTE_LIMIT}</span>
                  </label>
                ) : (
                  <p className="booking-detail-empty">
                    The refund is recorded on the booking only — Midtrans does not issue it automatically.
                  </p>
                )}
                {depositError ? <p className="handover-field-error" role="alert">{depositError}</p> : null}
              </section>

              <section className="booking-detail-card handover-complete" aria-labelledby="return-complete-title">
                <h2 id="return-complete-title">Complete return</h2>
                <label className="handover-notes">
                  <span>Handover notes (optional)</span>
                  <textarea
                    value={notes}
                    maxLength={NOTES_LIMIT}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="e.g. Fuel half, odometer 42,510 km, keys returned"
                  />
                  <span className="handover-notes__counter">{notes.length}/{NOTES_LIMIT}</span>
                </label>
                <p>
                  {returnMarks.length
                    ? 'Completing records the return time and settles the deposit decision above.'
                    : 'Add at least one photo before completing the return.'}
                </p>
                {missingZones.length ? (
                  <p className="handover-missing">
                    {missingZones.length} zone{missingZones.length === 1 ? '' : 's'} still without a return photo.
                  </p>
                ) : (
                  <p className="handover-all-zones">All {ZONE_COUNT} zones have a return photo.</p>
                )}
                <button
                  type="button"
                  className="booking-btn booking-btn--primary handover-complete__button"
                  onClick={handleOpenConfirm}
                  disabled={!returnMarks.length}
                >
                  Complete return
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
          marks={getZoneMarks(returnMarks, activeZone.id)}
          pickupMarks={getZoneMarks(pickupMarks, activeZone.id)}
          onAdd={handleAddMark}
          onClose={() => setActiveZoneId('')}
        />
      ) : null}

      {showConfirm ? (
        <CompleteReturnDialog
          booking={booking}
          decision={effectiveDecision}
          depositNote={depositNote.trim()}
          photographedCount={photographedCount}
          totalZones={ZONE_COUNT}
          newDamageCount={comparison.newDamage.length}
          pendingExtensions={pendingExtensions}
          onConfirm={handleComplete}
          onCancel={() => setShowConfirm(false)}
        />
      ) : null}
    </div>
  )
}

export default ReturnHandoverPage
