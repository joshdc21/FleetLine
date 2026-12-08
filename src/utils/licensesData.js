export const LICENSE_HEADING = {
  title: 'Driving licenses',
  subtitle: 'Manage customer licenses and monitor expiry dates.',
}

export const LICENSE_COUNTRIES = ['India', 'United States', 'United Kingdom', 'Canada', 'Australia']

export const LICENSE_STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Valid', label: 'Valid' },
  { value: 'Expired', label: 'Expired' },
]

export function getDriverLicenses(drivers = []) {
  return drivers
    .filter((driver) => driver.licenseNumber)
    .map((driver) => ({
      driverId: driver.id,
      owner: driver.fullName,
      licenseNumber: String(driver.licenseNumber),
      country: driver.licenseCountry,
      issueDate: driver.licenseIssueDate,
      expiryDate: driver.licenseExpiryDate,
      photoName: driver.licensePhotoName ?? '',
      photoDataUrl: driver.licensePhotoDataUrl ?? '',
    }))
}

export function getLicenseStatus(license, today = new Date()) {
  const expiry = parseLicenseDate(license.expiryDate)
  if (!expiry) return 'Unknown'
  const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return expiry < currentDate ? 'Expired' : 'Valid'
}

function parseLicenseDate(value) {
  if (!value) return null
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  // The API may return either "YYYY-MM-DD" or a full ISO timestamp.
  // Take the calendar date as written so timezone offsets cannot shift the day.
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/)
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value)

  return Number.isNaN(date.getTime()) ? null : date
}

export function formatLicenseDate(date) {
  const parsed = parseLicenseDate(date)
  if (!parsed) return '—'
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed)
}

export function getLicenseMetrics(licenses) {
  const valid = licenses.filter((license) => getLicenseStatus(license) === 'Valid').length
  const expired = licenses.filter((license) => getLicenseStatus(license) === 'Expired').length
  return [
    { id: 'total', label: 'Total licenses', value: licenses.length, caption: 'Uploaded driving licenses' },
    { id: 'valid', label: 'Valid', value: valid, caption: 'Within their validity period' },
    { id: 'expired', label: 'Expired', value: expired, caption: 'Update required before rental' },
  ]
}

export function getPaginatedLicenses({
  licenses = [],
  page = 1,
  pageSize = 7,
  search = '',
  status = 'all',
  country = 'all',
}) {
  const query = search.trim().toLowerCase()
  let filtered = licenses

  if (query) {
    filtered = filtered.filter((license) =>
      [license.owner, license.licenseNumber, license.country, getLicenseStatus(license)]
        .some((value) => value.toLowerCase().includes(query))
    )
  }
  if (status !== 'all') filtered = filtered.filter((license) => getLicenseStatus(license) === status)
  if (country !== 'all') filtered = filtered.filter((license) => license.country === country)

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
