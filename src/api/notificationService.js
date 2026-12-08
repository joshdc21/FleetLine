import { apiRequest, ApiError } from './API'

export async function runReminders() {
  try {
    const response = await apiRequest('/admin/notifications/run', {
      method: 'POST',
      body: {},
      authenticated: true
    })

    if (!response || typeof response !== 'object' || Array.isArray(response)) {
      throw new ApiError('The notifications API returned an invalid response.', null, 'INVALID_RESPONSE')
    }

    return response
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Failed to run the reminders')
  }
}
