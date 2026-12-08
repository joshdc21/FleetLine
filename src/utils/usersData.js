export const USER_STATUS = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
}

export const USERS_HEADING = {
  title: 'Users',
  subtitle: 'Manage customer profiles and account access.',
}

export const USERS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function mapApiUser(user) {
  const id = user.id ?? user.userId
  if (id === undefined || id === null) {
    throw new Error('The users API returned a user without an ID.')
  }

  const rawStatus = user.status ?? (
    user.isActive === false || user.is_active === false ? 'inactive' : 'active'
  )
  const normalizedStatus = String(rawStatus).toLowerCase()
  const license = user.drivingLicense
  const licenseObject = license && typeof license === 'object' ? license : null

  return {
    id: String(id),
    fullName: user.name ?? user.fullName ?? '',
    email: user.email ?? '',
    phone: user.phoneNumber ?? user.phone ?? '',
    status: normalizedStatus === 'active' ? USER_STATUS.ACTIVE
      : normalizedStatus === 'inactive' ? USER_STATUS.INACTIVE
        : String(rawStatus),
    isActive: normalizedStatus === 'active',
    hasPassword: Boolean(user.hasPassword),
    googleLinked: Boolean(user.googleLinked),
    createdAt: user.createdAt ?? null,
    updatedAt: user.updatedAt ?? null,
    identityDocuments: Array.isArray(user.identityDocuments) ? user.identityDocuments : [],
    drivingLicenseObject: licenseObject,
    drivingLicense: typeof license === 'string'
      ? license
      : licenseObject?.number ?? '—',
    bookings: user.bookings && typeof user.bookings === 'object'
      ? {
          total: Number(user.bookings.total) || 0,
          active: Number(user.bookings.active) || 0,
        }
      : null,
    memberSince: user.memberSince ?? user.createdAt ?? '—',
    totalBookings: user.bookings?.total ?? user.totalBookings ?? 0,
  }
}

export function getUserMetrics(users) {
  const activeCount = users.filter((user) => user.status === USER_STATUS.ACTIVE).length
  const inactiveCount = users.filter((user) => user.status === USER_STATUS.INACTIVE).length

  return [
    { id: 'total', label: 'Total customers', value: users.length, caption: 'All customer accounts' },
    { id: 'active', label: 'Active', value: activeCount, caption: 'Ready to book' },
    { id: 'inactive', label: 'Inactive', value: inactiveCount, caption: 'Account access disabled' },
  ]
}

export function getPaginatedUsers({ users = [], page = 1, pageSize = 7, search = '', status = 'all' }) {
  let filtered = users

  if (search) {
    const s = search.toLowerCase()
    filtered = filtered.filter(
      (u) =>
        String(u.fullName).toLowerCase().includes(s) ||
        String(u.email).toLowerCase().includes(s) ||
        String(u.phone).includes(s) ||
        String(u.id).toLowerCase().includes(s)
    )
  }

  if (status !== 'all') {
    const targetStatus = status === 'active' ? USER_STATUS.ACTIVE : USER_STATUS.INACTIVE
    filtered = filtered.filter((u) => u.status === targetStatus)
  }

  const total = filtered.length
  const totalPages = Math.ceil(total / pageSize) || 1
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  const end = start + pageSize
  const items = filtered.slice(start, end)

  return {
    items,
    total,
    totalPages,
    currentPage: safePage,
    pageSize,
    showingStart: total === 0 ? 0 : start + 1,
    showingEnd: Math.min(end, total),
  }
}