import { apiRequest, ApiError } from './API'

function invalidResponse(message) {
  return new ApiError(message, null, 'INVALID_RESPONSE')
}

export async function getTracking() {
  try {
    const response = await apiRequest('/admin/tracking', {
      method: 'GET',
      authenticated: true
    })

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The tracking API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to fetch the live tracking data')
  }
}

export async function getTrackingForBooking(bookingId) {
  try {
    const response = await apiRequest(`/admin/tracking/${encodeURIComponent(bookingId)}`, {
      method: 'GET',
      authenticated: true
    })

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The tracking API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to fetch this vehicle')
  }
}
