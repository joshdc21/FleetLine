import { useState, useEffect, useRef } from 'react'
import { USER_STATUS } from '../utils/usersData'
import './Dialog.css'

const FIELDS = [
  { name: 'fullName', label: 'Full name *', placeholder: 'Enter full name', required: true },
  { name: 'email', label: 'Email address *', type: 'email', placeholder: 'Enter email address', required: true },
  { name: 'phone', label: 'Phone number *', placeholder: 'Enter phone number', required: true },
  { name: 'status', label: 'Account status *', type: 'select', required: true, options: [
    { value: USER_STATUS.ACTIVE, label: 'Active' },
    { value: USER_STATUS.INACTIVE, label: 'Inactive' },
  ]},
  { name: 'accountId', label: 'Account ID *', type: 'text', required: true, readOnly: true },
]

function EditUserDialog({ user, onSubmit, onCancel }) {
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    status: user?.status || USER_STATUS.ACTIVE,
    accountId: user?.id || '',
  })
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const dialogRef = useRef(null)
  const firstInputRef = useRef(null)

  useEffect(() => {
    firstInputRef.current?.focus()
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onCancel()
      if (e.key === 'Tab') trapFocus(e)
    }
    document.addEventListener('keydown', handleKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isSubmitting, onCancel])

  function trapFocus(e) {
    const focusable = dialogRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    if (!focusable?.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  function validateField(name, value) {
    switch (name) {
      case 'fullName':
        return value.trim().length >= 2 ? '' : 'Name must be at least 2 characters'
      case 'email':
        return value.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
          ? ''
          : 'Enter a valid email address (maximum 255 characters)'
      case 'phone':
        return value.trim() ? '' : 'Phone number is required'
      case 'status':
        return value ? '' : 'Account status is required'
      case 'accountId':
        return value.trim() ? '' : 'Account ID is required'
      default:
        return ''
    }
  }

  function handleChange(name, value) {
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value), submit: '' }))
    }
  }

  function handleBlur(name) {
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: validateField(name, formData[name]) }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const newErrors = {}
    let hasErrors = false
    FIELDS.forEach((field) => {
      const err = validateField(field.name, formData[field.name])
      if (err) {
        newErrors[field.name] = err
        hasErrors = true
      }
    })
    setErrors(newErrors)
    setTouched(FIELDS.reduce((acc, f) => ({ ...acc, [f.name]: true }), {}))
    if (!hasErrors) {
      setIsSubmitting(true)
      let submitted = false
      try {
        await onSubmit({ ...formData, id: user.id })
        submitted = true
      } catch (error) {
        setErrors((previous) => ({
          ...previous,
          submit: error instanceof Error ? error.message : 'Could not update the user.',
        }))
      } finally {
        if (!submitted) setIsSubmitting(false)
      }
    }
  }

  return (
    <div className="dialog-overlay" onClick={isSubmitting ? undefined : onCancel} role="dialog" aria-modal="true" aria-labelledby="edit-user-title">
      <div className="dialog" ref={dialogRef} onClick={(e) => e.stopPropagation()}>
        <header className="dialog__header">
          <h2 id="edit-user-title" className="dialog__title">Edit user</h2>
          <button type="button" className="dialog__close" onClick={onCancel} aria-label="Close dialog" disabled={isSubmitting}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p className="dialog__subtitle">Update the details for {user?.fullName}.</p>
        <form onSubmit={handleSubmit} className="dialog__form" noValidate>
          {errors.submit ? <p className="dialog__error" role="alert">{errors.submit}</p> : null}
          <div className="dialog__fields">
            {FIELDS.map((field) => (
              <div key={field.name} className="dialog__field">
                <label htmlFor={field.name} className="dialog__label">
                  {field.label}
                </label>
                {field.type === 'select' ? (
                  <select
                    id={field.name}
                    name={field.name}
                    className={`dialog__select${errors[field.name] ? ' dialog__input--error' : ''}`}
                    value={formData[field.name]}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    onBlur={() => handleBlur(field.name)}
                    required={field.required}
                    aria-invalid={!!errors[field.name]}
                    aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                  >
                    <option value="">Select account status</option>
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    ref={field.name === 'fullName' ? firstInputRef : undefined}
                    type={field.type || 'text'}
                    id={field.name}
                    name={field.name}
                    className={`dialog__input${errors[field.name] ? ' dialog__input--error' : ''}${field.readOnly ? ' dialog__input--readonly' : ''}`}
                    placeholder={field.placeholder}
                    value={formData[field.name]}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    onBlur={() => handleBlur(field.name)}
                    required={field.required}
                    readOnly={field.readOnly}
                    aria-invalid={!!errors[field.name]}
                    aria-describedby={errors[field.name] ? `${field.name}-error` : undefined}
                  />
                )}
                {errors[field.name] && (
                  <p id={`${field.name}-error`} className="dialog__error" role="alert">
                    {errors[field.name]}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="dialog__footer-note">
            <span>* Required fields</span>
            <span>Changes apply after saving.</span>
          </div>
          <div className="dialog__actions">
            <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="dialog__btn dialog__btn--primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EditUserDialog