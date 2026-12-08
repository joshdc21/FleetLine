import './FormField.css'

function FormField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  error,
  invalid = false,
  autoComplete,
  placeholder,
  endAdornment,
  required = false,
}) {
  const errorId = `${id}-error`
  const isInvalid = Boolean(error) || invalid

  return (
    <div className="form-field">
      <label className="form-field__label" htmlFor={id}>
        {label}
      </label>

      <div
        className={`form-field__control${
          isInvalid ? ' form-field__control--error' : ''
        }`}
      >
        <input
          id={id}
          name={name}
          className="form-field__input"
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={isInvalid ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        {endAdornment}
      </div>

      {error ? (
        <p className="form-field__error" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  )
}

export default FormField
