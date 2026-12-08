import { useEffect, useRef, useState } from 'react'
import { addInspectionMark } from '../../api/inspectionService'
import { formatDateTime } from '../../utils/bookingsData'
import { DAMAGE_TYPES, formatDamageType } from '../../utils/inspections'
import { prepareInspectionPhoto } from '../../utils/imageUpload'
import '../Dialog.css'
import './MarkDialog.css'

const NOTE_LIMIT = 500

function MarkDialog({ zone, inspectionId, marks = [], pickupMarks = [], onAdd, onClose }) {
  const dialogRef = useRef(null)
  const fileInputRef = useRef(null)
  const [photoFile, setPhotoFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isPreparing, setIsPreparing] = useState(false)
  const [hasDamage, setHasDamage] = useState(false)
  const [damageType, setDamageType] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    fileInputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!previewUrl) return undefined
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSubmitting) onClose()
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)'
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
  }, [isSubmitting, onClose])

  async function handlePhotoChange(event) {
    const selected = event.target.files?.[0]
    if (!selected) return

    setErrors((current) => ({ ...current, photo: '', submit: '' }))
    setIsPreparing(true)
    try {
      const prepared = await prepareInspectionPhoto(selected)
      setPhotoFile(prepared)
      setPreviewUrl(URL.createObjectURL(prepared))
    } catch (error) {
      setPhotoFile(null)
      setPreviewUrl('')
      setErrors((current) => ({
        ...current,
        photo: error instanceof Error ? error.message : 'Could not prepare that photo.',
      }))
    } finally {
      setIsPreparing(false)
      event.target.value = ''
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!photoFile) nextErrors.photo = 'A photo of this zone is required.'
    if (hasDamage && !damageType) nextErrors.damageType = 'Choose the damage type.'
    if (note.length > NOTE_LIMIT) nextErrors.note = `Keep the note under ${NOTE_LIMIT} characters.`

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setIsSubmitting(true)
    try {
      const mark = await addInspectionMark(inspectionId, {
        zone: zone.id,
        hasDamage,
        damageType: hasDamage ? damageType : undefined,
        note: note.trim() || undefined,
        photo: photoFile,
      })
      onAdd(mark)
      onClose()
    } catch (error) {
      setErrors((current) => ({
        ...current,
        submit: error instanceof Error ? error.message : 'Could not add the photo.',
      }))
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="dialog-overlay"
      onClick={isSubmitting ? undefined : onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mark-dialog-title"
    >
      <div className="dialog mark-dialog" ref={dialogRef} onClick={(event) => event.stopPropagation()}>
        <header className="dialog__header">
          <div>
            <h2 id="mark-dialog-title" className="dialog__title">{zone.label}</h2>
            <p className="dialog__subtitle">Photograph this zone. The photo is dated and saved as evidence.</p>
          </div>
          <button
            type="button"
            className="dialog__close"
            onClick={onClose}
            aria-label="Close dialog"
            disabled={isSubmitting}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <form className="dialog__form mark-form" onSubmit={handleSubmit} noValidate>
          {errors.submit ? <p className="dialog__error" role="alert">{errors.submit}</p> : null}

          <div className="mark-field">
            <label className="dialog__label" htmlFor="mark-photo">Photo *</label>
            <input
              ref={fileInputRef}
              id="mark-photo"
              type="file"
              accept="image/*"
              capture="environment"
              className="mark-file"
              onChange={handlePhotoChange}
              aria-invalid={Boolean(errors.photo)}
              aria-describedby={errors.photo ? 'mark-photo-error' : 'mark-photo-help'}
            />
            <p id="mark-photo-help" className="mark-help">
              Opens the back camera on a phone. JPEG, PNG or WebP — large photos are resized before upload.
            </p>
            {isPreparing ? <p className="mark-help" role="status">Preparing photo…</p> : null}
            {previewUrl ? (
              <div className="mark-preview">
                <img src={previewUrl} alt={`Preview for ${zone.label}`} />
              </div>
            ) : null}
            {errors.photo ? <p id="mark-photo-error" className="dialog__error" role="alert">{errors.photo}</p> : null}
          </div>

          {pickupMarks.length ? (
            <div className="mark-reference">
              <h3 className="mark-reference__title">Pickup photo for this zone — frame the same shot</h3>
              <ul>
                {pickupMarks.map((mark) => (
                  <li key={mark.id}>
                    <img src={mark.photoUrl} alt={`Pickup photo of ${zone.label}`} loading="lazy" />
                    <div className="mark-reference__meta">
                      <strong>
                        {mark.hasDamage ? formatDamageType(mark.damageType) : 'No damage at pickup'}
                      </strong>
                      <span>{formatDateTime(mark.takenAt)}</span>
                      {mark.note ? <p>{mark.note}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mark-field">
            <label className="mark-toggle" htmlFor="mark-damage">
              <input
                id="mark-damage"
                type="checkbox"
                checked={hasDamage}
                onChange={(event) => {
                  setHasDamage(event.target.checked)
                  if (!event.target.checked) setDamageType('')
                  setErrors((current) => ({ ...current, damageType: '', submit: '' }))
                }}
              />
              <span>Damage is visible in this photo</span>
            </label>
          </div>

          {hasDamage ? (
            <div className="mark-field">
              <label className="dialog__label" htmlFor="mark-damage-type">Damage type *</label>
              <select
                id="mark-damage-type"
                className={errors.damageType ? 'dialog__select dialog__select--error' : 'dialog__select'}
                value={damageType}
                onChange={(event) => {
                  setDamageType(event.target.value)
                  setErrors((current) => ({ ...current, damageType: '', submit: '' }))
                }}
                aria-invalid={Boolean(errors.damageType)}
              >
                <option value="">Select damage type</option>
                {DAMAGE_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
              {errors.damageType ? <p className="dialog__error" role="alert">{errors.damageType}</p> : null}
            </div>
          ) : null}

          <div className="mark-field">
            <label className="dialog__label" htmlFor="mark-note">Note (optional)</label>
            <textarea
              id="mark-note"
              className={errors.note ? 'mark-textarea mark-textarea--error' : 'mark-textarea'}
              value={note}
              maxLength={NOTE_LIMIT}
              onChange={(event) => setNote(event.target.value)}
              placeholder="e.g. 3 cm scratch below the handle"
              aria-invalid={Boolean(errors.note)}
            />
            <span className="mark-counter">{note.length}/{NOTE_LIMIT}</span>
            {errors.note ? <p className="dialog__error" role="alert">{errors.note}</p> : null}
          </div>

          {marks.length ? (
            <div className="mark-existing">
              <h3 className="mark-existing__title">Already recorded in this zone</h3>
              <ul>
                {marks.map((mark) => (
                  <li key={mark.id}>
                    <img src={mark.photoUrl} alt={`${zone.label} photo`} loading="lazy" />
                    <div className="mark-existing__meta">
                      <strong>{mark.hasDamage ? formatDamageType(mark.damageType) : 'No damage'}</strong>
                      <span>{formatDateTime(mark.takenAt)}</span>
                      {mark.note ? <p>{mark.note}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="dialog__actions">
            <button type="button" className="dialog__btn dialog__btn--cancel" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="dialog__btn dialog__btn--primary" disabled={isSubmitting || isPreparing}>
              {isSubmitting ? 'Saving…' : 'Add photo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default MarkDialog
