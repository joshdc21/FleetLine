import StatusPill from './StatusPill'
import './RecentBookingsTable.css'

function RecentBookingsTable({ bookings, onNavigate, emptyMessage = 'No bookings found.' }) {
  return (
    <section className="dashboard-section" aria-labelledby="recent-bookings-title">
      <div className="dashboard-section__header">
        <h2 className="dashboard-section__title" id="recent-bookings-title">
          Recent bookings
        </h2>
        <button 
        type="button" 
        className="dashboard-section__link"
        onClick={() => onNavigate?.('bookings')}>
          View all bookings <span aria-hidden="true">→</span>
        </button>
      </div>

      <div className="bookings-card">
        <div
          className="bookings-card__scroll"
          role="region"
          aria-label="Recent bookings"
          tabIndex={0}
        >
          <table className="bookings-table">
            <colgroup>
              <col className="bookings-table__col--id" />
              <col className="bookings-table__col--customer" />
              <col className="bookings-table__col--car" />
              <col className="bookings-table__col--driver" />
              <col className="bookings-table__col--dates" />
              <col className="bookings-table__col--status" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Booking ID</th>
                <th scope="col">Customer</th>
                <th scope="col">Car</th>
                <th scope="col">Driver</th>
                <th scope="col">Rental dates</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length ? bookings.map((booking, index) => (
                  <tr
                    key={booking.id}
                    className={
                      index % 2 === 1 ? 'bookings-table__row--alt' : undefined
                    }
                  >
                    <td className="bookings-table__id">#{booking.id}</td>
                    <td>{booking.customer}</td>
                    <td>{booking.car}</td>
                    <td>{booking.driver}</td>
                    <td>{booking.dates}</td>
                    <td>
                      <StatusPill status={booking.status} />
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="6">{emptyMessage}</td></tr>
                )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

export default RecentBookingsTable
