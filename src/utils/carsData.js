export const CAR_AVAILABILITY = {
  AVAILABLE: 'Available',
  BOOKED: 'Booked',
  UNAVAILABLE: 'Unavailable',
}

export const CARS_HEADING = {
  title: 'Cars',
  subtitle: 'Keep your fleet organized and ready to rent.',
}

export const CAR_FUEL_TYPES = ['Diesel', 'Petrol', 'Electric', 'Hybrid']
export const CAR_TRANSMISSIONS = ['Manual', 'Automatic']
export const CAR_SIZES = ['Compact', 'Sedan', 'SUV', 'MPV', 'Van']

function matchOption(value, options) {
  const normalizedValue = String(value ?? '')
  return options.find(
    (option) => option.toLowerCase() === normalizedValue.toLowerCase()
  ) ?? normalizedValue
}

export function mapApiCar(car) {
  const id = car.id ?? car.carId
  const licensePlate = car.licensePlate ?? car.plateNumber
  const rawIsActive = car.is_active ?? car.isActive
  if (!licensePlate) {
    throw new Error('The cars API returned a car without a license plate.')
  }

  return {
    id: id == null ? undefined : String(id),
    brand: car.brand ?? '',
    carModel: car.carModel ?? car.model ?? '',
    year: car.year ?? '',
    licensePlate: String(licensePlate),
    color: car.color ?? '',
    size: matchOption(car.size, CAR_SIZES),
    seats: car.seats ?? '',
    transmission: matchOption(car.transmission, CAR_TRANSMISSIONS),
    fuelType: matchOption(car.fuelType, CAR_FUEL_TYPES),
    is_active: rawIsActive == null
      ? true
      : typeof rawIsActive === 'string'
        ? rawIsActive.toLowerCase() === 'true'
        : rawIsActive === true || rawIsActive === 1,
    availability: matchOption(
      car.availability ?? car.status ?? 'Unknown',
      Object.values(CAR_AVAILABILITY)
    ),
    dailyPrice: car.dailyPrice ?? '',
    depositAmount: car.depositAmount ?? '',
    addedOn: car.addedOn ?? car.createdAt ?? '—',
    photoName: car.photoName ?? '',
    photoDataUrl: car.photoUrl ?? car.photoDataUrl ?? '',
    upcomingBooking: car.upcomingBooking ?? '',
    rentalDates: car.rentalDates ?? '',
  }
}

export function getCarMetrics(cars) {
  const availableCarsCount = cars.filter((car) => car.is_active === true).length
  const count = (availability) =>
    cars.filter((car) => car.availability === availability).length

  return [
    { id: 'total', label: 'Total cars', value: cars.length, caption: 'Cars in your fleet' },
    { id: 'available', label: 'Available', value: availableCarsCount, caption: 'Ready to rent' },
    { id: 'booked', label: 'Booked', value: count(CAR_AVAILABILITY.BOOKED), caption: 'Assigned to active rentals' },
  ]
}

export function getPaginatedCars({
  cars = [],
  page = 1,
  pageSize = 7,
  search = '',
  transmission = 'all',
  fuelType = 'all',
  size = 'all',
}) {
  const query = search.trim().toLowerCase()
  let filtered = cars

  if (query) {
    filtered = filtered.filter((car) =>
      [car.brand, car.carModel, car.licensePlate, car.color, car.fuelType, car.transmission, car.size, car.availability]
        .some((value) => String(value ?? '').toLowerCase().includes(query))
    )
  }
  if (transmission !== 'all') {
    filtered = filtered.filter((car) => car.transmission === transmission)
  }
  if (fuelType !== 'all') filtered = filtered.filter((car) => car.fuelType === fuelType)
  if (size !== 'all') filtered = filtered.filter((car) => car.size === size)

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
