import { clearAdminSession, getAdminSession } from './adminSession'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'https://api.fleetline-sgu.duckdns.org'

export const SESSION_EXPIRED_EVENT = 'fleetline:session-expired'

function notifySessionExpired() {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
}

export class ApiError extends Error {
  constructor(message, status = null, code = 'API_ERROR', details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export async function apiRequest(
  path,
  { method = 'GET', body, authenticated = false, headers = {} } = {},
) {
  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  }

  const isFormData = body instanceof FormData

  if (body !== undefined && !isFormData) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  if (authenticated) {
    const session = getAdminSession()

    if (!session) {
      notifySessionExpired()
      throw new ApiError('Your session has expired. Please sign in again.', 401, 'UNAUTHENTICATED')
    }

    requestHeaders.Authorization = `${session.tokenType || 'Bearer'} ${session.accessToken}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      'Unable to reach the API. Check your connection or the API CORS settings.',
      null,
      'NETWORK_ERROR',
    )
  }

  const responseText = await response.text()
  let responseData = null

  if (responseText) {
    try {
      responseData = JSON.parse(responseText)
    } catch {
      if (response.ok) {
        throw new ApiError('The API returned an invalid JSON response.', response.status, 'INVALID_RESPONSE')
      }
    }
  }

  if (!response.ok) {
    if (response.status === 401 && authenticated) {
      clearAdminSession()
      notifySessionExpired()
    }

    const fallbackMessage = `API request failed (HTTP ${response.status}).`
    const message = typeof responseData?.message === 'string'
      ? responseData.message
      : Array.isArray(responseData?.message)
        ? responseData.message.filter((item) => typeof item === 'string').join(' ') || fallbackMessage
        : fallbackMessage

    throw new ApiError(message, response.status, 'API_ERROR', responseData)
  }

  return responseData
}
