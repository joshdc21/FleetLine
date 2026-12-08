import { useEffect, useRef, useState } from 'react'
import { adminLogin } from '../api/adminAuth'
import { validateAdminLogin } from '../utils/validation'

const INITIAL_VALUES = { username: '', password: '' }

export function useAdminLogin(onSuccess) {
  const [values, setValues] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [authError, setAuthError] = useState(false)
  const [authErrorMessage, setAuthErrorMessage] = useState('')
  const [invalidCredentials, setInvalidCredentials] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  function handleChange(event) {
    const { name, value } = event.target

    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => {
      if (!current[name]) return current

      const nextErrors = { ...current }
      delete nextErrors[name]
      return nextErrors
    })
    setAuthError(false)
    setAuthErrorMessage('')
    setInvalidCredentials(false)
    setStatusMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validateAdminLogin(values)

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setAuthError(false)
      setAuthErrorMessage('')
      setInvalidCredentials(false)
      setStatusMessage('')
      return
    }

    setErrors({})
    setAuthError(false)
    setAuthErrorMessage('')
    setInvalidCredentials(false)
    setStatusMessage('')
    setIsSubmitting(true)

    try {
      const session = await adminLogin(values)

      if (isMountedRef.current) {
        setStatusMessage('Signed in successfully.')
        onSuccess?.(session)
      }
    } catch (error) {
      if (isMountedRef.current) {
        setAuthError(true)
        setAuthErrorMessage(
          error instanceof Error
            ? error.message
            : 'Sign-in failed. Please try again.',
        )
        setInvalidCredentials(error?.code === 'INVALID_CREDENTIALS')
      }
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false)
      }
    }
  }

  return {
    values,
    errors,
    authError,
    authErrorMessage,
    invalidCredentials,
    isSubmitting,
    statusMessage,
    handleChange,
    handleSubmit,
  }
}
