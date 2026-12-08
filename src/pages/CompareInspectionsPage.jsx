import { useEffect, useMemo, useState } from 'react'
import StatusPill from '../components/StatusPill'
import CarOutline from '../components/inspections/CarOutline'
import CompareZoneDialog from '../components/inspections/CompareZoneDialog'
import { findBookingByCode } from '../api/bookingService'
import { getComparison } from '../api/inspectionService'
import { formatDateTime, mapApiBooking } from '../utils/bookingsData'
import {
  formatCompareStatus,
  getCompareTone,
  getCompareZoneRows,
  ZONE_COUNT,
} from '../utils/inspections'
import './CompareInspectionsPage.css'

function readSummaryCount(summary, key, fallback) {
  const value = summary?.[key]
  return Number.isFinite(Number(value)) ? Number(value) : fallback
}

function CompareInspectionsPage({ bookingCode, onBack }) {
  const [booking, setBooking] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [activeZoneId, setActiveZoneId] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setError('')
    setComparison(null)
    setActiveZoneId('')

    async function load() {
      const detail = await findBookingByCode(bookingCode)
      const mapped = mapApiBooking(detail)
      const data = await getComparison(mapped.apiId)
      return { booking: mapped, comparison: data }
    }

    load()
      .then((result) => {
        if (!isMounted) return
        setBooking(result.booking)
        setComparison(result.comparison)
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load the comparison.')
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [bookingCode, reloadKey])

  const rows = useMemo(() => getCompareZoneRows(comparison?.zones), [comparison])

  const zoneTones = useMemo(
    () => Object.fromEntries(
      rows.map((row) => [row.id, getCompareTone(row.status, row.pickup.length + row.return.length)])
    ),
    [rows]
  )

  const zoneCounts = useMemo(
    () => Object.fromEntries(rows.map((row) => [row.id, row.pickup.length + row.return.length])),
    [rows]
  )

  const fallbackCounts = useMemo(() => ({
    preExisting: rows.filter((row) => String(row.status).toLowerCase() === 'pre_existing').length,
    newDamage: rows.filter((row) => String(row.status).toLowerCase() === 'new_damage').length,
    clear: rows.filter((row) => String(row.status).toLowerCase() === 'clear').length,
  }), [rows])

  const counts = {
    preExisting: readSummaryCount(comparison?.summary, 'pre_existing', fallbackCounts.preExisting),
    newDamage: readSummaryCount(comparison?.summary, 'new_damage', fallbackCounts.newDamage),
    clear: readSummaryCount(comparison?.summary, 'clear', fallbackCounts.clear),
  }

  const activeZone = rows.find((row) => row.id === activeZoneId) ?? null
  const returnPending = !comparison?.returnCompletedAt

  if (isLoading) {
    return (
      <div className="compare-page">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>
        <section className="booking-detail-card compare-state">
          <h2>Loading comparison…</h2>
          <p>Collecting the pickup and return photos for all {ZONE_COUNT} zones.</p>
        </section>
      </div>
    )
  }

  if (error || !booking || !comparison) {
    return (
      <div className="compare-page">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>
        <section className="booking-detail-card compare-state">
          <h2>Comparison unavailable</h2>
          <p>{error || 'That booking could not be found.'}</p>
          <div className="compare-state__actions">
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
    <div className="compare-page">
      <button type="button" className="booking-back" onClick={onBack}>‹ Back to booking</button>

      <header className="booking-detail-heading">
        <div>
          <h1>Compare inspections</h1>
          <p>
            #{booking.bookingCode} · {booking.customer} · {booking.car}
            {booking.licensePlate !== '—' ? ` (${booking.licensePlate})` : ''}
          </p>
        </div>
        <StatusPill status={booking.status} />
      </header>

      <section className="compare-summary" aria-label="Comparison summary">
        <div className="compare-summary__stats">
          <div className="compare-summary__stat compare-summary__stat--pre-existing">
            <strong>{counts.preExisting}</strong>
            <span>Pre-existing damage</span>
          </div>
          <div className="compare-summary__stat compare-summary__stat--new-damage">
            <strong>{counts.newDamage}</strong>
            <span>New damage</span>
          </div>
          <div className="compare-summary__stat compare-summary__stat--clear">
            <strong>{counts.clear}</strong>
            <span>Clear</span>
          </div>
        </div>
        <dl className="compare-summary__dates">
          <div>
            <dt>Pickup completed</dt>
            <dd>{comparison.pickupCompletedAt ? formatDateTime(comparison.pickupCompletedAt) : 'Not completed yet'}</dd>
          </div>
          <div>
            <dt>Return completed</dt>
            <dd>{comparison.returnCompletedAt ? formatDateTime(comparison.returnCompletedAt) : 'Not completed yet'}</dd>
          </div>
        </dl>
      </section>

      {returnPending ? (
        <p className="compare-banner" role="status">
          The return handover has not been completed yet, so the return photos may still be missing. This screen is
          already useful for checking what was recorded at pickup.
        </p>
      ) : null}

      <div className="compare-grid">
        <section className="booking-detail-card compare-outline-card" aria-labelledby="compare-outline-title">
          <h2 id="compare-outline-title">Car outline</h2>
          <p className="booking-detail-empty">
            Tap a zone to see the pickup photo beside the return photo, with the time each one was recorded.
          </p>
          <CarOutline
            marks={[]}
            zoneTones={zoneTones}
            zoneCounts={zoneCounts}
            onSelect={setActiveZoneId}
          />
          <div className="handover-legend" aria-hidden="true">
            <span className="handover-legend__item handover-legend__item--pre-existing">Pre-existing</span>
            <span className="handover-legend__item handover-legend__item--new-damage">New damage</span>
            <span className="handover-legend__item handover-legend__item--ok">Clear</span>
            <span className="handover-legend__item handover-legend__item--empty">No photos</span>
          </div>
        </section>

        <aside className="compare-side">
          <section className="booking-detail-card" aria-labelledby="compare-zones-title">
            <h2 id="compare-zones-title">Zones</h2>
            <ul className="compare-zone-list">
              {rows.map((row) => {
                const photoCount = row.pickup.length + row.return.length
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      className={`compare-zone-row compare-zone-row--${String(row.status).replace(/_/g, '-')}`}
                      onClick={() => setActiveZoneId(row.id)}
                    >
                      <span className="compare-zone-row__label">
                        {row.label}
                        {photoCount ? (
                          <span className="compare-zone-row__count">{photoCount}</span>
                        ) : null}
                      </span>
                      <span className="compare-zone-row__status">{formatCompareStatus(row.status)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="booking-detail-card compare-guide" aria-labelledby="compare-guide-title">
            <h2 id="compare-guide-title">How to read this</h2>
            <ul>
              <li>
                <span className="compare-guide__dot compare-guide__dot--pre-existing" />
                <span><strong>Pre-existing</strong> damage was already flagged at pickup — the renter is not responsible.</span>
              </li>
              <li>
                <span className="compare-guide__dot compare-guide__dot--new-damage" />
                <span><strong>New damage</strong> was flagged only at return — use it for the deposit decision.</span>
              </li>
              <li>
                <span className="compare-guide__dot compare-guide__dot--clear" />
                <span><strong>Clear</strong> means no damage was flagged on either side.</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>

      {activeZone ? (
        <CompareZoneDialog
          zone={activeZone}
          pickupCompletedAt={comparison.pickupCompletedAt}
          returnCompletedAt={comparison.returnCompletedAt}
          onClose={() => setActiveZoneId('')}
        />
      ) : null}
    </div>
  )
}

export default CompareInspectionsPage
