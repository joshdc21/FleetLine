export function validateAdminLogin({ username, password }) {
  const errors = {}

  if (!username.trim()) {
    errors.username = 'Enter your username.'
  }

  if (!password) {
    errors.password = 'Enter your password.'
  }

  return errors
}
