import { apiRequest, ApiError } from './API'

function invalidResponse(message) {
  return new ApiError(message, null, 'INVALID_RESPONSE')
}

export async function getInspections(bookingId) {
  try {
    const response = await apiRequest(
      `/admin/bookings/${encodeURIComponent(bookingId)}/inspections`,
      { method: 'GET', authenticated: true }
    )

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The inspections API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to fetch the inspections')
  }
}

export async function getComparison(bookingId) {
  try {
    const response = await apiRequest(
      `/admin/bookings/${encodeURIComponent(bookingId)}/inspections/compare`,
      { method: 'GET', authenticated: true }
    )

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The comparison API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to fetch the inspection comparison')
  }
}

export async function startPickupInspection(bookingId, { notes } = {}) {
  try {
    const body = typeof notes === 'string' ? { notes } : {}
    const response = await apiRequest(
      `/admin/bookings/${encodeURIComponent(bookingId)}/inspections/pickup`,
      { method: 'POST', body, authenticated: true }
    )

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The inspection API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to start the pickup inspection')
  }
}

export async function addInspectionMark(
  inspectionId,
  { zone, hasDamage, damageType, note, photo } = {}
) {
  if (!photo) {
    throw new ApiError('A photo of the zone is required.', 400, 'PHOTO_REQUIRED')
  }

  try {
    const form = new FormData()
    form.append('zone', zone)
    form.append('hasDamage', hasDamage ? 'true' : 'false')
    if (hasDamage && damageType) form.append('damageType', damageType)
    if (note) form.append('note', note)
    form.append('photo', photo)

    const response = await apiRequest(`/admin/inspections/${encodeURIComponent(inspectionId)}/marks`, {
      method: 'POST',
      body: form,
      authenticated: true,
    })

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The mark API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to add the photo to this zone')
  }
}

export async function completePickup(bookingId, { notes } = {}) {
  try {
    const body = typeof notes === 'string' ? { notes } : {}
    const response = await apiRequest(
      `/admin/bookings/${encodeURIComponent(bookingId)}/pickup`,
      { method: 'POST', body, authenticated: true }
    )

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The pickup API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to complete the pickup')
  }
}

export async function startReturnInspection(bookingId, { notes } = {}) {
  try {
    const body = typeof notes === 'string' ? { notes } : {}
    const response = await apiRequest(
      `/admin/bookings/${encodeURIComponent(bookingId)}/inspections/return`,
      { method: 'POST', body, authenticated: true }
    )

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The inspection API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to start the return inspection')
  }
}

export async function completeReturn(
  bookingId,
  { depositDecision, depositNote, notes } = {}
) {
  if (depositDecision !== 'refund' && depositDecision !== 'withhold') {
    throw new ApiError('Choose whether to refund or withhold the deposit.', 400, 'INVALID_ARGUMENT')
  }

  try {
    const body = { depositDecision }
    if (depositDecision === 'withhold' && depositNote) body.depositNote = depositNote
    if (typeof notes === 'string' && notes) body.notes = notes

    const response = await apiRequest(
      `/admin/bookings/${encodeURIComponent(bookingId)}/return`,
      { method: 'POST', body, authenticated: true }
    )

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw invalidResponse('The return API returned an invalid response.')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to complete the return')
  }
}

