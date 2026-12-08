import './FormErrorBanner.css'

function FormErrorBanner({ title, message }) {
  return (
    <div className="form-error-banner" role="alert">
      <p className="form-error-banner__title">{title}</p>
      <p className="form-error-banner__message">{message}</p>
    </div>
  )
}

export default FormErrorBanner
