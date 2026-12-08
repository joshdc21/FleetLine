export const BOOKING_STATUS = {
  UPCOMING: 'Upcoming',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

export const BOOKING_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  ...Object.values(BOOKING_STATUS).map((status) => ({ value: status, label: status })),
]

export const BOOKING_HEADING = {
  title: 'Bookings',
  subtitle: 'Manage rentals, assignments, and rental dates.',
}

function getDisplayStatus(status) {
  return String(status ?? 'Unknown')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function getDatePart(value) {
  return typeof value === 'string' ? value.slice(0, 10) : ''
}

function getTimePart(value) {
  if (typeof value !== 'string' || !value.includes('T')) return '10:00'
  return value.slice(11, 16)
}

export function mapApiBooking(booking) {
  if (!booking || typeof booking !== 'object') {
    throw new Error('The bookings API returned an invalid booking.')
  }

  const id = booking.bookingCode ?? booking.id
  if (id === undefined || id === null || id === '') {
    throw new Error('The bookings API returned a booking without an ID.')
  }

  const carParts = [booking.car?.brand, booking.car?.model].filter(Boolean)
  const createdAt = booking.createdAt

  return {
    id: String(id),
    apiId: booking.id,
    customer: booking.customer?.name ?? booking.customerName ?? '—',
    car: carParts.join(' ') || booking.carName || '—',
    driver: booking.driver?.name ?? booking.driverName ?? '—',
    startDate: getDatePart(booking.startDate),
    endDate: getDatePart(booking.endDate),
    startTime: getTimePart(booking.startDate),
    endTime: getTimePart(booking.endDate),
    status: getDisplayStatus(booking.status),
    createdAt: createdAt ?? '',
    createdOn: createdAt
      ? new Intl.DateTimeFormat('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }).format(new Date(createdAt))
      : '',
  }
}

export function formatBookingDates(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${endDate}T00:00:00`)
  const formatter = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
  const getParts = (date) => Object.fromEntries(
    formatter.formatToParts(date).map(({ type, value }) => [type, value])
  )
  const startParts = getParts(start)
  const endParts = getParts(end)

  if (startParts.month === endParts.month && startParts.year === endParts.year) {
    return `${startParts.day}–${endParts.day} ${endParts.month} ${endParts.year}`
  }
  if (startParts.year === endParts.year) {
    return `${startParts.day} ${startParts.month}–${endParts.day} ${endParts.month} ${endParts.year}`
  }
  return `${formatter.format(start)} – ${formatter.format(end)}`
}

export function formatBookingDate(date) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`))
}

export function getBookingMetrics(bookings) {
  const count = (status) => bookings.filter((booking) => booking.status === status).length
  return [
    { id: 'total', label: 'Total bookings', value: bookings.length, caption: 'All rental bookings' },
    { id: 'active', label: 'Active', value: count(BOOKING_STATUS.ACTIVE), caption: 'Rentals in progress' },
    { id: 'upcoming', label: 'Upcoming', value: count(BOOKING_STATUS.UPCOMING), caption: 'Scheduled rentals' },
  ]
}

export function getPaginatedBookings({
  bookings = [],
  page = 1,
  pageSize = 7,
  search = '',
  status = 'all',
  dateRange = 'all',
}) {
  const query = search.trim().toLowerCase()
  let filtered = bookings

  if (query) {
    filtered = filtered.filter((booking) =>
      [booking.id, booking.customer, booking.car, booking.driver, booking.status]
        .some((value) => String(value ?? '').toLowerCase().includes(query))
    )
  }
  if (status !== 'all') filtered = filtered.filter((booking) => booking.status === status)
  const today = new Date().toISOString().slice(0, 10)
  if (dateRange === 'upcoming') {
    filtered = filtered.filter((booking) => booking.startDate >= today)
  } else if (dateRange === 'past') {
    filtered = filtered.filter((booking) => booking.startDate < today)
  }

  const total = filtered.length
  const totalPages = Math.ceil(total / pageSize) || 1
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  const end = start + pageSize
  return {
    items: filtered.slice(start, end),
    total,
    totalPages,
    showingStart: total === 0 ? 0 : start + 1,
    showingEnd: Math.min(end, total),
  }
}
