import './PrimaryButton.css'

function PrimaryButton({ type = 'button', children, isLoading = false }) {
  return (
    <button
      type={type}
      className="primary-button"
      disabled={isLoading}
      aria-busy={isLoading || undefined}
    >
      {children}
    </button>
  )
}

export default PrimaryButton
