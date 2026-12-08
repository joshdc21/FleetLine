import { useEffect, useState } from 'react'
import { getCarStatistics } from '../api/carService'
import { getDriverStatistics } from '../api/driverService'
import { getUserStatistics } from '../api/userService'
import { getBookingStatistics } from '../api/bookingService'
import AdminLayout from '../components/AdminLayout'
import MetricCard from '../components/MetricCard'
import RecentBookingsTable from '../components/RecentBookingsTable'
import UpcomingBookingCard from '../components/UpcomingBookingCard'
import {
  DASHBOARD_HEADING,
  OVERVIEW_METRICS,
} from '../utils/dashboardData'
import { formatBookingDate, formatBookingDates } from '../utils/bookingsData'
import './AdminDashboardPage.css'

const TODAY = new Date().toISOString().slice(0, 10)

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
      && !['Cancelled', 'Completed'].includes(booking.status)
    ))
    .sort((left, right) => left.startDate.localeCompare(right.startDate))
    .slice(0, 3)
    .map((booking) => ({
      ...booking,
      pickup: `${formatBookingDate(booking.startDate)} · ${booking.startTime}`,
    }))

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
            {DASHBOARD_HEADING.subtitle}
          </p>
        </div>
        <button 
        type="button" 
        className="dashboard-heading__action"
        onClick={() => onNavigate?.('create-booking')}>
          {'+  Create booking'}
        </button>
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
