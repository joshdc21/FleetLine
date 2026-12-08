import StatusPill from './StatusPill'
import './UpcomingBookingCard.css'

function UpcomingBookingCard({ booking }) {
  return (
    <article className="upcoming-card">
      <div className="upcoming-card__top">
        <p className="upcoming-card__id">#{booking.id}</p>
        <StatusPill status={booking.status} />
      </div>
      <p className="upcoming-card__customer">{booking.customer}</p>
      <p className="upcoming-card__car">{booking.car}</p>
      <p className="upcoming-card__pickup">
        {booking.pickup}
        <span className="upcoming-card__arrow" aria-hidden="true">
          →
        </span>
      </p>
    </article>
  )
}

export default UpcomingBookingCard
