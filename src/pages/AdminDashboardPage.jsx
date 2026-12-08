import { useEffect, useState } from 'react'
import { getCarStatistics } from '../api/carService'
import { getDriverStatistics } from '../api/driverService'
import { getUserStatistics } from '../api/userService'
import { getBookingStatistics } from '../api/bookingService'
import { runReminders } from '../api/notificationService'
import AdminLayout from '../components/AdminLayout'
import MetricCard from '../components/MetricCard'
import RecentBookingsTable from '../components/RecentBookingsTable'
import UpcomingBookingCard from '../components/UpcomingBookingCard'
import {
  DASHBOARD_HEADING,
  getDashboardSubtitle,
  OVERVIEW_METRICS,
} from '../utils/dashboardData'
import { formatBookingDate, formatBookingDates } from '../utils/bookingsData'
import './AdminDashboardPage.css'

const TODAY = new Date().toISOString().slice(0, 10)

function formatRemindersResult(result) {
  const expired = Number(result?.expiredBookings) || 0
  const reverted = Number(result?.revertedExtensions) || 0
  const payments = Number(result?.paymentReminders) || 0
  const returns = Number(result?.returnReminders) || 0

  if (!expired && !reverted && !payments && !returns) {
    return 'Reminders checked — nothing needed sending right now.'
  }

  const plural = (count, label) => `${count} ${label}${count === 1 ? '' : 's'}`
  return `Done — ${plural(payments, 'payment reminder')}, ${plural(returns, 'return reminder')}, ${plural(expired, 'expired booking')} closed, ${plural(reverted, 'extension')} reverted.`
}

function AdminDashboardPage({
  session,
  onLogout,
  onNavigate,
  bookings,
  bookingsLoading,
  bookingsError,
}) {
  const [driverStatistics, setDriverStatistics] = useState(null)
  const [driverStatisticsError, setDriverStatisticsError] = useState('')
  const [carStatistics, setCarStatistics] = useState(null)
  const [carStatisticsError, setCarStatisticsError] = useState('')
  const [userStatistics, setUserStatistics] = useState(null)
  const [userStatisticsError, setUserStatisticsError] = useState('')
  const [bookingStatistics, setBookingStatistics] = useState(null)
  const [bookingStatisticsError, setBookingStatisticsError] = useState('')
  const [remindersState, setRemindersState] = useState({ status: 'idle', message: '' })

  useEffect(() => {
    let isMounted = true

    getCarStatistics()
      .then((statistics) => {
        if (isMounted) setCarStatistics(statistics)
      })
      .catch((error) => {
        if (isMounted) {
          setCarStatisticsError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })

    getDriverStatistics()
      .then((statistics) => {
        if (isMounted) setDriverStatistics(statistics)
      })
      .catch((error) => {
        if (isMounted) {
          setDriverStatisticsError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })

    getUserStatistics()
      .then((statistics) => {
        if (isMounted) setUserStatistics(statistics)
      })
      .catch((error) => {
        if (isMounted) {
          setUserStatisticsError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })

    getBookingStatistics()
      .then((statistics) => {
        if (isMounted) setBookingStatistics(statistics)
      })
      .catch((error) => {
        if (isMounted) {
          setBookingStatisticsError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  const carStatusCounts = carStatistics?.statusCounts ?? {}
  const availableCarsCount = Object.entries(carStatusCounts)
    .find(([status]) => status.toLowerCase() === 'true')?.[1]
    ?? 0
  const inProgressCarCount = new Set(
    bookings
      .filter((booking) => booking.rawStatus === 'in_progress')
      .map((booking) => (
        booking.licensePlate && booking.licensePlate !== '—'
          ? `plate:${booking.licensePlate}`
          : `booking:${booking.id}`
      ))
  ).size

  const overviewMetrics = OVERVIEW_METRICS.map((metric) =>
    metric.id === 'customers'
      ? {
          ...metric,
          value: userStatistics ? String(userStatistics.total) : '—',
          caption: userStatisticsError
            ? 'Unable to load customer count'
            : userStatistics
              ? metric.caption
              : 'Loading customer count…',
        }
      : metric.id === 'drivers'
      ? {
          ...metric,
          value: driverStatistics ? String(driverStatistics.total) : '—',
          caption: driverStatisticsError
            ? 'Unable to load driver count'
            : driverStatistics
              ? metric.caption
              : 'Loading driver count…',
        }
      : metric.id === 'cars'
        ? {
            ...metric,
            value: carStatistics ? String(carStatistics.total) : '—',
            caption: carStatisticsError
              ? 'Unable to load car count'
              : carStatistics
                ? metric.caption
                : 'Loading car count…',
          }
      : metric.id === 'bookings'
        ? {
            ...metric,
            value: bookingStatistics ? String(bookingStatistics.total) : '—',
            caption: bookingStatisticsError
              ? 'Unable to load booking count'
              : bookingStatistics
                ? metric.caption
                : 'Loading booking count…',
          }
      : metric.id === 'available-cars'
        ? {
            ...metric,
            value: carStatistics ? String(availableCarsCount) : '—',
            caption: carStatisticsError
                ? 'Unable to load available car count'
                : carStatistics
                  ? metric.caption
                  : 'Loading available car count…',
          }
      : metric.id === 'booked-cars'
        ? {
            ...metric,
            value: bookingsLoading || bookingsError ? '—' : String(inProgressCarCount),
            caption: bookingsError
              ? 'Unable to load booked car count'
              : bookingsLoading
                ? 'Loading booked car count…'
                : metric.caption,
          }
      : metric
  )
  const recentBookings = [...bookings]
    .sort((left, right) => {
      const leftCreated = Date.parse(left.createdAt || left.startDate)
      const rightCreated = Date.parse(right.createdAt || right.startDate)
      return (Number.isNaN(rightCreated) ? 0 : rightCreated)
        - (Number.isNaN(leftCreated) ? 0 : leftCreated)
    })
    .slice(0, 4)
    .map((booking) => ({
      ...booking,
      dates: formatBookingDates(booking.startDate, booking.endDate),
    }))
  const upcomingBookings = bookings
    .filter((booking) => (
      booking.startDate >= TODAY
      && !['cancelled', 'completed', 'expired'].includes(booking.rawStatus)
    ))
    .sort((left, right) => left.startDate.localeCompare(right.startDate))
    .slice(0, 3)
    .map((booking) => ({
      ...booking,
      pickup: booking.startTime
        ? `${formatBookingDate(booking.startDate)} · ${booking.startTime}`
        : formatBookingDate(booking.startDate),
    }))

  async function handleRunReminders() {
    if (remindersState.status === 'running') return

    setRemindersState({ status: 'running', message: 'Running reminders…' })

    try {
      const result = await runReminders()
      setRemindersState({ status: 'done', message: formatRemindersResult(result) })
    } catch (error) {
      setRemindersState({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to run the reminders.',
      })
    }
  }

  return (
    <AdminLayout
      session={session}
      activeItem="dashboard"
      currentPage="Dashboard"
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <header className="dashboard-heading">
        <div className="dashboard-heading__text">
          <h1 className="dashboard-heading__title">
            {DASHBOARD_HEADING.title}
          </h1>
          <p className="dashboard-heading__subtitle">
            {getDashboardSubtitle()}
          </p>
        </div>
        <div className="dashboard-heading__actions">
          <button
            type="button"
            className="dashboard-heading__action"
            onClick={handleRunReminders}
            disabled={remindersState.status === 'running'}
            title="Check expiries and send payment/return reminders without waiting for the daily cron"
          >
            {remindersState.status === 'running' ? 'Running…' : 'Run reminders'}
          </button>
          {remindersState.message ? (
            <p
              className={`dashboard-reminders-status dashboard-reminders-status--${remindersState.status}`}
              role="status"
            >
              {remindersState.message}
            </p>
          ) : null}
        </div>
      </header>

      <section className="dashboard-metrics" aria-label="Overview metrics">
        {overviewMetrics.map((metric) => (
          <MetricCard
            key={metric.id}
            label={metric.label}
            value={metric.value}
            caption={metric.caption}
          />
        ))}
      </section>

      <RecentBookingsTable
        bookings={recentBookings}
        onNavigate={onNavigate}
        emptyMessage={bookingsLoading ? 'Loading bookings…' : bookingsError || 'No bookings found.'}
      />

      <section
        className="dashboard-section"
        aria-labelledby="upcoming-bookings-title"
      >
        <div className="dashboard-section__header">
          <h2 className="dashboard-section__title" id="upcoming-bookings-title">
            Upcoming bookings
          </h2>
          <p className="dashboard-section__meta">
            {bookingsLoading
              ? 'Loading scheduled rentals…'
              : bookingsError
                ? 'Unable to load scheduled rentals'
                : `${upcomingBookings.length} upcoming rentals`}
          </p>
        </div>

        <div className="upcoming-grid">
          {upcomingBookings.map((booking) => (
            <UpcomingBookingCard key={booking.id} booking={booking} />
          ))}
          {!bookingsLoading && !bookingsError && !upcomingBookings.length
            ? <p>No upcoming bookings.</p>
            : null}
        </div>
      </section>
    </AdminLayout>
  )
}

export default AdminDashboardPage
