import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import AdminLayout from '../components/AdminLayout'
import { getTracking, getTrackingForBooking } from '../api/trackingService'
import { formatDateTime } from '../utils/bookingsData'
import './LiveMapPage.css'

const POLL_INTERVAL_MS = 4000
const DEFAULT_CENTER = [-6.2088, 106.8456]
const DEFAULT_ZOOM = 12
// const FALLBACK_LABEL = 'Track Route'
const ROUTE_COLORS = ['#2563eb', '#db2777', '#059669', '#d97706', '#7c3aed', '#0891b2']

const CAR_ICON_SVG = `
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11h1a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-1a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h1zm2.1 0h9.8l-1-3H8.1l-1 3zM7 17.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zm10 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z"/>
  </svg>
`

function clampPercent(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.min(100, Math.max(0, number * 100))
}

function getVehicleColor(bookingId) {
  const value = String(bookingId ?? '')
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0
  }
  return ROUTE_COLORS[Math.abs(hash) % ROUTE_COLORS.length]
}

function buildMarkerIcon(vehicle, isSelected, color) {
  const heading = Number.isFinite(Number(vehicle.headingDeg)) ? Number(vehicle.headingDeg) : 0
  const root = document.createElement('div')
  root.className = `live-map__pin${isSelected ? ' live-map__pin--selected' : ''}`
  root.style.setProperty('--vehicle-color', color)

  const car = document.createElement('span')
  car.className = 'live-map__pin-car'
  car.style.transform = `rotate(${heading}deg)`
  car.innerHTML = CAR_ICON_SVG

  const label = document.createElement('span')
  label.className = 'live-map__pin-label'
  label.textContent = vehicle.bookingCode ?? ''

  root.append(car, label)

  return L.divIcon({
    className: 'live-map__pin-icon',
    html: root,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function LiveMapPage({ session, onNavigate, onLogout, onOpenBooking }) {
  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const routeLayerRef = useRef(null)
  const markerLayerRef = useRef(null)

  const [tracking, setTracking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedId, setSelectedId] = useState(null)
  const [selectedDetail, setSelectedDetail] = useState(null)

  useEffect(() => {
    const container = mapContainerRef.current
    if (!container) return undefined

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      attributionControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)

    routeLayerRef.current = L.layerGroup().addTo(map)
    markerLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      routeLayerRef.current = null
      markerLayerRef.current = null
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    let timer = null

    async function load(showSpinner) {
      if (showSpinner) setLoading(true)
      try {
        const response = await getTracking()
        if (cancelled) return
        setTracking(response)
        setError('')
        setLastUpdated(new Date())
      } catch (loadError) {
        if (cancelled) return
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load the live tracking data.'
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load(true)

    timer = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return
      load(false)
    }, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      if (timer) window.clearInterval(timer)
    }
  }, [reloadKey])

  const vehicles = useMemo(
    () => (Array.isArray(tracking?.vehicles) ? tracking.vehicles : []),
    [tracking]
  )

  useEffect(() => {
    const layer = routeLayerRef.current
    if (!layer) return

    layer.clearLayers()

    vehicles.forEach((vehicle) => {
      const points = Array.isArray(vehicle?.route) ? vehicle.route : []
      const latLngs = points
        .filter((point) => Number.isFinite(Number(point?.lat)) && Number.isFinite(Number(point?.lng)))
        .map((point) => [Number(point.lat), Number(point.lng)])

      if (!latLngs.length) return

      const firstPoint = latLngs[0]
      const lastPoint = latLngs[latLngs.length - 1]
      const isClosed = firstPoint[0] === lastPoint[0] && firstPoint[1] === lastPoint[1]
      const closedRoute = latLngs.length > 2 && !isClosed ? [...latLngs, firstPoint] : latLngs
      const color = getVehicleColor(vehicle.bookingId)

      L.polyline(closedRoute, {
        color,
        weight: 4,
        opacity: 0.65,
        lineCap: 'round',
      }).addTo(layer)

      L.circleMarker(firstPoint, {
        radius: 5,
        color,
        weight: 2,
        fillColor: '#ffffff',
        fillOpacity: 1,
      }).addTo(layer)
    })
  }, [vehicles])

  useEffect(() => {
    const layer = markerLayerRef.current
    if (!layer) return

    layer.clearLayers()

    vehicles.forEach((vehicle) => {
      const position = vehicle?.position
      if (!position || !Number.isFinite(Number(position.lat)) || !Number.isFinite(Number(position.lng))) {
        return
      }

      const marker = L.marker([Number(position.lat), Number(position.lng)], {
        icon: buildMarkerIcon(
          vehicle,
          vehicle.bookingId === selectedId,
          getVehicleColor(vehicle.bookingId)
        ),
        title: `${vehicle.bookingCode} · ${vehicle.car?.brand ?? ''} ${vehicle.car?.model ?? ''}`.trim(),
        riseOnHover: true,
        zIndexOffset: vehicle.bookingId === selectedId ? 500 : 0,
      })

      marker.on('click', () => setSelectedId(vehicle.bookingId))
      marker.addTo(layer)
    })
  }, [vehicles, selectedId])

  useEffect(() => {
    if (selectedId === null) return undefined

    let cancelled = false

    getTrackingForBooking(selectedId)
      .then((detail) => {
        if (!cancelled) setSelectedDetail(detail)
      })
      .catch(() => {
        // The list already carries a usable snapshot; a failed detail refresh is not fatal.
      })

    return () => {
      cancelled = true
    }
  }, [selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!map || selectedId === null) return
    const vehicle = vehicles.find((item) => item.bookingId === selectedId)
    if (!vehicle?.position) return
    map.panTo([Number(vehicle.position.lat), Number(vehicle.position.lng)], { animate: true })
    // Only re-centre when the operator picks a vehicle, not on every poll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  const selectedVehicle = (
    selectedDetail && selectedDetail.bookingId === selectedId
      ? selectedDetail
      : vehicles.find((item) => item.bookingId === selectedId) ?? null
  )
  // const label = tracking?.label || FALLBACK_LABEL

  function handleRefresh() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <AdminLayout
      session={session}
      activeItem="tracking"
      currentPage="Live map"
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <div className="live-map-page">
        <header className="live-map-heading">
          <div className="live-map-heading__text">
            <h1 className="live-map-heading__title">Live map</h1>
            <p className="live-map-heading__subtitle">
              Follow every rental that is currently out with a customer.
            </p>
          </div>
          <div className="live-map-heading__actions">
            {/* <span className="live-map-label" title={tracking?.simulated ? 'Vehicle positions are simulated' : undefined}>
              {label}
            </span> */}
            <button
              type="button"
              className="live-map__refresh"
              onClick={handleRefresh}
              disabled={loading}
            >
              {loading ? 'Refreshing…' : 'Refresh'}
            </button>
          </div>
        </header>

        {error ? (
          <div className="live-map__error" role="alert">
            <span>{error}</span>
            <button type="button" className="live-map__error-retry" onClick={handleRefresh}>
              Try again
            </button>
          </div>
        ) : null}

        <div className="live-map-layout">
          <section className="live-map__map-card" aria-label="Simulated tracking map">
            <div
              ref={mapContainerRef}
              className="live-map__canvas"
              role="application"
              aria-label="Map of vehicles currently in progress"
            />
            {loading && !tracking ? (
              <p className="live-map__map-status" role="status">Loading live positions…</p>
            ) : null}
            {!loading && !error && vehicles.length === 0 ? (
              <p className="live-map__map-status live-map__map-status--quiet" role="status">
                No rentals are on the road right now.
              </p>
            ) : null}
          </section>

          <aside className="live-map__panel" aria-label="Vehicles in progress">
            <header className="live-map__panel-header">
              <h2 className="live-map__panel-title">Vehicles in progress</h2>
              <span className="live-map__panel-count">{vehicles.length}</span>
            </header>

            {loading && !tracking ? (
              <p className="live-map__panel-empty">Loading vehicles…</p>
            ) : vehicles.length === 0 ? (
              <p className="live-map__panel-empty">
                Nothing is out for delivery right now. Start a pickup to see the car here.
              </p>
            ) : (
              <ul className="live-map__vehicle-list">
                {vehicles.map((vehicle) => {
                  const percent = clampPercent(vehicle.progress)
                  const isSelected = vehicle.bookingId === selectedId

                  return (
                    <li key={vehicle.bookingId}>
                      <button
                        type="button"
                        className={`live-map__vehicle${isSelected ? ' live-map__vehicle--selected' : ''}`}
                        onClick={() => setSelectedId(vehicle.bookingId)}
                        aria-pressed={isSelected}
                      >
                        <span className="live-map__vehicle-top">
                          <span className="live-map__vehicle-code">{vehicle.bookingCode}</span>
                          <span className="live-map__vehicle-pct">{Math.round(percent)}%</span>
                        </span>
                        <span className="live-map__vehicle-car">
                          {vehicle.car?.brand} {vehicle.car?.model}
                        </span>
                        {vehicle.routeName ? (
                          <span className="live-map__vehicle-route">{vehicle.routeName}</span>
                        ) : null}
                        <span className="live-map__vehicle-plate">{vehicle.car?.licensePlate}</span>
                        <span className="live-map__vehicle-progress" aria-hidden="true">
                          <span style={{ width: `${percent}%` }} />
                        </span>
                        <span className="live-map__vehicle-meta">
                          {vehicle.driverName ? `Driver: ${vehicle.driverName}` : 'Self-drive'}
                          {' · '}
                          {formatDateTime(vehicle.at)}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            {selectedVehicle ? (
              <section className="live-map__detail" aria-labelledby="live-map-detail-title">
                <h3 className="live-map__detail-title" id="live-map-detail-title">
                  {selectedVehicle.bookingCode}
                </h3>
                <dl className="live-map__detail-list">
                  <div>
                    <dt>Status</dt>
                    <dd>{selectedVehicle.active === false ? 'Returned' : 'Out with customer'}</dd>
                  </div>
                  <div>
                    <dt>Picked up</dt>
                    <dd>{formatDateTime(selectedVehicle.pickedUpAt)}</dd>
                  </div>
                  <div>
                    <dt>Last position</dt>
                    <dd>{formatDateTime(selectedVehicle.at)}</dd>
                  </div>
                  {selectedVehicle.routeName ? (
                    <div>
                      <dt>Route</dt>
                      <dd>{selectedVehicle.routeName}</dd>
                    </div>
                  ) : null}
                  {selectedVehicle.returnedAt ? (
                    <div>
                      <dt>Returned</dt>
                      <dd>{formatDateTime(selectedVehicle.returnedAt)}</dd>
                    </div>
                  ) : null}
                </dl>
                {onOpenBooking ? (
                  <button
                    type="button"
                    className="live-map__detail-link"
                    onClick={() => onOpenBooking(selectedVehicle.bookingCode)}
                  >
                    Open booking →
                  </button>
                ) : null}
              </section>
            ) : null}

            {lastUpdated ? (
              <p className="live-map__updated">Updated {formatDateTime(lastUpdated.toISOString())}</p>
            ) : null}
          </aside>
        </div>
      </div>
    </AdminLayout>
  )
}

export default LiveMapPage
