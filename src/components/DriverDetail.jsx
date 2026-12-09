function DriverDetail({
  driver,
  bookingSummary,
  bookingSummaryLoading,
  bookingSummaryError,
  onBack,
  onEdit,
  onDelete,
}) {
  const availability = bookingSummary?.availability ?? driver.availability
  const availabilityClass = availability.toLowerCase()

  return (
    <div className="driver-detail">
      <button type="button" className="driver-detail__back" onClick={onBack}>
        ← Back to drivers
      </button>

      <header className="driver-detail__header">
        <div className="driver-detail__title-block">
          <h1 className="driver-detail__name">{driver.fullName}</h1>
          <span className="driver-detail__id">{driver.id}</span>
        </div>
        <div className="driver-detail__actions">
          <button type="button" className="driver-detail__btn driver-detail__btn--delete" onClick={onDelete}>
            Delete driver
          </button>
          <button type="button" className="driver-detail__btn driver-detail__btn--edit" onClick={onEdit}>
            Edit driver
          </button>
        </div>
      </header>

      <div className="driver-detail__grid">
        <section className="driver-detail__info" aria-labelledby="driver-info-title">
          <h2 id="driver-info-title" className="driver-detail__section-title">Driver information</h2>
          <div className="driver-detail__fields">
            <div className="driver-detail__field">
              <span className="driver-detail__label">Full name</span>
              <span className="driver-detail__value">{driver.fullName}</span>
            </div>
            <div className="driver-detail__field">
              <span className="driver-detail__label">Phone number</span>
              <span className="driver-detail__value">{driver.phone}</span>
            </div>
            <div className="driver-detail__field">
              <span className="driver-detail__label">Availability</span>
              <span className="driver-detail__value">
                <span className={`driver-availability driver-availability--${availabilityClass}`}>
                  {availability}
                </span>
              </span>
            </div>
            <div className="driver-detail__field">
              <span className="driver-detail__label">Driver ID</span>
              <span className="driver-detail__value driver-detail__value--id">{driver.id}</span>
            </div>
            <div className="driver-detail__field driver-detail__field--photo">
              <span className="driver-detail__label">Driver photo</span>
              {driver.photoDataUrl ? (
                <div className="driver-detail__photo">
                  <img src={driver.photoDataUrl} alt={`${driver.fullName}`} />
                  <span>{driver.photoName || 'Driver photo'}</span>
                </div>
              ) : (
                <span className="driver-detail__photo-empty">No photo uploaded</span>
              )}
            </div>
          </div>
        </section>

        <aside className="driver-detail__context" aria-labelledby="driver-context-title">
          <div className="driver-detail__context-card">
            <h2 id="driver-context-title" className="driver-detail__section-title">
              Availability &amp; assignments
            </h2>
            <span className={`driver-availability driver-availability--${availabilityClass}`}>
              {driver.availability}
            </span>
            <p className="driver-detail__context-desc">
              Available drivers can be assigned to a booking. Existing assignments are checked for overlapping rental dates.
            </p>
            {bookingSummaryError ? (
              <p className="driver-detail__booking-error" role="alert">
                Booking details could not be loaded: {bookingSummaryError}
              </p>
            ) : null}
            <dl className="driver-detail__context-list">
              <div className="driver-detail__context-item">
                <dt className="driver-detail__label">Current availability</dt>
                <dd className="driver-detail__context-value">{availability}</dd>
              </div>
              <div className="driver-detail__context-item">
                <dt className="driver-detail__label">Next booking</dt>
                <dd className="driver-detail__context-value">
                  {bookingSummaryLoading
                    ? 'Loading bookings…'
                    : bookingSummaryError
                      ? 'Unavailable'
                      : bookingSummary?.nextBooking ?? driver.nextBooking ?? 'No upcoming booking'}
                </dd>
              </div>
              <div className="driver-detail__context-item">
                <dt className="driver-detail__label">Assigned car</dt>
                <dd className="driver-detail__context-value">
                  {bookingSummaryLoading
                    ? 'Loading bookings…'
                    : bookingSummaryError
                      ? 'Unavailable'
                      : bookingSummary?.assignedCar ?? driver.assignedCar ?? 'Not assigned'}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default DriverDetail
