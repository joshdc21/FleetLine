import { useEffect, useState } from 'react'
import { createDriver, getDrivers, patchDriver, deleteDriver } from '../api/driverService'
import { getBookings } from '../api/bookingService'
import AdminLayout from '../components/AdminLayout'
import AddDriverDialog from '../components/AddDriverDialog'
import DeleteDriverDialog from '../components/DeleteDriverDialog'
import DriverDetail from '../components/DriverDetail'
import DriversMetrics from '../components/DriversMetrics'
import DriversTable from '../components/DriversTable'
import {
  DRIVER_AVAILABILITY,
  DRIVERS_FILTER_OPTIONS,
  DRIVERS_HEADING,
  getDriverMetrics,
  mapApiDriver,
  getPaginatedDrivers,
} from '../utils/driversData'
import { formatBookingDates, mapApiBooking } from '../utils/bookingsData'
import './DriversPage.css'
import '../components/DriverDetail.css'

const PAGE_SIZE = 7

function getDriverBookingSummary(driver, bookings) {
  const driverName = driver.fullName.trim().toLowerCase()
  const assignedBookings = bookings.filter((booking) => {
    if (!booking.withDriver) return false

    const raw = booking.raw
    const assignedDriverId =
      raw.driver?.id ?? raw.driver?.driverId ?? raw.driverId ?? raw.driver_id
    if (assignedDriverId !== undefined && assignedDriverId !== null) {
      return String(assignedDriverId) === driver.id
    }

    const assignedDriverName = raw.driver?.name ?? raw.driverName ?? ''
    return String(assignedDriverName).trim().toLowerCase() === driverName
  })

  const inProgressBookings = assignedBookings
    .filter((booking) => booking.rawStatus === 'in_progress')
    .sort((left, right) => right.startDate.localeCompare(left.startDate))

  const now = new Date()
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
  const upcomingBookings = assignedBookings
    .filter((booking) => (
      booking.rawStatus === 'confirmed'
      && booking.startDate
      && booking.startDate >= today
    ))
    .sort((left, right) => left.startDate.localeCompare(right.startDate))

  const nextBooking = upcomingBookings[0]
  const assignedBooking = inProgressBookings[0] ?? nextBooking
  const assignedCar = assignedBooking
    ? [
        assignedBooking.car !== '—' ? assignedBooking.car : '',
        assignedBooking.licensePlate !== '—' ? assignedBooking.licensePlate : '',
      ].filter(Boolean).join(' · ')
    : ''

  return {
    availability: inProgressBookings.length
      ? DRIVER_AVAILABILITY.ON_TRIP
      : driver.availability,
    nextBooking: nextBooking
      ? `#${nextBooking.bookingCode} · ${formatBookingDates(nextBooking.startDate, nextBooking.endDate)}`
      : 'No upcoming booking',
    assignedCar: assignedCar || 'Not assigned',
  }
}

function DriversPage({
  session,
  onNavigate,
  onLogout,
  drivers,
  setDrivers,
  driversLoading,
  driversError,
  setDriversError,
}) {
  const [search, setSearch] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [editingDriver, setEditingDriver] = useState(null)
  const [deletingDriver, setDeletingDriver] = useState(null)
  const [selectedDriverId, setSelectedDriverId] = useState(null)
  const [driverBookingResult, setDriverBookingResult] = useState(null)

  const pagination = getPaginatedDrivers({
    drivers,
    page,
    pageSize: PAGE_SIZE,
    search,
    availability: availabilityFilter,
  })
  const { items, total, totalPages, showingStart, showingEnd } = pagination
  const selectedDriver = drivers.find((driver) => driver.id === selectedDriverId)
  const hasCurrentBookingResult = driverBookingResult?.driverId === selectedDriverId
  const driverBookings = hasCurrentBookingResult ? driverBookingResult.bookings : []
  const driverBookingsLoading = Boolean(selectedDriverId) && !hasCurrentBookingResult
  const driverBookingsError = hasCurrentBookingResult ? driverBookingResult.error : ''
  const driverBookingSummary = selectedDriver
    ? getDriverBookingSummary(selectedDriver, driverBookings)
    : null
  const metrics = getDriverMetrics(drivers)
  const canShowDriverList =
    !driversLoading && (!driversError || drivers.length > 0)

  async function handleRefresh() {
    setIsRefreshing(true)
    try {
      const response = await getDrivers()
      if (!Array.isArray(response)) {
        throw new Error('The drivers API returned an invalid response.')
      }
      setDrivers(response.map(mapApiDriver))
      setDriversError('')
    } catch (error) {
      setDriversError(error instanceof Error ? error.message : 'Unable to load drivers.')
    } finally {
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    if (!selectedDriverId) return undefined

    let isMounted = true

    getBookings()
      .then((response) => {
        if (!Array.isArray(response)) {
          throw new Error('The bookings API returned an invalid response.')
        }
        const mappedBookings = response.map(mapApiBooking)
        if (isMounted) {
          setDriverBookingResult({
            driverId: selectedDriverId,
            bookings: mappedBookings,
            error: '',
          })
        }
      })
      .catch((error) => {
        if (isMounted) {
          setDriverBookingResult({
            driverId: selectedDriverId,
            bookings: [],
            error: error instanceof Error ? error.message : 'Unable to load driver bookings.',
          })
        }
      })

    return () => {
      isMounted = false
    }
  }, [selectedDriverId])

  async function handleAddDriver(formData) {
    await createDriver({
      name: formData.fullName,
      phoneNumber: formData.phone,
      photo: formData.photoFile,
      username: formData.username,
      password: formData.password,
    })

    try {
      const response = await getDrivers()
      if (!Array.isArray(response)) {
        throw new Error('The drivers API returned an invalid response.')
      }
      setDrivers(response.map(mapApiDriver))
      setDriversError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setDriversError(`Driver was created, but the list could not be refreshed: ${message}`)
    }

    setSearch('')
    setAvailabilityFilter('all')
    setPage(1)
    setIsAddOpen(false)
  }

  async function handleEditDriver(formData) {
    if (editingDriver.id == null) {
      throw new Error('Cannot update this driver because its API ID is missing.')
    }

    await patchDriver(editingDriver.id, formData)

    let refreshedDrivers
    try {
      const response = await getDrivers()
      if (!Array.isArray(response)) {
        throw new Error('The drivers API returned an invalid response.')
      }
      refreshedDrivers = response.map(mapApiDriver)
      setDrivers(refreshedDrivers)
      setDriversError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setDriversError(`Driver was updated, but the list could not be refreshed: ${message}`)
    }

    setEditingDriver(null)
  }

  async function handleDeleteDriver() {
    if (!deletingDriver) return

    await deleteDriver(deletingDriver.id)
    const remainingDrivers = drivers.filter((driver) => driver.id !== deletingDriver.id)
    setDrivers(remainingDrivers)
    setPage((current) => Math.min(current, Math.max(1, Math.ceil(remainingDrivers.length / PAGE_SIZE))))
    setSelectedDriverId(null)
    setDeletingDriver(null)

    try {
      const response = await getDrivers()
      if (!Array.isArray(response)) {
        throw new Error('The drivers API returned an invalid response.')
      }
      setDrivers(response.map(mapApiDriver))
      setDriversError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setDriversError(`Driver was deleted, but the list could not be refreshed: ${message}`)
    }
  }

  async function handleRetireDriver() {
    if (!deletingDriver) return

    await patchDriver(deletingDriver.id, { isActive: false })
    setDeletingDriver(null)

    try {
      const response = await getDrivers()
      if (!Array.isArray(response)) {
        throw new Error('The drivers API returned an invalid response.')
      }
      setDrivers(response.map(mapApiDriver))
      setDriversError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setDriversError(`Driver was retired, but the list could not be refreshed: ${message}`)
    }
  }

  function handleOpenAdd() {
    setIsAddOpen(true)
  }

  function handleSearchChange(value) {
    setSearch(value)
    setPage(1)
  }

  function handleAvailabilityChange(value) {
    setAvailabilityFilter(value)
    setPage(1)
  }

  function handleOpenEdit(driver) {
    setEditingDriver(driver)
  }

  function handleOpenDelete(driver) {
    setDeletingDriver(driver)
  }

  function handleOpenView(driver) {
    setDriverBookingResult(null)
    setSelectedDriverId(driver.id)
  }

  return (
    <AdminLayout
      session={session}
      activeItem="drivers"
      currentPage={selectedDriver?.fullName ?? 'Drivers'}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      {selectedDriver ? (
        <DriverDetail
          driver={selectedDriver}
          bookingSummary={driverBookingSummary}
          bookingSummaryLoading={driverBookingsLoading}
          bookingSummaryError={driverBookingsError}
          onBack={() => setSelectedDriverId(null)}
          onEdit={() => handleOpenEdit(selectedDriver)}
          onDelete={() => handleOpenDelete(selectedDriver)}
        />
      ) : (
        <>
          <header className="drivers-heading">
            <div className="drivers-heading__text">
              <h1 className="drivers-heading__title">{DRIVERS_HEADING.title}</h1>
              <p className="drivers-heading__subtitle">{DRIVERS_HEADING.subtitle}</p>
            </div>
            <div className="drivers-heading__actions">
              <button
                type="button"
                className="drivers-heading__refresh"
                onClick={handleRefresh}
                disabled={driversLoading || isRefreshing}
              >
                {isRefreshing ? 'Refreshing…' : 'Refresh'}
              </button>
              <button type="button" className="drivers-heading__action" onClick={handleOpenAdd} disabled={driversLoading}>
                + Add driver
              </button>
            </div>
          </header>

          {driversLoading ? <p role="status">Loading drivers…</p> : null}
          {driversError ? <p role="alert">Unable to load drivers: {driversError}</p> : null}
          {canShowDriverList ? <DriversMetrics metrics={metrics} /> : null}

          {canShowDriverList ? <section className="drivers-toolbar" aria-label="Search and filters">
            <div className="drivers-toolbar__search">
              <svg className="drivers-toolbar__search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                className="drivers-toolbar__search-input"
                placeholder="Search drivers…"
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                aria-label="Search drivers"
              />
            </div>

            <select
              className="drivers-toolbar__filter"
              value={availabilityFilter}
              onChange={(event) => handleAvailabilityChange(event.target.value)}
              aria-label="Filter by availability"
            >
              {DRIVERS_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </section> : null}

          {canShowDriverList ? (
            <DriversTable
              drivers={items}
              onView={handleOpenView}
              onEdit={handleOpenEdit}
              onDelete={handleOpenDelete}
            />
          ) : null}

          {canShowDriverList ? <nav className="drivers-pagination" aria-label="Pagination">
            <p className="drivers-pagination__info">
              Showing {showingStart}–{showingEnd} of {total} records
            </p>
            <div className="drivers-pagination__controls">
              <button
                type="button"
                className="drivers-pagination__btn"
                disabled={page === 1}
                onClick={() => setPage((current) => current - 1)}
                aria-label="Previous page"
              >
                ‹ Previous
              </button>
              {Array.from({ length: Math.min(3, totalPages) }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  className={`drivers-pagination__page${pageNumber === page ? ' drivers-pagination__page--active' : ''}`}
                  onClick={() => setPage(pageNumber)}
                  aria-label={`Page ${pageNumber}`}
                  aria-current={pageNumber === page ? 'page' : undefined}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                type="button"
                className="drivers-pagination__btn"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                aria-label="Next page"
              >
                Next ›
              </button>
            </div>
          </nav> : null}
        </>
      )}

      {isAddOpen ? (
        <AddDriverDialog onSubmit={handleAddDriver} onCancel={() => setIsAddOpen(false)} />
      ) : null}
      {editingDriver ? (
        <AddDriverDialog
          driver={editingDriver}
          onSubmit={handleEditDriver}
          onCancel={() => setEditingDriver(null)}
        />
      ) : null}
      {deletingDriver ? (
        <DeleteDriverDialog
          driver={deletingDriver}
          onConfirm={handleDeleteDriver}
          onSoftDelete={handleRetireDriver}
          onCancel={() => setDeletingDriver(null)}
        />
      ) : null}
    </AdminLayout>
  )
}

export default DriversPage
