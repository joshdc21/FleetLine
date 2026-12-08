import { apiRequest, ApiError } from './API'

async function requestBookings({ status, bookingCode } = {}) {
  const query = new URLSearchParams()
  const normalizedStatus = String(status ?? '').trim()
  const normalizedBookingCode = String(bookingCode ?? '').trim()
  if (normalizedStatus) query.set('status', normalizedStatus)
  if (normalizedBookingCode) query.set('bookingCode', normalizedBookingCode)
  const queryString = query.toString()
  const path = queryString ? `/admin/bookings?${queryString}` : '/admin/bookings'

  const response = await apiRequest(path, {
    method: 'GET',
    authenticated: true
  })

  if (Array.isArray(response)) {
    return { items: response, total: response.length }
  }
  if (response && Array.isArray(response.items)) {
    const hasTotal = response.total !== null
      && response.total !== undefined
      && response.total !== ''
      && Number.isFinite(Number(response.total))
    return {
      items: response.items,
      total: hasTotal ? Number(response.total) : response.items.length
    }
  }
  if (response && typeof response === 'object') {
    return { items: [response], total: 1 }
  }

  throw new ApiError(
    'The bookings API returned an invalid response.',
    null,
    'INVALID_RESPONSE'
  )
}

export async function getBookings(filters) {
    try {
        const result = await requestBookings(filters)
        return result.items
    } catch (error) {
        if (error instanceof ApiError) throw error
        throw new ApiError('Failed to fetch bookings')
    }
}

export async function getBookingStatistics(filters) {
    try {
        const result = await requestBookings(filters)
        return { total: result.total }
    } catch (error) {
        if (error instanceof ApiError) throw error
        throw new ApiError('Failed to calculate booking statistics')
    }
}