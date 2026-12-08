import FormErrorBanner from './FormErrorBanner'
import FormField from './FormField'
import PasswordField from './PasswordField'
import PrimaryButton from './PrimaryButton'
import { useAdminLogin } from '../hooks/useAdminLogin'
import { INVALID_CREDENTIALS_MESSAGE } from '../api/adminAuth'
import './AdminLoginForm.css'

function AdminLoginForm({ onLoginSuccess }) {
  const {
    values,
    errors,
    authError,
    authErrorMessage,
    invalidCredentials,
    isSubmitting,
    statusMessage,
    handleChange,
    handleSubmit,
  } = useAdminLogin(onLoginSuccess)

  const passwordError =
    errors.password ||
    (invalidCredentials ? INVALID_CREDENTIALS_MESSAGE : undefined)

  return (
    <div className="login-panel">
      <header className="login-panel__heading">
        <p className="login-panel__eyebrow">ADMIN PORTAL</p>
        <h1 className="login-panel__title">Welcome back</h1>
        <p className="login-panel__description">
          Sign in to manage your rental workspace.
        </p>
      </header>

      <form className="login-panel__form" onSubmit={handleSubmit} noValidate>
        {authError ? (
          <FormErrorBanner
            title="Unable to sign in"
            message={authErrorMessage}
          />
        ) : null}

        <FormField
          id="admin-username"
          name="username"
          label="Username"
          value={values.username}
          onChange={handleChange}
          error={errors.username}
          invalid={invalidCredentials}
          autoComplete="username"
          required
        />

        <PasswordField
          id="admin-password"
          name="password"
          label="Password"
          value={values.password}
          onChange={handleChange}
          error={passwordError}
          invalid={invalidCredentials}
          autoComplete="current-password"
          required
        />

        <PrimaryButton type="submit" isLoading={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Log in'}
        </PrimaryButton>

        {statusMessage ? (
          <p className="login-panel__status" role="status" aria-live="polite">
            {statusMessage}
          </p>
        ) : null}
      </form>

      <footer className="login-panel__guidance">
        <p className="login-panel__guidance-title">
          For authorized administrators only
        </p>
        <p className="login-panel__guidance-note">
          Need access? Contact your system administrator.
        </p>
      </footer>
    </div>
  )
}

export default AdminLoginForm
