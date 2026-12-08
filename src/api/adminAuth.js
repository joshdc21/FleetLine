import { apiRequest, ApiError } from './API'

export const INVALID_CREDENTIALS_MESSAGE =
  'Username or password is incorrect.'

export async function adminLogin({ username, password }) {
  try {
    const session = await apiRequest('/auth/admin/login', {
      method: 'POST',
      body: {
        username: username.trim(),
        password,
      },
    })

    if (
      !session ||
      typeof session.accessToken !== 'string' ||
      !session.admin ||
      typeof session.admin !== 'object'
    ) {
      throw new ApiError(
        'The login API response is missing the access token or admin details.',
        null,
        'INVALID_RESPONSE',
      )
    }

    return session
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      throw new ApiError(
        INVALID_CREDENTIALS_MESSAGE,
        error.status,
        'INVALID_CREDENTIALS',
      )
    }

    throw error
  }
}
