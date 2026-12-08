import FormField from './FormField'
import { usePasswordVisibility } from '../hooks/usePasswordVisibility'
import './PasswordField.css'

function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  error,
  invalid = false,
  autoComplete,
  required = false,
}) {
  const { isVisible, toggleVisibility } = usePasswordVisibility()

  return (
    <FormField
      id={id}
      name={name}
      label={label}
      type={isVisible ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      error={error}
      invalid={invalid}
      autoComplete={autoComplete}
      required={required}
      endAdornment={
        <button
          type="button"
          className="password-field__toggle"
          onClick={toggleVisibility}
          aria-pressed={isVisible}
          aria-controls={id}
          aria-label={`${isVisible ? 'Hide' : 'Show'} password`}
        >
          {isVisible ? 'Hide' : 'Show'}
        </button>
      }
    />
  )
}

export default PasswordField
