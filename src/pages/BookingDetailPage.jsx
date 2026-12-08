import { useEffect, useState } from 'react'
import StatusPill from '../components/StatusPill'
import { ApiError } from '../api/API'
import { getBooking, getBookings } from '../api/bookingService'
import {
  formatBookingDate,
  formatDateTime,
  formatDateOnly,
  formatMoney,
  formatStatusLabel,
  getBookingActions,
  mapApiBooking,
} from '../utils/bookingsData'

function BookingDetailPage({ bookingCode, onBack, onAction }) {
  const [booking, setBooking] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)
    setError('')
    setBooking(null)

    async function loadBooking() {
      if (/^\d+$/.test(bookingCode)) {
        return getBooking(bookingCode)
      }

      // The URL carries the readable booking code, so resolve it to the
      // numeric id used by GET /admin/bookings/:id.
      const matches = await getBookings({ bookingCode })
      const match = matches.find(
        (item) => String(item.bookingCode ?? item.id ?? '').toLowerCase() === bookingCode.toLowerCase()
      ) ?? matches[0]

      if (!match) {
        throw new ApiError(`No booking was found with code ${bookingCode}.`, 404, 'NOT_FOUND')
      }

      return match.id != null ? getBooking(match.id) : match
    }

    loadBooking()
      .then((response) => {
        if (isMounted) setBooking(mapApiBooking(response))
      })
      .catch((loadError) => {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load this booking.')
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [bookingCode])

  if (isLoading) {
    return (
      <div className="booking-detail">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to bookings</button>
        <section className="booking-detail-card">
          <h2>Loading booking…</h2>
          <p className="booking-detail-empty">Fetching the latest details and handover history.</p>
        </section>
      </div>
    )
  }

  if (error || !booking) {
    return (
      <div className="booking-detail">
        <button type="button" className="booking-back" onClick={onBack}>‹ Back to bookings</button>
        <section className="booking-detail-card">
          <h2>Booking unavailable</h2>
          <p className="booking-detail-empty">{error || 'That booking could not be found.'}</p>
          <button type="button" className="booking-btn booking-btn--primary booking-detail-retry" onClick={onBack}>
            Back to bookings
          </button>
        </section>
      </div>
    )
  }

  const actions = getBookingActions(booking.rawStatus)

  return (
    <div className="booking-detail">
      <button type="button" className="booking-back" onClick={onBack}>‹ Back to bookings</button>

      <header className="booking-detail-heading">
        <div>
          <h1>#{booking.bookingCode}</h1>
          <p>{booking.createdOn ? `Created ${booking.createdOn}` : 'Booking details from the API'}</p>
        </div>
        {actions.length ? (
          <div className="booking-detail-actions">
            {actions.map((action) => (
              <button
                key={action.id}
                type="button"
                className={`booking-btn ${action.id === 'compare' ? 'booking-btn--secondary' : 'booking-btn--primary'}`}
                onClick={() => onAction(action.id)}
              >
                {action.label}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      <div className="booking-detail-grid">
        <div className="booking-detail-main">
          <section className="booking-detail-card" aria-labelledby="booking-rental-title">
            <h2 id="booking-rental-title">Rental information</h2>
            <dl className="booking-detail-fields">
              <div><dt>Customer</dt><dd>{booking.customer}</dd></div>
              <div><dt>Car</dt><dd>{booking.car}</dd></div>
              <div><dt>License plate</dt><dd>{booking.licensePlate}</dd></div>
              <div><dt>Driver</dt><dd>{booking.withDriver ? (booking.driver || '—') : 'Self drive'}</dd></div>
              <div>
                <dt>Booking status</dt>
                <dd><StatusPill status={booking.status} /></dd>
              </div>
              <div>
                <dt>Deposit status</dt>
                <dd>{booking.depositStatus ? <StatusPill status={booking.depositStatusLabel} /> : '—'}</dd>
              </div>
              <div><dt>Rental start</dt><dd>{formatBookingDate(booking.startDate)}</dd></div>
              <div><dt>Rental end</dt><dd>{formatBookingDate(booking.endDate)}</dd></div>
              <div>
                <dt>Rental duration</dt>
                <dd>{booking.durationDays === null ? '—' : `${booking.durationDays} ${booking.durationDays === 1 ? 'day' : 'days'}`}</dd>
              </div>
            </dl>
          </section>

          <section className="booking-detail-card" aria-labelledby="booking-payment-title">
            <h2 id="booking-payment-title">Payment</h2>
            {booking.priceLines.length ? (
              <ul className="booking-price-lines">
                {booking.priceLines.map((line) => (
                  <li key={line.key} className="booking-price-row">
                    <span>
                      {line.label}
                      {line.refundable ? <span className="booking-price-tag">Refundable</span> : null}
                    </span>
                    <span>{formatMoney(line.amount)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="booking-detail-empty">No price breakdown was returned for this booking.</p>
            )}
            {booking.priceTotal !== null ? (
              <div className="booking-price-total">
                <span>Total</span>
                <span>{formatMoney(booking.priceTotal)}</span>
              </div>
            ) : null}
            {booking.rawStatus === 'pending_payment' && booking.paymentExpiresAt ? (
              <p className="booking-payment-warning">
                Payment is due by {formatDateTime(booking.paymentExpiresAt)}. Unpaid bookings expire automatically.
              </p>
            ) : null}
          </section>

          {booking.extensions.length ? (
            <section className="booking-detail-card" aria-labelledby="booking-extensions-title">
              <h2 id="booking-extensions-title">Extensions</h2>
              <ul className="booking-extension-list">
                {booking.extensions.map((extension, index) => (
                  <li key={extension.id ?? index} className="booking-extension">
                    <div className="booking-extension__meta">
                      <span>
                        Extension {index + 1}
                        {extension.extraDays ? ` · +${extension.extraDays} ${extension.extraDays === 1 ? 'day' : 'days'}` : ''}
                      </span>
                      {extension.newEndDate ? (
                        <span>New return {formatDateOnly(extension.newEndDate)}</span>
                      ) : null}
                      {extension.extraAmount !== null && extension.extraAmount !== undefined ? (
                        <span>{formatMoney(extension.extraAmount)}</span>
                      ) : null}
                    </div>
                    <StatusPill status={formatStatusLabel(extension.status)} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="booking-detail-side">
          <section className="booking-detail-card booking-detail-aside" aria-labelledby="booking-handover-title">
            <h2 id="booking-handover-title">Handover</h2>
            <dl>
              <div>
                <dt>Picked up</dt>
                <dd>{booking.pickedUpAt ? formatDateTime(booking.pickedUpAt) : 'Not yet'}</dd>
              </div>
              <div>
                <dt>Returned</dt>
                <dd>{booking.returnedAt ? formatDateTime(booking.returnedAt) : 'Not yet'}</dd>
              </div>
              <div>
                <dt>Deposit decision</dt>
                <dd>{booking.depositStatus ? booking.depositStatusLabel : 'Not decided'}</dd>
              </div>
            </dl>
            {booking.depositNote ? (
              <p className="booking-note">{booking.depositNote}</p>
            ) : null}
          </section>

          <section className="booking-detail-card booking-detail-aside" aria-labelledby="booking-contact-title">
            <h2 id="booking-contact-title">Customer contact</h2>
            <dl>
              <div><dt>Name</dt><dd>{booking.customer}</dd></div>
              <div><dt>Email</dt><dd>{booking.customerEmail || '—'}</dd></div>
              <div><dt>Phone</dt><dd>{booking.customerPhone || '—'}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default BookingDetailPage
