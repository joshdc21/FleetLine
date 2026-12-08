import { useState } from 'react'
import { useMatch, useNavigate } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import DeleteBookingDialog from '../components/DeleteBookingDialog'
import MetricCard from '../components/MetricCard'
import { BOOKING_FILTER_OPTIONS, BOOKING_HEADING, BOOKING_STATUS, formatBookingDate, formatBookingDates, getBookingMetrics, getPaginatedBookings } from '../utils/bookingsData'
import './BookingsPage.css'

const PAGE_SIZE = 7
const TIME_OPTIONS = ['09:00', '10:00', '12:00', '14:00', '16:00']

function getDuration(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${endDate}T00:00:00`)
  return Math.max(0, Math.round((end - start) / 86400000))
}

function getStatusClass(status) {
  return status.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function BookingForm({ booking, users, cars, drivers, onSave, onCancel }) {
  const [values, setValues] = useState(() => ({
    customer: booking?.customer ?? '',
    car: booking?.car ?? '',
    driver: booking?.driver ?? '',
    status: booking?.status ?? BOOKING_STATUS.UPCOMING,
    startDate: booking?.startDate ?? '',
    endDate: booking?.endDate ?? '',
    startTime: booking?.startTime ?? '10:00',
    endTime: booking?.endTime ?? '10:00',
  }))
  const [errors, setErrors] = useState({})

  function update(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    for (const field of ['customer', 'car', 'driver', 'status', 'startDate', 'endDate', 'startTime', 'endTime']) {
      if (!values[field]) nextErrors[field] = 'This field is required.'
    }
    if (values.startDate && values.endDate && values.endDate <= values.startDate) {
      nextErrors.endDate = 'Rental end must be after the start date.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    onSave(values)
  }

  const fields = [
    { name: 'customer', label: 'Customer', options: users.map((user) => user.fullName) },
    { name: 'car', label: 'Car', options: cars.map((carItem) => carItem.carModel) },
    { name: 'driver', label: 'Driver', options: drivers.map((driver) => driver.fullName) },
    { name: 'status', label: 'Booking status', options: Object.values(BOOKING_STATUS) },
  ]

  return (
    <div className="booking-form-page">
      <header className="booking-form-heading">
        <div>
          <button type="button" className="booking-back" onClick={onCancel}>‹ Back to bookings</button>
          <h1 className="booking-form-title">{booking ? 'Edit booking' : 'Create booking'}</h1>
          <p className="booking-form-subtitle">
            {booking ? `Update the details for #${booking.id}.` : 'Enter the rental details. Fields marked * are required.'}
          </p>
        </div>
        <div className="booking-form-actions">
          <button type="button" className="booking-btn booking-btn--secondary" onClick={onCancel}>Cancel</button>
          <button type="submit" form="booking-form" className="booking-btn booking-btn--primary">
            {booking ? 'Save changes' : 'Create booking'}
          </button>
        </div>
      </header>
      <form id="booking-form" onSubmit={handleSubmit} noValidate className="booking-form-layout">
        <section className="booking-form-card" aria-label="Rental information">
          <h2>Rental information</h2>
          <div className="booking-fields">
            {fields.map((field) => (
              <div className="booking-field" key={field.name}>
                <label htmlFor={`booking-${field.name}`}>{field.label} *</label>
                <select
                  id={`booking-${field.name}`}
                  value={values[field.name]}
                  onChange={(event) => update(field.name, event.target.value)}
                  aria-invalid={Boolean(errors[field.name])}
                  className={errors[field.name] ? 'booking-control booking-control--error' : 'booking-control'}
                >
                  <option value="">Select {field.label.toLowerCase()}</option>
                  {field.options.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
                {errors[field.name] ? <p className="booking-error" role="alert">{errors[field.name]}</p> : null}
              </div>
            ))}
            {[
              { name: 'startDate', label: 'Rental start', type: 'date' },
              { name: 'endDate', label: 'Rental end', type: 'date' },
              { name: 'startTime', label: 'Start time', type: 'time' },
              { name: 'endTime', label: 'End time', type: 'time' },
            ].map((field) => (
              <div className="booking-field" key={field.name}>
                <label htmlFor={`booking-${field.name}`}>{field.label} *</label>
                {field.type === 'time' ? (
                  <select
                    id={`booking-${field.name}`}
                    value={values[field.name]}
                    onChange={(event) => update(field.name, event.target.value)}
                    className={errors[field.name] ? 'booking-control booking-control--error' : 'booking-control'}
                  >
                    {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
                  </select>
                ) : (
                  <input
                    id={`booking-${field.name}`}
                    type="date"
                    value={values[field.name]}
                    onChange={(event) => update(field.name, event.target.value)}
                    aria-invalid={Boolean(errors[field.name])}
                    className={errors[field.name] ? 'booking-control booking-control--error' : 'booking-control'}
                  />
                )}
                {errors[field.name] ? <p className="booking-error" role="alert">{errors[field.name]}</p> : null}
              </div>
            ))}
          </div>
          <div className="booking-form-note"><span>* Required fields</span><span>Changes apply after saving.</span></div>
        </section>
        <aside className="booking-form-aside">
          <h2>Assignment summary</h2>
          <p>Select rental dates and assignments. The rental end must be after the start.</p>
          <dl>
            <div><dt>Customer</dt><dd>{values.customer || 'Select a customer'}</dd></div>
            <div><dt>Car</dt><dd>{values.car || 'Select a car'}</dd></div>
            <div><dt>Driver</dt><dd>{values.driver || 'Select a driver'}</dd></div>
            <div><dt>Rental duration</dt><dd>{values.startDate && values.endDate && values.endDate > values.startDate ? `${getDuration(values.startDate, values.endDate)} days` : '—'}</dd></div>
          </dl>
        </aside>
      </form>
    </div>
  )
}

function BookingDetail({ booking, onBack, onEdit, onDelete }) {
  const duration = getDuration(booking.startDate, booking.endDate)
  const statusClass = getStatusClass(booking.status)

  return (
    <div className="booking-detail">
      <button type="button" className="booking-back" onClick={onBack}>‹ Back to bookings</button>
      <header className="booking-detail-heading">
        <div><h1>#{booking.id}</h1><p>Created {booking.createdOn || 'in this session'}</p></div>
        <div className="booking-form-actions">
          <button type="button" className="booking-btn booking-btn--danger-outline" onClick={onDelete}>Delete booking</button>
          <button type="button" className="booking-btn booking-btn--primary" onClick={onEdit}>Edit booking</button>
        </div>
      </header>
      <div className="booking-detail-grid">
        <section className="booking-detail-card">
          <h2>Rental information</h2>
          <dl className="booking-detail-fields">
            <div><dt>Customer</dt><dd>{booking.customer}</dd></div>
            <div><dt>Car</dt><dd>{booking.car}</dd></div>
            <div><dt>Driver</dt><dd>{booking.driver}</dd></div>
            <div><dt>Booking status</dt><dd><span className={`booking-status booking-status--${statusClass}`}>{booking.status}</span></dd></div>
            <div><dt>Rental start</dt><dd>{formatBookingDate(booking.startDate)}</dd></div>
            <div><dt>Rental end</dt><dd>{formatBookingDate(booking.endDate)}</dd></div>
            <div><dt>Start time</dt><dd>{booking.startTime}</dd></div>
            <div><dt>End time</dt><dd>{booking.endTime}</dd></div>
          </dl>
        </section>
        <aside className="booking-detail-card booking-detail-aside">
          <h2>Assignment summary</h2>
          <span className={`booking-status booking-status--${statusClass}`}>{booking.status}</span>
          <p>Rental assignment and dates returned by the bookings API.</p>
          <dl>
            <div><dt>Customer</dt><dd>{booking.customer}</dd></div>
            <div><dt>Car</dt><dd>{booking.car}</dd></div>
            <div><dt>Driver</dt><dd>{booking.driver}</dd></div>
            <div><dt>Rental duration</dt><dd>{duration} {duration === 1 ? 'day' : 'days'}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  )
}

function BookingsPage({
  session,
  onNavigate,
  onLogout,
  bookings,
  setBookings,
  bookingsLoading,
  bookingsError,
  users,
  drivers,
  cars,
}) {
  const navigate = useNavigate()
  const createMatch = useMatch('/bookings/new')
  const editMatch = useMatch('/bookings/:bookingId/edit')
  const detailMatch = useMatch('/bookings/:bookingId')
  const routeMode = createMatch ? 'create' : editMatch ? 'edit' : detailMatch ? 'detail' : 'list'
  const routeBookingId = editMatch?.params.bookingId ?? detailMatch?.params.bookingId
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateRange, setDateRange] = useState('all')
  const [page, setPage] = useState(1)
  const [deletingBooking, setDeletingBooking] = useState(null)
  const { items, total, totalPages, showingStart, showingEnd } = getPaginatedBookings({
    bookings, page, pageSize: PAGE_SIZE, search, status: statusFilter, dateRange,
  })
  const metrics = getBookingMetrics(bookings)
  const statusOptions = [
    ...BOOKING_FILTER_OPTIONS,
    ...Array.from(new Set(bookings.map((booking) => booking.status)))
      .filter((status) => !BOOKING_FILTER_OPTIONS.some((option) => option.value === status))
      .map((status) => ({ value: status, label: status })),
  ]
  const routeBooking = bookings.find((booking) => booking.id === routeBookingId)
  const selectedBooking = routeMode === 'detail' ? routeBooking : null
  const editingBooking = routeMode === 'edit' ? routeBooking : null
  const isMissingRouteBooking = ['detail', 'edit'].includes(routeMode) && !routeBooking

  function closeForm() {
    navigate('/bookings')
  }

  function handleAdd(values) {
    const nextId = bookings.reduce((max, booking) => Math.max(max, Number(booking.id.replace(/\D/g, '')) || 0), 0) + 1
    const createdOn = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date())
    setBookings((current) => [{ ...values, id: `BK-${nextId}`, createdOn }, ...current])
    navigate('/bookings')
    setPage(1)
  }

  function handleEdit(values) {
    setBookings((current) => current.map((booking) =>
      booking.id === editingBooking.id ? { ...booking, ...values } : booking
    ))
    navigate(`/bookings/${encodeURIComponent(editingBooking.id)}`)
  }

  function handleDelete() {
    const id = deletingBooking.id
    setBookings((current) => current.filter((booking) => booking.id !== id))
    if (routeBookingId === id) navigate('/bookings')
    setPage((current) => Math.min(current, Math.max(1, Math.ceil((bookings.length - 1) / PAGE_SIZE))))
    setDeletingBooking(null)
  }

  const isFormOpen = routeMode === 'create' || Boolean(editingBooking)

  return (
    <AdminLayout session={session} activeItem="bookings" currentPage="Bookings" onNavigate={onNavigate} onLogout={onLogout}>
      {isFormOpen ? (
        <BookingForm
          booking={editingBooking}
          users={users}
          cars={cars}
          drivers={drivers}
          onSave={editingBooking ? handleEdit : handleAdd}
          onCancel={closeForm}
        />
      ) : isMissingRouteBooking ? (
        <section className="booking-not-found" aria-labelledby="booking-not-found-title">
          <h1 id="booking-not-found-title">Booking not found</h1>
          <p>That booking may have been deleted or the URL may be incorrect.</p>
          <button type="button" className="booking-btn booking-btn--primary" onClick={() => navigate('/bookings')}>
            Back to bookings
          </button>
        </section>
      ) : selectedBooking ? (
        <BookingDetail
          booking={selectedBooking}
          onBack={() => navigate('/bookings')}
          onEdit={() => navigate(`/bookings/${encodeURIComponent(selectedBooking.id)}/edit`)}
          onDelete={() => setDeletingBooking(selectedBooking)}
        />
      ) : (
        <>
          <header className="bookings-heading">
            <div><h1>{BOOKING_HEADING.title}</h1><p>{BOOKING_HEADING.subtitle}</p></div>
            <button type="button" className="booking-btn booking-btn--primary" onClick={() => navigate('/bookings/new')}>+ Create booking</button>
          </header>
          <section className="bookings-metrics" aria-label="Booking metrics">
            {metrics.map((metric) => <MetricCard key={metric.id} label={metric.label} value={metric.value} caption={metric.caption} />)}
          </section>
          <section className="bookings-toolbar" aria-label="Search and filters">
            <div className="bookings-search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input type="search" placeholder="Search bookings…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} aria-label="Search bookings" />
            </div>
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} aria-label="Filter by booking status">
              {statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select value={dateRange} onChange={(event) => { setDateRange(event.target.value); setPage(1) }} aria-label="Filter by rental dates">
              <option value="all">All rental dates</option>
              <option value="upcoming">Upcoming dates</option>
              <option value="past">Past dates</option>
            </select>
            <span className="bookings-updated">
              {bookingsLoading ? 'Loading bookings…' : bookingsError ? 'Refresh failed' : 'Live data'}
            </span>
          </section>
          {bookingsError ? <p className="booking-error" role="alert">{bookingsError}</p> : null}
          <div className="bookings-table-wrap">
            <table className="bookings-table">
              <thead><tr><th>Booking ID</th><th>Customer</th><th>Car</th><th>Driver</th><th>Rental dates</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {items.map((booking) => (
                  <tr key={booking.id}>
                    <td className="booking-id">#{booking.id}</td>
                    <td>{booking.customer}</td><td>{booking.car}</td><td>{booking.driver}</td>
                    <td>{formatBookingDates(booking.startDate, booking.endDate)}</td>
                    <td><span className={`booking-status booking-status--${getStatusClass(booking.status)}`}>{booking.status}</span></td>
                    <td><div className="booking-row-actions">
                      <button type="button" onClick={() => navigate(`/bookings/${encodeURIComponent(booking.id)}`)}>View</button>
                      <button type="button" onClick={() => navigate(`/bookings/${encodeURIComponent(booking.id)}/edit`)}>Edit</button>
                      <button type="button" className="booking-row-delete" onClick={() => setDeletingBooking(booking)}>Delete</button>
                    </div></td>
                  </tr>
                ))}
                {!items.length ? (
                  <tr>
                    <td className="bookings-empty" colSpan="7">
                      {bookingsLoading ? 'Loading bookings…' : 'No bookings match your search or filters.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
            <footer className="bookings-pagination">
              <p>Showing {showingStart}–{showingEnd} of {total} records</p>
              <div>
                <button type="button" onClick={() => setPage((current) => current - 1)} disabled={page === 1}>‹ Previous</button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                  <button type="button" key={pageNumber} className={pageNumber === page ? 'booking-page-active' : ''} onClick={() => setPage(pageNumber)} aria-current={pageNumber === page ? 'page' : undefined}>{pageNumber}</button>
                ))}
                <button type="button" onClick={() => setPage((current) => current + 1)} disabled={page >= totalPages}>Next ›</button>
              </div>
            </footer>
          </div>
        </>
      )}
      {deletingBooking ? <DeleteBookingDialog booking={deletingBooking} onConfirm={handleDelete} onCancel={() => setDeletingBooking(null)} /> : null}
    </AdminLayout>
  )
}

export default BookingsPage
