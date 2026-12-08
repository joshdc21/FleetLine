const ADMIN_SESSION_KEY = 'fleetline.adminSession'

function getExpirationTime(expiresIn) {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0) {
    return Date.now() + expiresIn * 1000
  }

  if (typeof expiresIn !== 'string') return null

  const match = expiresIn.match(/^(\d+)(s|m|h|d)$/i)
  if (!match) return null

  const amount = Number(match[1])
  const unitMilliseconds = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  }

  return Date.now() + amount * unitMilliseconds[match[2].toLowerCase()]
}

export function saveAdminSession(session) {
  if (
    !session ||
    typeof session.accessToken !== 'string' ||
    !session.accessToken ||
    !session.admin ||
    typeof session.admin !== 'object'
  ) {
    throw new Error('The login API response is missing the access token or admin details.')
  }

  const savedSession = {
    ...session,
    expiresAt: getExpirationTime(session.expiresIn),
  }

  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(savedSession))
  return savedSession
}

export function getAdminSession() {
  const savedValue = localStorage.getItem(ADMIN_SESSION_KEY)
  if (!savedValue) return null

  let session
  try {
    session = JSON.parse(savedValue)
  } catch {
    localStorage.removeItem(ADMIN_SESSION_KEY)
    return null
  }

  if (
    !session ||
    typeof session.accessToken !== 'string' ||
    !session.accessToken ||
    !session.admin ||
    typeof session.admin !== 'object' ||
    (typeof session.expiresAt === 'number' && session.expiresAt <= Date.now())
  ) {
    localStorage.removeItem(ADMIN_SESSION_KEY)
    return null
  }

  return session
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_SESSION_KEY)
}
