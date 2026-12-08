import { Suspense, lazy, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { clearAdminSession, getAdminSession, saveAdminSession } from './api/adminSession'
import { SESSION_EXPIRED_EVENT } from './api/API'
import { getCars } from './api/carService'
import { getDrivers } from './api/driverService'
import { getAllUsers } from './api/userService'
import { getBookings } from './api/bookingService'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminLayout from './components/AdminLayout'
import UsersPage from './pages/UsersPage'
import UserDetailPage from './pages/UserDetailPage'
import AdminLoginPage from './pages/AdminLoginPage'
import DriversPage from './pages/DriversPage'
import CarsPage from './pages/carsPage'
import BookingsPage from './pages/BookingsPage'
import LicensesPage from './pages/LicensesPage'
import { mapApiDriver } from './utils/driversData'
import { mapApiCar } from './utils/carsData'
import { mapApiBooking } from './utils/bookingsData'
import { mapApiUser } from './utils/usersData'
import './App.css'

const LiveMapPage = lazy(() => import('./pages/LiveMapPage'))

function UserDetailRoute({ session, onNavigate, onLogout, setUsers }) {
  const { userId } = useParams()

  return (
    <UserDetailPage
      session={session}
      onNavigate={onNavigate}
      onLogout={onLogout}
      userId={userId}
      setUsers={setUsers}
    />
  )
}

function App() {
  const navigate = useNavigate()
  const [session, setSession] = useState(getAdminSession)
  const [usersPageAction, setUsersPageAction] = useState(null)
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(true)
  const [usersError, setUsersError] = useState('')
  const [drivers, setDrivers] = useState([])
  const [driversLoading, setDriversLoading] = useState(true)
  const [driversError, setDriversError] = useState('')
  const [cars, setCars] = useState([])
  const [carsLoading, setCarsLoading] = useState(true)
  const [carsError, setCarsError] = useState('')
  const [bookings, setBookings] = useState([])
  const [bookingsLoading, setBookingsLoading] = useState(true)
  const [bookingsError, setBookingsError] = useState('')

  useEffect(() => {
    function handleSessionExpired() {
      setUsersPageAction(null)
      setSession(null)
      navigate('/')
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
  }, [navigate])

  useEffect(() => {
    if (!session) return undefined

    let isMounted = true

    getAllUsers()
      .then((response) => {
        if (!Array.isArray(response)) {
          throw new Error('The users API returned an invalid response.')
        }

        const fetchedUsers = response.map(mapApiUser)
        if (isMounted) {
          setUsers(fetchedUsers)
          setUsersError('')
        }
      })
      .catch((error) => {
        if (isMounted) {
          setUsersError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })
      .finally(() => {
        if (isMounted) setUsersLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [session])

  useEffect(() => {
    if (!session) return undefined

    let isMounted = true

    getDrivers()
      .then((response) => {
        if (!Array.isArray(response)) {
          throw new Error('The drivers API returned an invalid response.')
        }

        const fetchedDrivers = response.map(mapApiDriver)
        if (isMounted) {
          setDrivers(fetchedDrivers)
          setDriversError('')
        }
      })
      .catch((error) => {
        if (isMounted) {
          setDriversError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })
      .finally(() => {
        if (isMounted) setDriversLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [session])

  useEffect(() => {
    if (!session) return undefined

    let isMounted = true

    getCars()
      .then((response) => {
        if (!Array.isArray(response)) {
          throw new Error('The cars API returned an invalid response.')
        }

        const fetchedCars = response.map(mapApiCar)
        if (isMounted) {
          setCars(fetchedCars)
          setCarsError('')
        }
      })
      .catch((error) => {
        if (isMounted) {
          setCarsError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })
      .finally(() => {
        if (isMounted) setCarsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [session])

  useEffect(() => {
    if (!session) return undefined

    let isMounted = true

    getBookings()
      .then((response) => {
        if (!Array.isArray(response)) {
          throw new Error('The bookings API returned an invalid response.')
        }

        const fetchedBookings = response.map(mapApiBooking)
        if (isMounted) {
          setBookings(fetchedBookings)
          setBookingsError('')
        }
      })
      .catch((error) => {
        if (isMounted) {
          setBookingsError(
            error instanceof Error ? error.message : 'An unexpected error occurred.'
          )
        }
      })
      .finally(() => {
        if (isMounted) setBookingsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [session])

  function handleLoginSuccess(loginResponse) {
    setSession(saveAdminSession(loginResponse))
  }

  if (!session) {
    return <AdminLoginPage onLoginSuccess={handleLoginSuccess} />
  }

  function handleNavigate(pageId, userId) {
    if (pageId === 'create-booking') {
      setUsersPageAction(null)
      navigate('/bookings')
    } else if (pageId === 'user-detail' && userId) {
      setUsersPageAction(null)
      navigate(`/users/${encodeURIComponent(userId)}`)
    } else if (pageId === 'edit-user' && userId) {
      setUsersPageAction({ type: 'edit', userId })
      navigate('/users')
    } else if (pageId === 'delete-user' && userId) {
      setUsersPageAction({ type: 'delete', userId })
      navigate('/users')
    } else {
      setUsersPageAction(null)
      if (pageId === 'dashboard') {
        navigate('/')
      } else if (['users', 'drivers', 'cars', 'bookings', 'tracking', 'licenses'].includes(pageId)) {
        navigate(`/${pageId}`)
      } else {
        navigate('/')
      }
    }
  }

  function handleLogout() {
    setUsersPageAction(null)
    clearAdminSession()
    setUsers([])
    setUsersLoading(true)
    setUsersError('')
    setDrivers([])
    setDriversLoading(true)
    setDriversError('')
    setCars([])
    setCarsLoading(true)
    setCarsError('')
    setBookings([])
    setBookingsLoading(true)
    setBookingsError('')
    setSession(null)
    navigate('/')
  }

  function clearUsersPageAction() {
    setUsersPageAction(null)
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <AdminDashboardPage
            session={session}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            bookings={bookings}
            bookingsLoading={bookingsLoading}
            bookingsError={bookingsError}
          />
        }
      />
      <Route
        path="/users"
        element={
          <UsersPage
            session={session}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            users={users}
            setUsers={setUsers}
            setUsersError={setUsersError}
            usersLoading={usersLoading}
            usersError={usersError}
            initialAction={usersPageAction}
            onActionHandled={clearUsersPageAction}
          />
        }
      />
      <Route
        path="/users/:userId"
        element={
          <UserDetailRoute
            session={session}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            setUsers={setUsers}
          />
        }
      />
      <Route
        path="/drivers"
        element={
          <DriversPage
            session={session}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            drivers={drivers}
            setDrivers={setDrivers}
            driversLoading={driversLoading}
            driversError={driversError}
            setDriversError={setDriversError}
          />
        }
      />
      <Route
        path="/cars"
        element={
          <CarsPage
            session={session}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            cars={cars}
            setCars={setCars}
            carsLoading={carsLoading}
            carsError={carsError}
            setCarsError={setCarsError}
          />
        }
      />
      <Route
        path="/bookings/*"
        element={
          <BookingsPage
            session={session}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
          />
        }
      />
      <Route
        path="/tracking"
        element={
          <Suspense
            fallback={(
              <AdminLayout
                session={session}
                activeItem="tracking"
                currentPage="Live map"
                onNavigate={handleNavigate}
                onLogout={handleLogout}
              >
                <p className="app-page-loading" role="status">Loading live map…</p>
              </AdminLayout>
            )}
          >
            <LiveMapPage
              session={session}
              onNavigate={handleNavigate}
              onLogout={handleLogout}
              onOpenBooking={(bookingCode) => {
                if (bookingCode) navigate(`/bookings/${encodeURIComponent(bookingCode)}`)
              }}
            />
          </Suspense>
        }
      />
      <Route
        path="/licenses"
        element={
          <LicensesPage
            session={session}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            drivers={drivers}
            setDrivers={setDrivers}
            driversLoading={driversLoading}
            driversError={driversError}
            setDriversError={setDriversError}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
