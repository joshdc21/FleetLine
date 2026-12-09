import './CarDetail.css'

function formatIdr(amount) {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Number(amount))
}

function CarDetail({ car, onBack, onEdit, onDelete }) {
  const availabilityClass = car.availability.toLowerCase()

  return (
    <div className="car-detail">
      <button type="button" className="car-detail__back" onClick={onBack}>← Back to cars</button>
      <header className="car-detail__header">
        <div>
          <h1 className="car-detail__name">{car.carModel}</h1>
          <span className="car-detail__plate">{car.licensePlate}</span>
        </div>
        <div className="car-detail__actions">
          <button type="button" className="car-detail__btn car-detail__btn--delete" onClick={onDelete}>Delete car</button>
          <button type="button" className="car-detail__btn car-detail__btn--edit" onClick={onEdit}>Edit car</button>
        </div>
      </header>

      <div className="car-detail__grid">
        <section className="car-detail__info" aria-labelledby="car-info-title">
          <h2 id="car-info-title" className="car-detail__section-title">Car information</h2>
          <dl className="car-detail__fields">
            <div className="car-detail__field"><dt>Brand</dt><dd>{car.brand || '—'}</dd></div>
            <div className="car-detail__field"><dt>Model</dt><dd>{car.carModel}</dd></div>
            <div className="car-detail__field"><dt>Year</dt><dd>{car.year || '—'}</dd></div>
            <div className="car-detail__field"><dt>License plate</dt><dd>{car.licensePlate}</dd></div>
            <div className="car-detail__field"><dt>Color</dt><dd>{car.color}</dd></div>
            <div className="car-detail__field"><dt>Size</dt><dd>{car.size}</dd></div>
            <div className="car-detail__field"><dt>Seats</dt><dd>{car.seats || '—'}</dd></div>
            <div className="car-detail__field"><dt>Transmission</dt><dd>{car.transmission || '—'}</dd></div>
            <div className="car-detail__field"><dt>Fuel type</dt><dd>{car.fuelType}</dd></div>
            <div className="car-detail__field"><dt>Daily price</dt><dd>{car.dailyPrice ? `IDR ${formatIdr(car.dailyPrice)}` : '—'}</dd></div>
            <div className="car-detail__field"><dt>Deposit amount</dt><dd>{car.depositAmount ? `IDR ${formatIdr(car.depositAmount)}` : '—'}</dd></div>
            <div className="car-detail__field">
              <dt>Availability</dt>
              <dd><span className={`car-availability car-availability--${availabilityClass}`}>{car.availability}</span></dd>
            </div>
            <div className="car-detail__field"><dt>Added on</dt><dd>{car.addedOn || '—'}</dd></div>
          </dl>
        </section>

        <aside className="car-detail__sidebar">
          <section className="car-detail__vehicle">
            {car.photoDataUrl ? (
              <img
                className="car-detail__image"
                src={car.photoDataUrl}
                alt={`${car.brand} ${car.carModel}`.trim()}
              />
            ) : (
              <div className="car-detail__image-placeholder">No car image available</div>
            )}
            <h2 className="car-detail__vehicle-name">{car.carModel || 'Car model unavailable'}</h2>
            <p className="car-detail__vehicle-plate">{car.licensePlate || 'License plate unavailable'}</p>
          </section>

          <section className="car-detail__context">
            <h2 className="car-detail__section-title">Booking information</h2>
            <span className={`car-availability car-availability--${availabilityClass}`}>{car.availability}</span>
            <p className="car-detail__description">
              {car.availability === 'Booked'
                ? 'This car is assigned to an upcoming rental.'
                : 'Availability is managed locally in this admin preview.'}
            </p>
            <dl className="car-detail__booking">
              <div><dt>Upcoming booking</dt><dd>{car.upcomingBooking || 'No upcoming booking'}</dd></div>
              <div><dt>Rental dates</dt><dd>{car.rentalDates || '—'}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  )
}

export default CarDetail
