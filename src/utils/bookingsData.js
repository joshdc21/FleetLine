export const BOOKING_HEADING = {
  title: 'Bookings',
  subtitle: 'Manage rentals, handovers and deposit decisions.',
}

// The API statuses are the source of truth. Keep this map in sync with
// FRONTEND-ADMIN.md section 6 (status cheat sheet).
export const BOOKING_STATUS_META = {
  pending_payment: { label: 'Pending payment' },
  confirmed: { label: 'Confirmed' },
  in_progress: { label: 'In progress' },
  completed: { label: 'Completed' },
  cancelled: { label: 'Cancelled' },
  expired: { label: 'Expired' },
}

export const BOOKING_TABS = [
  { id: 'all', label: 'All bookings', statuses: [] },
  { id: 'confirmed', label: 'Ready for pickup', statuses: ['confirmed'] },
  { id: 'in_progress', label: 'On the road', statuses: ['in_progress'] },
  { id: 'pending_payment', label: 'Unpaid', statuses: ['pending_payment'] },
  { id: 'history', label: 'History', statuses: ['completed', 'cancelled', 'expired'] },
]

const DEPOSIT_STATUS_LABELS = {
  unpaid: 'Unpaid',
  held: 'Held',
  refunded: 'Refunded',
  withheld: 'Withheld',
}

const moneyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const jakartaFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Jakarta',
})

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export function normalizeBookingStatus(status) {
  return String(status ?? '').trim().toLowerCase()
}

export function formatStatusLabel(status) {
  const key = normalizeBookingStatus(status)
  if (BOOKING_STATUS_META[key]) return BOOKING_STATUS_META[key].label
  if (!key) return 'Unknown'
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function getDepositLabel(status) {
  const key = normalizeBookingStatus(status)
  if (!key) return '—'
  return DEPOSIT_STATUS_LABELS[key] ?? formatStatusLabel(key)
}

export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return '—'
  const number = Number(value)
  if (!Number.isFinite(number)) return '—'
  return moneyFormatter.format(number)
}

export function formatDateOnly(value) {
  if (!value) return '—'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) return '—'
  return dateFormatter.format(date)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const parts = Object.fromEntries(
    jakartaFormatter.formatToParts(date).map(({ type, value: partValue }) => [type, partValue])
  )
  return `${parts.weekday} ${parts.day} ${parts.month} ${parts.year}, ${parts.hour}:${parts.minute} WIB`
}

function getDatePart(value) {
  if (typeof value !== 'string') return ''
  if (!value.includes('T')) return value.slice(0, 10)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 10)
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

function getTimePart(value) {
  if (typeof value !== 'string' || !value.includes('T')) return ''
  return value.slice(11, 16)
}

export function getPriceLines(booking) {
  const lines = booking?.price?.lines
  if (!Array.isArray(lines)) return []

  return lines.map((line, index) => {
    if (typeof line === 'number') {
      return { key: `line-${index}`, label: `Line ${index + 1}`, amount: line, refundable: false }
    }

    const label = line?.label ?? line?.name ?? line?.description ?? line?.type ?? `Line ${index + 1}`
    const amount = line?.amount ?? line?.value ?? line?.total ?? line?.price ?? null
    const refundable = Boolean(
      line?.refundable ?? line?.isRefundable ?? /deposit/i.test(String(label))
    )

    return { key: `${label}-${index}`, label: String(label), amount, refundable }
  })
}

export function getPriceTotal(booking) {
  const candidates = [
    booking?.price?.totalDue,
    booking?.price?.total,
    booking?.price?.grandTotal,
    booking?.totalPrice,
  ]
  for (const candidate of candidates) {
    if (candidate !== null && candidate !== undefined && Number.isFinite(Number(candidate))) {
      return Number(candidate)
    }
  }

  const lines = getPriceLines(booking)
  if (!lines.length) return null
  const sum = lines.reduce((total, line) => total + (Number(line.amount) || 0), 0)
  return sum || null
}

export function mapApiBooking(booking) {
  if (!booking || typeof booking !== 'object') {
    throw new Error('The bookings API returned an invalid booking.')
  }

  const id = booking.bookingCode ?? booking.id
  if (id === undefined || id === null || id === '') {
    throw new Error('The bookings API returned a booking without an ID.')
  }

  const status = normalizeBookingStatus(booking.status)
  const carParts = [booking.car?.brand, booking.car?.model].filter(Boolean)
  const createdAt = booking.createdAt
  const startDate = getDatePart(booking.startDate)
  const endDate = getDatePart(booking.endDate)
  const start = startDate ? new Date(`${startDate}T00:00:00`) : null
  const end = endDate ? new Date(`${endDate}T00:00:00`) : null
  const withDriver = typeof booking.withDriver === 'boolean'
    ? booking.withDriver
    : Boolean(booking.driver)
  const depositStatus = normalizeBookingStatus(booking.depositStatus)

  return {
    id: String(id),
    apiId: booking.id,
    bookingCode: String(booking.bookingCode ?? id),
    customer: booking.customer?.name ?? booking.customerName ?? '—',
    customerEmail: booking.customer?.email ?? '',
    customerPhone: booking.customer?.phoneNumber ?? booking.customer?.phone ?? '',
    car: carParts.join(' ') || booking.carName || '—',
    licensePlate: booking.car?.licensePlate ?? '—',
    driver: booking.driver?.name ?? booking.driverName ?? '',
    withDriver,
    startDate,
    endDate,
    startTime: getTimePart(booking.startDate),
    endTime: getTimePart(booking.endDate),
    durationDays: start && end && !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())
      ? Math.max(0, Math.round((end - start) / 86400000))
      : null,
    status: formatStatusLabel(status),
    rawStatus: status,
    depositStatus,
    depositStatusLabel: getDepositLabel(depositStatus),
    depositNote: booking.depositNote ?? '',
    paymentExpiresAt: booking.paymentExpiresAt ?? null,
    pickedUpAt: booking.pickedUpAt ?? null,
    returnedAt: booking.returnedAt ?? null,
    priceLines: getPriceLines(booking),
    priceTotal: getPriceTotal(booking),
    extensions: Array.isArray(booking.extensions) ? booking.extensions : [],
    createdAt: createdAt ?? '',
    createdOn: createdAt && !Number.isNaN(new Date(createdAt).getTime())
      ? dateFormatter.format(new Date(createdAt))
      : '',
    raw: booking,
  }
}

export function getBookingActions(rawStatus) {
  const status = normalizeBookingStatus(rawStatus)
  if (status === 'confirmed') {
    return [{ id: 'pickup', label: 'Start pickup' }]
  }
  if (status === 'in_progress') {
    return [
      { id: 'return', label: 'Start return' },
      { id: 'compare', label: 'Compare photos' },
    ]
  }
  if (status === 'completed') {
    return [{ id: 'compare', label: 'Compare photos' }]
  }
  return []
}

export function computeBookingCounts(bookings = []) {
  const counts = {
    total: bookings.length,
    pending_payment: 0,
    confirmed: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0,
    expired: 0,
  }

  bookings.forEach((booking) => {
    const status = booking?.rawStatus ?? normalizeBookingStatus(booking?.status)
    if (status in counts && status !== 'total') counts[status] += 1
  })

  return counts
}

export function getBookingMetrics(counts) {
  return [
    {
      id: 'total',
      label: 'Total bookings',
      value: counts ? counts.total : '—',
      caption: 'All rental bookings',
    },
    {
      id: 'confirmed',
      label: 'Ready for pickup',
      value: counts ? counts.confirmed : '—',
      caption: 'Paid, awaiting handover',
    },
    {
      id: 'in_progress',
      label: 'On the road',
      value: counts ? counts.in_progress : '—',
      caption: 'Cars currently out',
    },
    {
      id: 'pending_payment',
      label: 'Unpaid',
      value: counts ? counts.pending_payment : '—',
      caption: 'Expires automatically',
    },
  ]
}

export function formatBookingDates(startDate, endDate) {
  if (!startDate || !endDate) return '—'
  const start = new Date(`${startDate}T00:00:00`)
  const end = new Date(`${endDate}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '—'

  const getParts = (date) => Object.fromEntries(
    dateFormatter.formatToParts(date).map(({ type, value }) => [type, value])
  )
  const startParts = getParts(start)
  const endParts = getParts(end)

  if (startParts.month === endParts.month && startParts.year === endParts.year) {
    return `${startParts.day}–${endParts.day} ${endParts.month} ${endParts.year}`
  }
  if (startParts.year === endParts.year) {
    return `${startParts.day} ${startParts.month}–${endParts.day} ${endParts.month} ${endParts.year}`
  }
  return `${dateFormatter.format(start)} – ${dateFormatter.format(end)}`
}

export function formatBookingDate(date) {
  return formatDateOnly(date)
}

export function paginateItems(items = [], page = 1, pageSize = 8) {
  const total = items.length
  const totalPages = Math.ceil(total / pageSize) || 1
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  const end = start + pageSize

  return {
    items: items.slice(start, end),
    total,
    totalPages,
    page: safePage,
    showingStart: total === 0 ? 0 : start + 1,
    showingEnd: Math.min(end, total),
  }
}
