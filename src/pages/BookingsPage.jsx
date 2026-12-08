import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AdminLayout from '../components/AdminLayout'
import MetricCard from '../components/MetricCard'
import StatusPill from '../components/StatusPill'
import BookingDetailPage from './BookingDetailPage'
import PickupHandoverPage from './PickupHandoverPage'
import ReturnHandoverPage from './ReturnHandoverPage'
import CompareInspectionsPage from './CompareInspectionsPage'
import { getBookings } from '../api/bookingService'
import {
  BOOKING_HEADING,
  BOOKING_TABS,
  computeBookingCounts,
  formatBookingDates,
  getBookingMetrics,
  mapApiBooking,
  paginateItems,
} from '../utils/bookingsData'
import './BookingsPage.css'

const PAGE_SIZE = 8
const HANDOVER_ROUTES = ['pickup', 'return', 'compare']

function parseBookingRoute(pathname) {
  if (pathname === '/bookings' || pathname === '/bookings/') {
    return { mode: 'list' }
  }

  const rest = pathname.replace(/^\/bookings\/?/, '')
  const [rawCode, subRoute] = rest.split('/').filter(Boolean)
  const code = rawCode ? decodeURIComponent(rawCode) : ''

  if (!code) return { mode: 'list' }
  if (!subRoute) return { mode: 'detail', code }
  if (HANDOVER_ROUTES.includes(subRoute)) return { mode: subRoute, code }
  return { mode: 'notfound', code }
}

function getTabCount(counts, tab) {
  if (!counts) return null
  if (tab.id === 'all') return counts.total
  return tab.statuses.reduce((sum, status) => sum + (counts[status] ?? 0), 0)
}

function BookingsPage({ session, onNavigate, onLogout }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const route = parseBookingRoute(pathname)

  const [tab, setTab] = useState('all')
  const [codeInput, setCodeInput] = useState('')
  const [codeFilter, setCodeFilter] = useState('')
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [counts, setCounts] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (route.mode !== 'list') return undefined

    let isMounted = true
    setIsLoading(true)
    setError('')

    const tabConfig = BOOKING_TABS.find((item) => item.id === tab) ?? BOOKING_TABS[0]
    let request

    if (codeFilter) {
      request = getBookings({ bookingCode: codeFilter })
    } else if (tabConfig.statuses.length === 0) {
      request = getBookings()
    } else if (tabConfig.statuses.length === 1) {
      request = getBookings({ status: tabConfig.statuses[0] })
    } else {
      request = Promise.all(
        tabConfig.statuses.map((status) => getBookings({ status }))
      ).then((lists) => lists.flat())
    }

    request
      .then((response) => {
        if (!isMounted) return
        const mapped = response.map(mapApiBooking)
        if (!codeFilter && tab === 'history') {
          mapped.sort((left, right) => String(right.startDate).localeCompare(String(left.startDate)))
        }
        setRows(mapped)
      })
      .catch((loadError) => {
        if (!isMounted) return
        setRows([])
        setError(loadError instanceof Error ? loadError.message : 'Unable to load bookings.')
      })
      .finally(() => {
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [route.mode, tab, codeFilter, refreshKey])

  useEffect(() => {
    if (route.mode !== 'list') return undefined

    let isMounted = true

    getBookings()
      .then((response) => {
        if (isMounted) setCounts(computeBookingCounts(response.map(mapApiBooking)))
      })
      .catch(() => {
        if (isMounted) setCounts(null)
      })

    return () => {
      isMounted = false
    }
  }, [route.mode, refreshKey])

  if (route.mode === 'detail') {
    return (
      <AdminLayout session={session} activeItem="bookings" currentPage={`#${route.code}`} onNavigate={onNavigate} onLogout={onLogout}>
        <BookingDetailPage
          key={route.code}
          bookingCode={route.code}
          onBack={() => navigate('/bookings')}
          onAction={(actionId) => navigate(`/bookings/${encodeURIComponent(route.code)}/${actionId}`)}
        />
      </AdminLayout>
    )
  }

  if (route.mode !== 'list') {
    const detailPath = `/bookings/${encodeURIComponent(route.code)}`

    if (route.mode === 'pickup') {
      return (
        <AdminLayout
          session={session}
          activeItem="bookings"
          currentPage="Pickup handover"
          onNavigate={onNavigate}
          onLogout={onLogout}
        >
          <PickupHandoverPage
            key={route.code}
            bookingCode={route.code}
            onBack={() => navigate(detailPath)}
            onComplete={() => navigate(detailPath, { replace: true })}
          />
        </AdminLayout>
      )
    }

    if (route.mode === 'return') {
      return (
        <AdminLayout
          session={session}
          activeItem="bookings"
          currentPage="Return handover"
          onNavigate={onNavigate}
          onLogout={onLogout}
        >
          <ReturnHandoverPage
            key={route.code}
            bookingCode={route.code}
            onBack={() => navigate(detailPath)}
            onComplete={() => navigate(detailPath, { replace: true })}
            onCompare={() => navigate(`${detailPath}/compare`)}
          />
        </AdminLayout>
      )
    }

    if (route.mode === 'compare') {
      return (
        <AdminLayout
          session={session}
          activeItem="bookings"
          currentPage="Compare inspections"
          onNavigate={onNavigate}
          onLogout={onLogout}
        >
          <CompareInspectionsPage
            key={route.code}
            bookingCode={route.code}
            onBack={() => navigate(detailPath)}
          />
        </AdminLayout>
      )
    }

    return (
      <AdminLayout session={session} activeItem="bookings" currentPage="Booking" onNavigate={onNavigate} onLogout={onLogout}>
        <section className="booking-not-found">
          <h1>Booking not found</h1>
          <p>That booking may have been removed or the URL may be incorrect.</p>
          <button type="button" className="booking-btn booking-btn--primary" onClick={() => navigate('/bookings')}>
            Back to bookings
          </button>
        </section>
      </AdminLayout>
    )
  }

  const metrics = getBookingMetrics(counts)
  const pagination = paginateItems(rows, page, PAGE_SIZE)

  function handleSelectTab(tabId) {
    setTab(tabId)
    setCodeFilter('')
    setCodeInput('')
    setPage(1)
    if (tabId === tab && !codeFilter) setRefreshKey((current) => current + 1)
  }

  function handleCodeSubmit(event) {
    event.preventDefault()
    setCodeFilter(codeInput.trim())
    setPage(1)
  }

  function handleClearCode() {
    setCodeInput('')
    setCodeFilter('')
    setPage(1)
  }

  function handleRefresh() {
    setRefreshKey((current) => current + 1)
  }

  function getEmptyMessage() {
    if (isLoading) return 'Loading bookings…'
    if (codeFilter) return `No booking was found with code “${codeFilter}”.`
    if (tab === 'history') return 'No completed, cancelled or expired bookings yet.'
    if (tab === 'all') return 'No bookings yet.'
    return 'No bookings in this queue right now.'
  }

  return (
    <AdminLayout session={session} activeItem="bookings" currentPage="Bookings" onNavigate={onNavigate} onLogout={onLogout}>
      <header className="bookings-heading">
        <div>
          <h1>{BOOKING_HEADING.title}</h1>
          <p>{BOOKING_HEADING.subtitle}</p>
        </div>
        <button
          type="button"
          className="booking-btn booking-btn--secondary"
          onClick={handleRefresh}
          disabled={isLoading}
        >
          {isLoading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <section className="bookings-metrics" aria-label="Booking metrics">
        {metrics.map((metric) => (
          <MetricCard key={metric.id} label={metric.label} value={metric.value} caption={metric.caption} />
        ))}
      </section>

      <nav className="bookings-tabs" aria-label="Booking queues">
        {BOOKING_TABS.map((tabConfig) => {
          const count = getTabCount(counts, tabConfig)
          return (
            <button
              key={tabConfig.id}
              type="button"
              className={`bookings-tab${tabConfig.id === tab && !codeFilter ? ' bookings-tab--active' : ''}`}
              aria-pressed={tabConfig.id === tab && !codeFilter}
              onClick={() => handleSelectTab(tabConfig.id)}
            >
              {tabConfig.label}
              {count !== null ? <span className="bookings-tab__count">{count}</span> : null}
            </button>
          )
        })}
      </nav>

      <section className="bookings-toolbar" aria-label="Find a booking">
        <form className="booking-code-search" onSubmit={handleCodeSubmit}>
          <input
            type="search"
            placeholder="Find by booking code, e.g. FL-DEMO-WKND"
            value={codeInput}
            onChange={(event) => setCodeInput(event.target.value)}
            aria-label="Find booking by code"
          />
          <button type="submit" className="booking-btn booking-btn--primary">Find</button>
        </form>
        {codeFilter ? (
          <span className="booking-code-chip">
            Code: <strong>{codeFilter}</strong>
            <button type="button" onClick={handleClearCode}>Clear</button>
          </span>
        ) : null}
      </section>

      {error ? <p className="booking-error" role="alert">{error}</p> : null}

      <div className="bookings-table-wrap">
        <table className="bookings-table">
          <thead>
            <tr>
              <th>Booking code</th>
              <th>Customer</th>
              <th>Car</th>
              <th>Driver</th>
              <th>Rental dates</th>
              <th>Status</th>
              <th>Deposit</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pagination.items.map((booking) => (
              <tr key={booking.id}>
                <td className="booking-id">#{booking.bookingCode}</td>
                <td>{booking.customer}</td>
                <td>
                  <span className="booking-car">{booking.car}</span>
                  <span className="booking-plate">{booking.licensePlate}</span>
                </td>
                <td>{booking.withDriver ? (booking.driver || '—') : 'Self drive'}</td>
                <td>{formatBookingDates(booking.startDate, booking.endDate)}</td>
                <td><StatusPill status={booking.status} /></td>
                <td>
                  {booking.depositStatus
                    ? <StatusPill status={booking.depositStatusLabel} />
                    : '—'}
                </td>
                <td>
                  <div className="booking-row-actions">
                    <button
                      type="button"
                      onClick={() => navigate(`/bookings/${encodeURIComponent(booking.bookingCode)}`)}
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!pagination.items.length ? (
              <tr>
                <td className="bookings-empty" colSpan="8">{getEmptyMessage()}</td>
              </tr>
            ) : null}
          </tbody>
        </table>

        {pagination.total > 0 ? (
          <footer className="bookings-pagination">
            <p>Showing {pagination.showingStart}–{pagination.showingEnd} of {pagination.total} records</p>
            <div>
              <button
                type="button"
                onClick={() => setPage((current) => current - 1)}
                disabled={pagination.page === 1}
              >
                ‹ Previous
              </button>
              {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  type="button"
                  key={pageNumber}
                  className={pageNumber === pagination.page ? 'booking-page-active' : ''}
                  onClick={() => setPage(pageNumber)}
                  aria-current={pageNumber === pagination.page ? 'page' : undefined}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={pagination.page >= pagination.totalPages}
              >
                Next ›
              </button>
            </div>
          </footer>
        ) : null}
      </div>
    </AdminLayout>
  )
}

export default BookingsPage
