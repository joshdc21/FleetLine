import { useState } from 'react'
import { createLicenseNumber, getDrivers } from '../api/driverService'
import AdminLayout from '../components/AdminLayout'
import MetricCard from '../components/MetricCard'
import { mapApiDriver } from '../utils/driversData'
import {
  formatLicenseDate,
  getDriverLicenses,
  getLicenseMetrics,
  getLicenseStatus,
  getPaginatedLicenses,
  LICENSE_COUNTRIES,
  LICENSE_HEADING,
  LICENSE_STATUS_FILTERS,
} from '../utils/licensesData'
import './LicensesPage.css'

const MAX_PHOTO_SIZE = 5 * 1024 * 1024

function LicenseForm({ drivers, licenses, onSave, onCancel }) {
  const [values, setValues] = useState(() => ({
    driverId: '',
    licenseNumber: '',
    country: '',
    issueDate: '',
    expiryDate: '',
    photoName: '',
    photoDataUrl: '',
    photoFile: null,
  }))
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function update(name, value) {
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
    if (!values.driverId) nextErrors.driverId = 'Select a driver.'
    if (!values.licenseNumber.trim()) nextErrors.licenseNumber = 'Enter a license number.'
    if (!values.country.trim()) nextErrors.country = 'Enter an issuing country.'
    if (!values.issueDate) nextErrors.issueDate = 'Select an issue date.'
    if (!values.expiryDate) nextErrors.expiryDate = 'Select an expiry date.'
    if (!values.photoDataUrl) nextErrors.photo = 'Upload a license photo.'
    if (values.issueDate && values.expiryDate && values.expiryDate <= values.issueDate) {
      nextErrors.expiryDate = 'Expiry date must be after the issue date.'
    }
    const normalizedNumber = values.licenseNumber.trim().toLowerCase()
    if (normalizedNumber && licenses.some(
      (item) => item.licenseNumber.trim().toLowerCase() === normalizedNumber
    )) {
      nextErrors.licenseNumber = 'That license number is already on file.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setIsSubmitting(true)
    try {
      await onSave({
        ...values,
        licenseNumber: values.licenseNumber.trim(),
        country: values.country.trim(),
      })
    } catch (error) {
      setErrors((current) => ({
        ...current,
        submit: error instanceof Error ? error.message : 'Could not save the license.',
      }))
    } finally {
      setIsSubmitting(false)
    }
  }

  const driverOptions = drivers.filter((driver) => !driver.licenseNumber)
  const selectFields = [
    { name: 'driverId', label: 'Driver', prompt: 'Select driver', options: driverOptions },
  ]
  const dateFields = [
    { name: 'issueDate', label: 'Issue date' },
    { name: 'expiryDate', label: 'Expiry date' },
  ]

  return (
    <div className="license-form-page">
      <header className="license-form-heading">
        <div>
          <button type="button" className="license-back" onClick={onCancel} disabled={isSubmitting}>‹ Back to driving licenses</button>
          <h1>Add license</h1>
          <p>Select a driver and enter their license details.</p>
        </div>
        <div className="license-form-actions">
          <button type="button" className="license-button license-button--secondary" onClick={onCancel} disabled={isSubmitting}>Cancel</button>
          <button type="submit" form="license-form" className="license-button license-button--primary" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Add license'}
          </button>
        </div>
      </header>
      <form id="license-form" className="license-form-layout" onSubmit={handleSubmit} noValidate>
        {errors.submit ? <p className="license-error" role="alert">{errors.submit}</p> : null}
        <section className="license-form-card">
          <h2>License information</h2>
          <div className="license-fields">
            {selectFields.map((field) => (
              <div className="license-field" key={field.name}>
                <label htmlFor={`license-${field.name}`}>{field.label} *</label>
                <select
                  id={`license-${field.name}`}
                  value={values[field.name]}
                  onChange={(event) => update(field.name, event.target.value)}
                  aria-invalid={Boolean(errors[field.name])}
                  className={errors[field.name] ? 'license-control license-control--error' : 'license-control'}
                >
                  <option value="">{field.prompt}</option>
                  {field.name === 'driverId'
                    ? field.options.map((driver) => <option key={driver.id} value={driver.id}>{driver.fullName}</option>)
                    : field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                {errors[field.name] ? <p className="license-error" role="alert">{errors[field.name]}</p> : null}
              </div>
            ))}
            <div className="license-field">
              <label htmlFor="license-country">Issuing country *</label>
              <input
                id="license-country"
                type="text"
                value={values.country}
                onChange={(event) => update('country', event.target.value)}
                aria-invalid={Boolean(errors.country)}
                className={errors.country ? 'license-control license-control--error' : 'license-control'}
                placeholder="Enter issuing country"
                autoComplete="country-name"
              />
              {errors.country ? <p className="license-error" role="alert">{errors.country}</p> : null}
            </div>
            <div className="license-field">
              <label htmlFor="license-number">License number *</label>
              <input
                id="license-number"
                type="text"
                value={values.licenseNumber}
                onChange={(event) => update('licenseNumber', event.target.value)}
                aria-invalid={Boolean(errors.licenseNumber)}
                className={errors.licenseNumber ? 'license-control license-control--error' : 'license-control'}
                placeholder="Enter license number"
              />
              {errors.licenseNumber ? <p className="license-error" role="alert">{errors.licenseNumber}</p> : null}
            </div>
            {dateFields.map((field) => (
              <div className="license-field" key={field.name}>
                <label htmlFor={`license-${field.name}`}>{field.label} *</label>
                <input
                  id={`license-${field.name}`}
                  type="date"
                  value={values[field.name]}
                  onChange={(event) => update(field.name, event.target.value)}
                  aria-invalid={Boolean(errors[field.name])}
                  className={errors[field.name] ? 'license-control license-control--error' : 'license-control'}
                />
                {errors[field.name] ? <p className="license-error" role="alert">{errors[field.name]}</p> : null}
              </div>
            ))}
            <div className="license-field license-photo-field">
              <label htmlFor="license-photo">License photo *</label>
              <input
                id="license-photo"
                type="file"
                accept="image/png,image/jpeg"
                className="license-file"
                onChange={handlePhotoChange}
                aria-invalid={Boolean(errors.photo)}
                aria-describedby={errors.photo ? 'license-photo-error' : 'license-photo-help'}
              />
              <p id="license-photo-help" className="license-help">PNG or JPG, up to 5 MB.</p>
              {values.photoDataUrl ? (
                <div className="license-form-preview">
                  <img src={values.photoDataUrl} alt="Selected license" />
                  <span>{values.photoName}</span>
                </div>
              ) : null}
              {errors.photo ? <p id="license-photo-error" className="license-error" role="alert">{errors.photo}</p> : null}
            </div>
          </div>
          <div className="license-form-note"><span>* Required fields</span><span>Details are saved to the driver’s record.</span></div>
        </section>
        <aside className="license-form-side">
          <section>
            <h2>License validity</h2>
            <p>Expired licenses are highlighted in the list. Check the expiry date before saving.</p>
          </section>
          <section>
            <h2>Before you save</h2>
            <p>Confirm the license details. The expiry date must be later than the issue date.</p>
          </section>
        </aside>
      </form>
    </div>
  )
}

function LicenseDetail({ license, onBack }) {
  const status = getLicenseStatus(license)
  const statusClass = status.toLowerCase()

  return (
    <div className="license-detail">
      <button type="button" className="license-back" onClick={onBack}>‹ Back to driving licenses</button>
      <header className="license-detail-heading">
        <div><h1>{license.owner}</h1><p>{license.licenseNumber}</p></div>
      </header>
      <div className="license-detail-grid">
        <section className="license-detail-card">
          <h2>License information</h2>
          <dl className="license-detail-fields">
            <div><dt>Owner</dt><dd>{license.owner}</dd></div>
            <div><dt>License number</dt><dd>{license.licenseNumber}</dd></div>
            <div><dt>Issuing country</dt><dd>{license.country}</dd></div>
            <div><dt>Issue date</dt><dd>{formatLicenseDate(license.issueDate)}</dd></div>
            <div><dt>Expiry date</dt><dd>{formatLicenseDate(license.expiryDate)}</dd></div>
            {license.photoDataUrl ? (
              <div className="license-detail-photo">
                <dt>License photo</dt>
                <dd className="license-photo-preview">
                  <img src={license.photoDataUrl} alt={`${license.owner}'s driving license`} />
                  <div>
                    <strong>{license.photoName || 'License photo'}</strong>
                    <span>Uploaded image</span>
                    <a href={license.photoDataUrl} target="_blank" rel="noreferrer">View photo ↗</a>
                  </div>
                </dd>
              </div>
            ) : null}
          </dl>
        </section>
        <aside className="license-detail-card license-validity-card">
          <h2>License validity</h2>
          <span className={`license-status license-status--${statusClass}`}>{status}</span>
          <p>Expired licenses are highlighted in the list. Confirm the expiry date before assigning the driver to a rental.</p>
          <dl>
            <div><dt>Status</dt><dd>{status}</dd></div>
            <div><dt>Owner</dt><dd>{license.owner}</dd></div>
            <div><dt>Expiry date</dt><dd>{formatLicenseDate(license.expiryDate)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  )
}

function LicensesPage({
  session,
  onNavigate,
  onLogout,
  drivers,
  setDrivers,
  driversLoading,
  driversError,
  setDriversError,
}) {
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [countryFilter, setCountryFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedDriverId, setSelectedDriverId] = useState(null)
  const [isAdding, setIsAdding] = useState(false)
  const licenses = getDriverLicenses(drivers)
  const { items, total, totalPages, showingStart, showingEnd } = getPaginatedLicenses({
    licenses,
    page,
    pageSize: 7,
    search,
    status: statusFilter,
    country: countryFilter,
  })
  const metrics = getLicenseMetrics(licenses)
  const selectedLicense = licenses.find((item) => item.driverId === selectedDriverId)
  const canShowLicenseList = !driversLoading && (!driversError || drivers.length > 0)

  async function handleRefresh() {
    setIsRefreshing(true)
    try {
      const response = await getDrivers()
      if (!Array.isArray(response)) {
        throw new Error('The drivers API returned an invalid response.')
      }
      setDrivers(response.map(mapApiDriver))
      setDriversError('')
    } catch (error) {
      setDriversError(error instanceof Error ? error.message : 'Unable to load driver licenses.')
    } finally {
      setIsRefreshing(false)
    }
  }

  function closeForm() {
    setIsAdding(false)
  }

  async function addLicense(values) {
    const driver = drivers.find((item) => item.id === values.driverId)
    if (!driver) {
      throw new Error('The selected driver is no longer available. Refresh and try again.')
    }

    await createLicenseNumber(
      driver.id,
      values.licenseNumber,
      values.country,
      values.issueDate,
      values.expiryDate,
      values.photoFile
    )

    const localLicense = {
      licenseNumber: values.licenseNumber,
      licenseCountry: values.country,
      licenseIssueDate: values.issueDate,
      licenseExpiryDate: values.expiryDate,
      licensePhotoName: values.photoName ?? '',
      licensePhotoDataUrl: values.photoDataUrl ?? '',
    }
    setDrivers((current) =>
      current.map((item) => (item.id === driver.id ? { ...item, ...localLicense } : item))
    )

    closeForm()
    setPage(1)

    try {
      const response = await getDrivers()
      if (!Array.isArray(response)) {
        throw new Error('The drivers API returned an invalid response.')
      }
      setDrivers(response.map(mapApiDriver).map((item) =>
        item.id === driver.id
          ? {
              ...item,
              licenseNumber: item.licenseNumber || localLicense.licenseNumber,
              licenseCountry: item.licenseCountry || localLicense.licenseCountry,
              licenseIssueDate: item.licenseIssueDate || localLicense.licenseIssueDate,
              licenseExpiryDate: item.licenseExpiryDate || localLicense.licenseExpiryDate,
              licensePhotoName: item.licensePhotoName || localLicense.licensePhotoName,
              licensePhotoDataUrl: item.licensePhotoDataUrl || localLicense.licensePhotoDataUrl,
            }
          : item
      ))
      setDriversError('')
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'An unexpected error occurred.'
      setDriversError(`License was created, but the driver list could not be refreshed: ${message}`)
    }
  }

  return (
    <AdminLayout session={session} activeItem="licenses" currentPage="Driving Licenses" onNavigate={onNavigate} onLogout={onLogout}>
      {isAdding ? (
        <LicenseForm
          drivers={drivers}
          licenses={licenses}
          onSave={addLicense}
          onCancel={closeForm}
        />
      ) : selectedLicense ? (
        <LicenseDetail
          license={selectedLicense}
          onBack={() => setSelectedDriverId(null)}
        />
      ) : (
        <>
          <header className="licenses-heading">
            <div><h1>{LICENSE_HEADING.title}</h1><p>{LICENSE_HEADING.subtitle}</p></div>
            <div className="licenses-heading__actions">
              <button
                type="button"
                className="license-button license-button--secondary"
                onClick={handleRefresh}
                disabled={driversLoading || isRefreshing}
              >
                {isRefreshing ? 'Refreshing…' : 'Refresh'}
              </button>
              <button type="button" className="license-button license-button--primary" onClick={() => setIsAdding(true)} disabled={driversLoading}>+ Add license</button>
            </div>
          </header>
          {driversLoading ? <p role="status">Loading drivers…</p> : null}
          {driversError ? <p role="alert">Unable to load driver licenses: {driversError}</p> : null}
          {canShowLicenseList ? <section className="licenses-metrics" aria-label="Driving license metrics">
            {metrics.map((metric) => <MetricCard key={metric.id} label={metric.label} value={metric.value} caption={metric.caption} />)}
          </section> : null}
          {canShowLicenseList ? <section className="licenses-toolbar" aria-label="Search and filters">
            <div className="licenses-search">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input type="search" placeholder="Search driving licenses…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} aria-label="Search driving licenses" />
            </div>
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} aria-label="Filter by license status">
              {LICENSE_STATUS_FILTERS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <select value={countryFilter} onChange={(event) => { setCountryFilter(event.target.value); setPage(1) }} aria-label="Filter by country">
              <option value="all">All countries</option>
              {Array.from(new Set([...LICENSE_COUNTRIES, ...licenses.map((license) => license.country).filter(Boolean)])).map((country) => (
                <option key={country} value={country}>{country}</option>
              ))}
            </select>
            <span>Driver records</span>
          </section> : null}
          {canShowLicenseList ? <div className="licenses-table-wrap">
            <table className="licenses-table">
              <thead><tr><th>Owner</th><th>License number</th><th>Country</th><th>Issue date</th><th>Expiry date</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {items.map((license) => {
                  const status = getLicenseStatus(license)
                  return (
                    <tr key={license.driverId}>
                      <td className="license-owner">{license.owner}</td>
                      <td>{license.licenseNumber}</td>
                      <td>{license.country}</td>
                      <td>{formatLicenseDate(license.issueDate)}</td>
                      <td>{formatLicenseDate(license.expiryDate)}</td>
                      <td><span className={`license-status license-status--${status.toLowerCase()}`}>{status}</span></td>
                      <td><div className="license-row-actions">
                        <button type="button" onClick={() => setSelectedDriverId(license.driverId)}>View</button>
                      </div></td>
                    </tr>
                  )
                })}
                {!items.length ? <tr><td className="licenses-empty" colSpan="7">No licenses match your search or filters.</td></tr> : null}
              </tbody>
            </table>
            <footer className="licenses-pagination">
              <p>Showing {showingStart}–{showingEnd} of {total} records</p>
              <div>
                <button type="button" onClick={() => setPage((current) => current - 1)} disabled={page === 1}>‹ Previous</button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                  <button type="button" key={pageNumber} className={pageNumber === page ? 'license-page-active' : ''} onClick={() => setPage(pageNumber)} aria-current={pageNumber === page ? 'page' : undefined}>{pageNumber}</button>
                ))}
                <button type="button" onClick={() => setPage((current) => current + 1)} disabled={page >= totalPages}>Next ›</button>
              </div>
            </footer>
          </div> : null}
        </>
      )}
    </AdminLayout>
  )
}

export default LicensesPage
