import { useState } from 'react'
import { CAR_FUEL_TYPES, CAR_SIZES, CAR_TRANSMISSIONS } from '../utils/carsData'
import './CarForm.css'

const MAX_PHOTO_SIZE = 5 * 1024 * 1024
const REQUIRED_FIELDS = [
  'brand',
  'carModel',
  'year',
  'licensePlate',
  'color',
  'size',
  'seats',
  'transmission',
  'fuelType',
  'dailyPrice',
  'depositAmount',
]
const NUMBER_FIELDS = ['year', 'seats', 'dailyPrice', 'depositAmount']

const EMPTY_CAR = {
  brand: '',
  carModel: '',
  year: '',
  licensePlate: '',
  color: '',
  size: '',
  seats: '',
  transmission: '',
  fuelType: '',
  dailyPrice: '',
  depositAmount: '',
  photoName: '',
  photoDataUrl: '',
  photoFile: null,
}

function CarForm({ car, cars = [], onSubmit, onCancel }) {
  const isEditing = Boolean(car)
  const [values, setValues] = useState(() => ({ ...EMPTY_CAR, ...car }))
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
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
      setValues((current) => ({
        ...current,
        photoName: file.name,
        photoDataUrl: String(reader.result),
        photoFile: file,
      }))
      setErrors((current) => ({ ...current, photo: '', submit: '' }))
    }
    reader.onerror = () => {
      setErrors((current) => ({ ...current, photo: 'Could not read the selected photo. Try another file.' }))
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    for (const field of REQUIRED_FIELDS) {
      if (!String(values[field] ?? '').trim()) nextErrors[field] = 'This field is required.'
    }
    for (const field of NUMBER_FIELDS) {
      if (nextErrors[field] || !String(values[field] ?? '').trim()) continue
      const number = Number(values[field])
      if (!Number.isFinite(number) || number < 0 || (number === 0 && (field === 'year' || field === 'seats'))) {
        nextErrors[field] = 'Enter a valid number.'
      }
    }
    if (!isEditing && !values.photoDataUrl) nextErrors.photo = 'Upload a car photo.'
    const normalizedPlate = (values.licensePlate || '').replace(/[\s-]/g, '').toUpperCase()
    if (normalizedPlate && cars.some((item) =>
      item.licensePlate.replace(/[\s-]/g, '').toUpperCase() === normalizedPlate &&
      item.licensePlate !== car?.licensePlate
    )) {
      nextErrors.licensePlate = 'That license plate is already in the fleet.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    const payload = {
      ...values,
      brand: (values.brand || '').trim(),
      carModel: (values.carModel || '').trim(),
      licensePlate: (values.licensePlate || '').trim().toUpperCase(),
      color: (values.color || '').trim(),
    }
    for (const field of NUMBER_FIELDS) payload[field] = Number(values[field])
    setIsSubmitting(true)
    try {
      await onSubmit(payload)
    } catch (error) {
      setErrors((current) => ({
        ...current,
        submit: error instanceof Error ? error.message : 'Could not save the car.',
      }))
    } finally {
      setIsSubmitting(false)
    }
  }

  const fields = [
    { name: 'brand', label: 'Brand', placeholder: 'Enter brand', type: 'text' },
    { name: 'carModel', label: 'Model', placeholder: 'Enter model', type: 'text' },
    { name: 'year', label: 'Year', placeholder: 'e.g. 2022', type: 'number', min: 1900, max: 2100 },
    { name: 'licensePlate', label: 'License plate', placeholder: 'Enter license plate', type: 'text' },
    { name: 'color', label: 'Color', placeholder: 'Enter color', type: 'text' },
    { name: 'size', label: 'Size', options: CAR_SIZES },
    { name: 'seats', label: 'Seats', placeholder: 'e.g. 5', type: 'number', min: 1, max: 60 },
    { name: 'transmission', label: 'Transmission', options: CAR_TRANSMISSIONS },
    { name: 'fuelType', label: 'Fuel type', options: CAR_FUEL_TYPES },
    { name: 'dailyPrice', label: 'Daily price (IDR)', placeholder: 'e.g. 3500', type: 'number', min: 0 },
    { name: 'depositAmount', label: 'Deposit amount (IDR)', placeholder: 'e.g. 10000', type: 'number', min: 0 },
  ]

  return (
    <div className="car-form-page">
      <header className="car-form-heading">
        <div>
          <button type="button" className="car-form-back" onClick={onCancel} disabled={isSubmitting}>‹ Back to cars</button>
          <h1>{isEditing ? 'Edit car' : 'Add car'}</h1>
          <p>
            {isEditing
              ? `Update the details for ${car.carModel}.`
              : 'Enter the details below. Fields marked * are required.'}
          </p>
        </div>
        <div className="car-form-actions">
          <button type="button" className="car-form-button car-form-button--secondary" onClick={onCancel} disabled={isSubmitting}>Cancel</button>
          <button type="submit" form="car-form" className="car-form-button car-form-button--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : isEditing ? 'Save changes' : 'Add car'}
          </button>
        </div>
      </header>

      <form id="car-form" className="car-form-layout" onSubmit={handleSubmit} noValidate>
        {errors.submit ? <p className="car-form-error" role="alert">{errors.submit}</p> : null}
        <section className="car-form-card" aria-label="Car information">
          <h2>Car information</h2>
          <div className="car-form-fields">
            {fields.map((field) => (
              <div className="car-form-field" key={field.name}>
                <label htmlFor={`car-${field.name}`}>{field.label} *</label>
                {field.options ? (
                  <select
                    id={`car-${field.name}`}
                    className={errors[field.name] ? 'car-form-control car-form-control--error' : 'car-form-control'}
                    value={values[field.name]}
                    onChange={(event) => updateField(field.name, event.target.value)}
                    aria-invalid={Boolean(errors[field.name])}
                  >
                    <option value="">Select {field.label.toLowerCase()}</option>
                    {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                ) : (
                  <input
                    id={`car-${field.name}`}
                    type={field.type || 'text'}
                    min={field.min}
                    max={field.max}
                    className={errors[field.name] ? 'car-form-control car-form-control--error' : 'car-form-control'}
                    placeholder={field.placeholder}
                    value={values[field.name]}
                    onChange={(event) => updateField(field.name, event.target.value)}
                    aria-invalid={Boolean(errors[field.name])}
                  />
                )}
                {errors[field.name] ? <p className="car-form-error" role="alert">{errors[field.name]}</p> : null}
              </div>
            ))}
            <div className="car-form-field car-form-photo-field">
              <label htmlFor="car-photo">Car photo{isEditing ? '' : ' *'}</label>
              <input
                id="car-photo"
                type="file"
                accept="image/png,image/jpeg"
                className="car-form-file"
                onChange={handlePhotoChange}
                aria-invalid={Boolean(errors.photo)}
                aria-describedby={errors.photo ? 'car-photo-error' : 'car-photo-help'}
              />
              <p id="car-photo-help" className="car-form-help">PNG or JPG, up to 5 MB.</p>
              {values.photoName ? (
                <div className="car-form-photo-preview">
                  <img src={values.photoDataUrl} alt="Selected car" />
                  <span>{values.photoName}</span>
                </div>
              ) : null}
              {errors.photo ? <p id="car-photo-error" className="car-form-error" role="alert">{errors.photo}</p> : null}
            </div>
          </div>
          <div className="car-form-note"><span>* Required fields</span><span>{isEditing ? 'Changes apply after saving.' : 'Details are saved when you submit.'}</span></div>
        </section>

        <aside className="car-form-side">
          <section className="car-form-preview">
            <div className="car-form-illustration" aria-hidden="true">
              {values.photoDataUrl ? (
                <img src={values.photoDataUrl} alt="" />
              ) : (
                <svg width="178" height="96" viewBox="0 0 178 96" fill="none">
                  <path d="M25 57l9-24c2-5 6-8 12-8h77c6 0 10 3 13 8l13 24" fill="#E8EEF5" stroke="#71839A" strokeWidth="2" />
                  <path d="M15 57c0-4 3-7 7-7h134c5 0 8 3 8 8v14H15V57Z" fill="#243D61" />
                  <path d="M44 31h37v19H37l7-19Zm43 0h35c3 0 5 2 7 5l8 14H87V31Z" fill="#D9E5F0" />
                  <circle cx="43" cy="72" r="13" fill="#142744" />
                  <circle cx="43" cy="72" r="6" fill="#E8EEF5" />
                  <circle cx="137" cy="72" r="13" fill="#142744" />
                  <circle cx="137" cy="72" r="6" fill="#E8EEF5" />
                  <path d="M22 58h9m116 0h10" stroke="#F1C36D" strokeWidth="4" strokeLinecap="round" />
                </svg>
              )}
            </div>
            <h2>{values.carModel || 'Fleet photo preview'}</h2>
            {values.licensePlate ? <span className="car-form-preview-plate">{values.licensePlate}</span> : null}
            <p>{isEditing ? 'Current car details' : 'Add model details to register a car.'}</p>
          </section>
          {isEditing ? (
            <section className="car-form-side-card">
              <h2>Booking information</h2>
              <dl>
                <div><dt>Upcoming booking</dt><dd>{car.upcomingBooking || 'No upcoming booking'}</dd></div>
                <div><dt>Rental dates</dt><dd>{car.rentalDates || '—'}</dd></div>
              </dl>
            </section>
          ) : null}
          <section className="car-form-side-card">
            <h2>Before you save</h2>
            <p>Use a unique license plate and select the correct size and fuel type.</p>
          </section>
        </aside>
      </form>
    </div>
  )
}

export default CarForm
