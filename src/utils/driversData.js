export const DRIVER_AVAILABILITY = {
  AVAILABLE: 'available',
  ON_TRIP: 'on_trip',
  OFF_DUTY: 'off_duty',
}

export const DRIVERS_HEADING = {
  title: 'Drivers',
  subtitle: 'Manage driver profiles and availability.',
}

export const DRIVERS_FILTER_OPTIONS = [
  { value: 'all', label: 'All availability' },
  { value: DRIVER_AVAILABILITY.AVAILABLE, label: 'Available' },
  { value: DRIVER_AVAILABILITY.ON_TRIP, label: 'On trip' },
  { value: DRIVER_AVAILABILITY.OFF_DUTY, label: 'Off duty' },
]

export function mapApiDriver(driver) {
  const id = driver.id ?? driver.driverId
  if (id === undefined || id === null) {
    throw new Error('The drivers API returned a driver without an ID.')
  }

  const license = driver.license ?? driver.drivingLicense ?? {}
  const status = driver.status ?? driver.availability ?? 'unknown'
  const availability = String(status).toLowerCase()

  return {
    id: String(id),
    fullName: driver.name ?? driver.fullName ?? '',
    phone: driver.phoneNumber ?? driver.phone ?? '',
    username: driver.username ?? '',
    availability,
    addedOn: driver.addedOn ?? driver.createdAt ?? '—',
    photoName: driver.photoName ?? '',
    photoDataUrl: driver.photoUrl ?? driver.photoDataUrl ?? '',
    nextBooking: driver.nextBooking ?? 'No upcoming booking',
    assignedCar: driver.assignedCar ?? 'Not assigned',
    licenseNumber: license.number ?? license.licenseNumber ?? driver.licenseNumber ?? driver.license_number ?? '',
    licenseCountry: license.issuingCountry ?? license.country ?? driver.issuingCountry ?? driver.licenseCountry ?? driver.issuing_country ?? '',
    licenseIssueDate: license.issueDate ?? driver.issueDate ?? driver.licenseIssueDate ?? driver.issue_date ?? '',
    licenseExpiryDate: license.expiryDate ?? driver.expiryDate ?? driver.licenseExpiryDate ?? driver.expiry_date ?? '',
    licensePhotoName: license.photoName ?? driver.licensePhotoName ?? '',
    licensePhotoDataUrl: license.photoUrl ?? license.photoDataUrl ?? driver.licensePhotoDataUrl ?? '',
  }
}

export function getDriverMetrics(drivers) {
  const countByAvailability = (availability) =>
    drivers.filter((driver) => driver.availability === availability).length

  return [
    {
      id: 'total',
      label: 'Total drivers',
      value: drivers.length,
      caption: 'Registered drivers',
    },
    {
      id: 'available',
      label: 'Available',
      value: countByAvailability(DRIVER_AVAILABILITY.AVAILABLE),
      caption: 'Ready for assignment',
    },
    {
      id: 'on-trip',
      label: 'On trip',
      value: countByAvailability(DRIVER_AVAILABILITY.ON_TRIP),
      caption: 'Currently on a trip',
    },
  ]
}

export function getPaginatedDrivers({
  drivers = [],
  page = 1,
  pageSize = 7,
  search = '',
  availability = 'all',
}) {
  const query = search.trim().toLowerCase()
  let filtered = drivers

  if (query) {
    filtered = filtered.filter((driver) =>
      [driver.fullName, driver.phone, driver.id, driver.availability]
        .some((value) => value.toLowerCase().includes(query))
    )
  }

  if (availability !== 'all') {
    filtered = filtered.filter((driver) => driver.availability === availability)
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
    currentPage: safePage,
    pageSize,
    showingStart: total === 0 ? 0 : start + 1,
    showingEnd: Math.min(end, total),
  }
}
