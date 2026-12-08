import { useState } from 'react'
import { createCar, deleteCar, getCars, patchCar } from '../api/carService'
import AdminLayout from '../components/AdminLayout'
import CarForm from '../components/CarForm'
import CarDetail from '../components/carDetail'
import CarsTable from '../components/CarsTable'
import DeleteCarDialog from '../components/DeleteCarDialog'
import MetricCard from '../components/MetricCard'
import {
  CAR_FUEL_TYPES,
  CAR_SIZES,
  CAR_TRANSMISSIONS,
  CARS_HEADING,
  getCarMetrics,
  mapApiCar,
  getPaginatedCars,
} from '../utils/carsData'
import './carsPage.css'

const PAGE_SIZE = 7

function CarsPage({
  session,
  onNavigate,
  onLogout,
  cars,
  setCars,
  carsLoading,
  carsError,
  setCarsError,
}) {
  const [search, setSearch] = useState('')
  const [transmissionFilter, setTransmissionFilter] = useState('all')
  const [fuelTypeFilter, setFuelTypeFilter] = useState('all')
  const [sizeFilter, setSizeFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [editingCar, setEditingCar] = useState(null)
  const [deletingCar, setDeletingCar] = useState(null)
  const [selectedCarPlate, setSelectedCarPlate] = useState(null)

  const { items, total, totalPages, showingStart, showingEnd } = getPaginatedCars({
    cars,
    page,
    pageSize: PAGE_SIZE,
    search,
    transmission: transmissionFilter,
    fuelType: fuelTypeFilter,
    size: sizeFilter,
  })
  const metrics = getCarMetrics(cars)
  const selectedCar = cars.find((car) => car.licensePlate === selectedCarPlate)
  const isFormOpen = isAddOpen || Boolean(editingCar)
  const canShowCarList = !carsLoading && (!carsError || cars.length > 0)

  function resetToFirstPage() {
    setPage(1)
  }

  async function handleAddCar(formData) {
    await createCar({
      size: formData.size,
      fuelType: formData.fuelType,
      transmission: formData.transmission,
      photo: formData.photoFile,
      brand: formData.brand,
      model: formData.carModel,
      year: formData.year,
      licensePlate: formData.licensePlate,
      color: formData.color,
      seats: formData.seats,
      dailyPrice: formData.dailyPrice,
      depositAmount: formData.depositAmount,
    })

    try {
      const response = await getCars()
      if (!Array.isArray(response)) {
        throw new Error('The cars API returned an invalid response.')
      }
      setCars(response.map(mapApiCar))
      setCarsError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setCarsError(`Car was created, but the list could not be refreshed: ${message}`)
    }

    setSearch('')
    setTransmissionFilter('all')
    setFuelTypeFilter('all')
    setSizeFilter('all')
    setPage(1)
    setIsAddOpen(false)
  }

  async function handleEditCar(formData) {
    if (!editingCar.id) {
      throw new Error('Cannot update this car because its API ID is missing.')
    }

    const previousPlate = editingCar.licensePlate
    await patchCar(editingCar.id, {
      brand: formData.brand,
      model: formData.carModel,
      year: formData.year,
      licensePlate: formData.licensePlate,
      color: formData.color,
      size: formData.size.toLowerCase(),
      seats: formData.seats,
      transmission: formData.transmission.toLowerCase(),
      fuelType: formData.fuelType.toLowerCase(),
      dailyPrice: formData.dailyPrice,
      depositAmount: formData.depositAmount,
      photo: formData.photoFile,
    })

    try {
      const response = await getCars()
      if (!Array.isArray(response)) {
        throw new Error('The cars API returned an invalid response.')
      }
      setCars(response.map(mapApiCar))
      setCarsError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setCarsError(`Car was updated, but the list could not be refreshed: ${message}`)
    }

    if (selectedCarPlate === previousPlate) setSelectedCarPlate(formData.licensePlate)
    setEditingCar(null)
  }

  function closeCarForm() {
    setIsAddOpen(false)
    setEditingCar(null)
  }

  async function handleDeleteCar() {
    if (!deletingCar) return
    if (deletingCar.id == null) {
      throw new Error('Cannot delete this car because its API ID is missing.')
    }

    const plate = deletingCar.licensePlate
    await deleteCar(deletingCar.id)

    setCars((current) => current.filter((car) => car.licensePlate !== plate))
    setPage((current) => Math.min(current, Math.max(1, Math.ceil((cars.length - 1) / PAGE_SIZE))))
    if (selectedCarPlate === plate) setSelectedCarPlate(null)
    setDeletingCar(null)

    try {
      const response = await getCars()
      if (!Array.isArray(response)) {
        throw new Error('The cars API returned an invalid response.')
      }
      setCars(response.map(mapApiCar))
      setCarsError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setCarsError(`Car was deleted, but the list could not be refreshed: ${message}`)
    }
  }

  async function handleHideCar() {
    if (!deletingCar) return
    if (deletingCar.id == null) {
      throw new Error('Cannot hide this car because its API ID is missing.')
    }

    const plate = deletingCar.licensePlate
    await patchCar(deletingCar.id, { isActive: false })

    setCars((current) => current.map((car) => (
      car.licensePlate === plate ? { ...car, is_active: false } : car
    )))
    setDeletingCar(null)

    try {
      const response = await getCars()
      if (!Array.isArray(response)) {
        throw new Error('The cars API returned an invalid response.')
      }
      setCars(response.map(mapApiCar))
      setCarsError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setCarsError(`Car was hidden, but the list could not be refreshed: ${message}`)
    }
  }

  return (
    <AdminLayout
      session={session}
      activeItem="cars"
      currentPage={selectedCar?.carModel ?? 'Cars'}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      {isFormOpen ? (
        <CarForm
          car={editingCar}
          cars={cars}
          onSubmit={editingCar ? handleEditCar : handleAddCar}
          onCancel={closeCarForm}
        />
      ) : selectedCar ? (
        <CarDetail
          car={selectedCar}
          onBack={() => setSelectedCarPlate(null)}
          onEdit={() => setEditingCar(selectedCar)}
          onDelete={() => setDeletingCar(selectedCar)}
        />
      ) : (
        <>
          <header className="cars-heading">
            <div className="cars-heading__text">
              <h1 className="cars-heading__title">{CARS_HEADING.title}</h1>
              <p className="cars-heading__subtitle">{CARS_HEADING.subtitle}</p>
            </div>
            <button type="button" className="cars-heading__action" onClick={() => setIsAddOpen(true)} disabled={carsLoading}>
              + Add car
            </button>
          </header>

          {carsLoading ? <p role="status">Loading cars…</p> : null}
          {carsError ? <p role="alert">Unable to load cars: {carsError}</p> : null}

          {canShowCarList ? <section className="cars-metrics" aria-label="Car metrics">
            {metrics.map((metric) => (
              <MetricCard key={metric.id} label={metric.label} value={metric.value} caption={metric.caption} />
            ))}
          </section> : null}

          {canShowCarList ? <section className="cars-toolbar" aria-label="Search and filters">
            <div className="cars-toolbar__search">
              <svg className="cars-toolbar__search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                className="cars-toolbar__search-input"
                placeholder="Search cars…"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  resetToFirstPage()
                }}
                aria-label="Search cars"
              />
            </div>
            <select
              className="cars-toolbar__filter"
              value={transmissionFilter}
              onChange={(event) => {
                setTransmissionFilter(event.target.value)
                resetToFirstPage()
              }}
            >
              <option value="all">All fuel types</option>
              {CAR_FUEL_TYPES.map((fuelType) => <option key={fuelType} value={fuelType}>{fuelType}</option>)}
            </select>
            <select
              className="cars-toolbar__filter"
              value={sizeFilter}
              onChange={(event) => {
                setSizeFilter(event.target.value)
                resetToFirstPage()
              }}
              aria-label="Filter by size"
            >
              <option value="all">All sizes</option>
              {CAR_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </section> : null}

          {canShowCarList ? <CarsTable
            cars={items}
            onView={(car) => setSelectedCarPlate(car.licensePlate)}
            onEdit={setEditingCar}
            onDelete={setDeletingCar}
          /> : null}

          {canShowCarList ? <nav className="cars-pagination" aria-label="Pagination">
            <p className="cars-pagination__info">Showing {showingStart}–{showingEnd} of {total} records</p>
            <div className="cars-pagination__controls">
              <button
                type="button"
                className="cars-pagination__btn"
                disabled={page === 1}
                onClick={() => setPage((current) => current - 1)}
                aria-label="Previous page"
              >‹ Previous</button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  className={`cars-pagination__page${pageNumber === page ? ' cars-pagination__page--active' : ''}`}
                  onClick={() => setPage(pageNumber)}
                  aria-label={`Page ${pageNumber}`}
                  aria-current={pageNumber === page ? 'page' : undefined}
                >{pageNumber}</button>
              ))}
              <button
                type="button"
                className="cars-pagination__btn"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                aria-label="Next page"
              >Next ›</button>
            </div>
          </nav> : null}
        </>
      )}

      {deletingCar ? (
        <DeleteCarDialog car={deletingCar} onConfirm={handleDeleteCar} onSoftDelete={handleHideCar} onCancel={() => setDeletingCar(null)} />
      ) : null}
    </AdminLayout>
  )
}

export default CarsPage
