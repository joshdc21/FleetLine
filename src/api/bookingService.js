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

export async function getBooking(bookingId) {
    try {
        const response = await apiRequest(`/admin/bookings/${encodeURIComponent(bookingId)}`, {
            method: 'GET',
            authenticated: true
        })

        if (!response || typeof response !== 'object' || Array.isArray(response)) {
            throw new ApiError(
                'The booking API returned an invalid response.',
                null,
                'INVALID_RESPONSE'
            )
        }

        return response
    } catch (error) {
        if (error instanceof ApiError) throw error
        throw new ApiError('Failed to fetch the booking')
    }
}

// Routes carry the readable booking code (e.g. FL-DEMO-WKND). Resolve it to
// the numeric id used by GET /admin/bookings/:id.
export async function findBookingByCode(bookingCode) {
    const code = String(bookingCode ?? '').trim()
    if (!code) {
        throw new ApiError('A booking code is required.', 400, 'INVALID_ARGUMENT')
    }

    if (/^\d+$/.test(code)) {
        return getBooking(code)
    }

    const matches = await getBookings({ bookingCode: code })
    const match = matches.find(
        (item) => String(item.bookingCode ?? item.id ?? '').toLowerCase() === code.toLowerCase()
    ) ?? matches[0]

    if (!match) {
        throw new ApiError(`No booking was found with code ${code}.`, 404, 'NOT_FOUND')
    }

    return match.id != null ? getBooking(match.id) : match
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