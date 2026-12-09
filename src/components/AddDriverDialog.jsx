import { useEffect, useRef, useState } from 'react'
import { DRIVER_AVAILABILITY } from '../utils/driversData'
import './Dialog.css'
import './DriverFormDialog.css'

const MAX_PHOTO_SIZE = 5 * 1024 * 1024

function AddDriverDialog({ driver, onSubmit, onCancel }) {
  const isEditing = Boolean(driver)
  const [formData, setFormData] = useState({
    fullName: driver?.fullName ?? '',
    phone: driver?.phone ?? '',
    username: driver?.username ?? '',
    password: '',
    availability: driver?.availability ?? DRIVER_AVAILABILITY.AVAILABLE,
    photoName: driver?.photoName ?? '',
    photoDataUrl: driver?.photoDataUrl ?? '',
    photoFile: null,
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const dialogRef = useRef(null)
  const firstInputRef = useRef(null)

  useEffect(() => {
    firstInputRef.current?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) onCancel()
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled)'
      )
      if (!focusable?.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [isSubmitting, onCancel])

  function handleChange(name, value) {
    setFormData((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '', submit: '' }))
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      setErrors((current) => ({ ...current, photo: 'Choose a PNG or JPG image.' }))
      event.target.value = ''
      return
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setErrors((current) => ({ ...current, photo: 'The photo must be 5 MB or smaller.' }))
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setFormData((current) => ({
        ...current,
        photoName: file.name,
        photoDataUrl: String(reader.result),
        photoFile: file,
      }))
      setErrors((current) => ({ ...current, photo: '' }))
    }
    reader.onerror = () => {
      setErrors((current) => ({ ...current, photo: 'Could not read the selected photo. Try another file.' }))
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!formData.fullName.trim()) nextErrors.fullName = 'Enter the driver’s full name.'
    if (!formData.phone.trim()) nextErrors.phone = 'Enter a phone number.'
    if ((!isEditing || formData.username) && !/^[a-z0-9._-]{3,50}$/.test(formData.username.trim())) {
      nextErrors.username = 'Use 3–50 lowercase letters, digits, periods, underscores, or hyphens.'
    }
    if (!isEditing && !formData.password) nextErrors.password = 'Enter a password.'
    if (!formData.availability) nextErrors.availability = 'Choose an availability.'
    if (!isEditing && !formData.photoDataUrl) nextErrors.photo = 'Upload a driver photo.'

    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setIsSubmitting(true)
    try {
      await onSubmit(
        isEditing
          ? {
              name: formData.fullName.trim(),
              phoneNumber: formData.phone.trim(),
              status: formData.availability,
              ...(formData.username.trim() ? { username: formData.username.trim() } : {}),
              ...(formData.password ? { password: formData.password } : {}),
            }
          : {
              ...formData,
              fullName: formData.fullName.trim(),
              phone: formData.phone.trim(),
            }
      )
    } catch (error) {
      setErrors((current) => ({
        ...current,
        submit: error instanceof Error ? error.message : 'Could not save the driver.',
      }))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="dialog-overlay"
      onClick={isSubmitting ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-form-title"
    >
      <div className="dialog" ref={dialogRef} onClick={(event) => event.stopPropagation()}>
        <header className="dialog__header">
          <h2 id="driver-form-title" className="dialog__title">
            {isEditing ? 'Edit driver' : 'Add driver'}
          </h2>
          <button type="button" className="dialog__close" onClick={onCancel} aria-label="Close dialog" disabled={isSubmitting}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <p className="dialog__subtitle">
          {isEditing
            ? `Update the details for ${driver.fullName}.`
            : 'Enter the driver details. Fields marked * are required.'}
        </p>

        <form onSubmit={handleSubmit} className="dialog__form" noValidate>
          {errors.submit ? <p className="dialog__error" role="alert">{errors.submit}</p> : null}
          <div className="dialog__fields">
            {isEditing ? (
              <div className="dialog__field">
                <label htmlFor="driver-id" className="dialog__label">Driver ID</label>
                <input id="driver-id" className="dialog__input dialog__input--readonly" value={driver.id} readOnly />
              </div>
            ) : null}
            <div className="dialog__field">
              <label htmlFor="driver-full-name" className="dialog__label">Full name *</label>
              <input
                ref={!isEditing ? firstInputRef : undefined}
                id="driver-full-name"
                className={`dialog__input${errors.fullName ? ' dialog__input--error' : ''}`}
                value={formData.fullName}
                onChange={(event) => handleChange('fullName', event.target.value)}
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? 'driver-full-name-error' : undefined}
                autoComplete="name"
              />
              {errors.fullName ? <p id="driver-full-name-error" className="dialog__error" role="alert">{errors.fullName}</p> : null}
            </div>

            <div className="dialog__field">
              <label htmlFor="driver-phone" className="dialog__label">Phone number *</label>
              <input
                id="driver-phone"
                type="tel"
                className={`dialog__input${errors.phone ? ' dialog__input--error' : ''}`}
                value={formData.phone}
                onChange={(event) => handleChange('phone', event.target.value)}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'driver-phone-error' : undefined}
                autoComplete="tel"
              />
              {errors.phone ? <p id="driver-phone-error" className="dialog__error" role="alert">{errors.phone}</p> : null}
            </div>

            <div className="dialog__field">
              <label htmlFor="driver-username" className="dialog__label">Username{isEditing ? '' : ' *'}</label>
              <input
                id="driver-username"
                type="text"
                className={`dialog__input${errors.username ? ' dialog__input--error' : ''}`}
                value={formData.username}
                onChange={(event) => handleChange('username', event.target.value)}
                aria-invalid={Boolean(errors.username)}
                aria-describedby={errors.username ? 'driver-username-error' : 'driver-username-help'}
                autoComplete="username"
                minLength={3}
                maxLength={50}
                pattern="[a-z0-9._-]{3,50}"
              />
              <p id="driver-username-help" className="driver-form-dialog__help">
                Use 3–50 lowercase letters, digits, periods, underscores, or hyphens.
              </p>
              {errors.username ? <p id="driver-username-error" className="dialog__error" role="alert">{errors.username}</p> : null}
            </div>

            <div className="dialog__field">
              <label htmlFor="driver-password" className="dialog__label">
                Password{isEditing ? '' : ' *'}
              </label>
              <input
                id="driver-password"
                type="password"
                className={`dialog__input${errors.password ? ' dialog__input--error' : ''}`}
                value={formData.password}
                onChange={(event) => handleChange('password', event.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'driver-password-error' : isEditing ? 'driver-password-help' : undefined}
                autoComplete="new-password"
              />
              {isEditing ? (
                <p id="driver-password-help" className="driver-form-dialog__help">Leave blank to keep the current password.</p>
              ) : null}
              {errors.password ? <p id="driver-password-error" className="dialog__error" role="alert">{errors.password}</p> : null}
            </div>

            <div className="dialog__field">
              <label htmlFor="driver-availability" className="dialog__label">Availability *</label>
              <select
                ref={isEditing ? firstInputRef : undefined}
                id="driver-availability"
                className={`dialog__select${errors.availability ? ' dialog__input--error' : ''}`}
                value={formData.availability}
                onChange={(event) => handleChange('availability', event.target.value)}
                aria-invalid={Boolean(errors.availability)}
                aria-describedby={errors.availability ? 'driver-availability-error' : undefined}
              >
                {Object.values(DRIVER_AVAILABILITY).map((availability) => (
                  <option key={availability} value={availability}>{availability}</option>
                ))}
              </select>
              {errors.availability ? <p id="driver-availability-error" className="dialog__error" role="alert">{errors.availability}</p> : null}
            </div>

            <div className="dialog__field driver-form-dialog__photo-field">
              <label htmlFor="driver-photo" className="dialog__label">
                Driver photo{isEditing ? ' (read-only)' : ' *'}
              </label>
              <input
                id="driver-photo"
                type="file"
                accept="image/png,image/jpeg"
                className="driver-form-dialog__file"
                onChange={handlePhotoChange}
                disabled={isEditing}
                aria-invalid={Boolean(errors.photo)}
                aria-describedby={errors.photo ? 'driver-photo-error' : 'driver-photo-help'}
              />
              <p id="driver-photo-help" className="driver-form-dialog__help">
                PNG or JPG, up to 5 MB.
              </p>
              {formData.photoName ? (
                <div className="driver-form-dialog__preview">
                  <img src={formData.photoDataUrl} alt="Selected driver" />
                  <span>{formData.photoName}</span>
                </div>
              ) : null}
              {errors.photo ? <p id="driver-photo-error" className="dialog__error" role="alert">{errors.photo}</p> : null}
            </div>
          </div>

          <div className="dialog__footer-note">
            <span>* Required fields</span>
            <span>{isEditing ? 'Changes apply after saving.' : 'Details are saved when submitted.'}</span>
          </div>
          <div className="dialog__actions">
            <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="dialog__btn dialog__btn--primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddDriverDialog
