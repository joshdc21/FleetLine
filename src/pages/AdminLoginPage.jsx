import AdminLoginForm from '../components/AdminLoginForm'
import BrandPanel from '../components/BrandPanel'
import './AdminLoginPage.css'

function AdminLoginPage({ onLoginSuccess }) {
  return (
    <main className="admin-login">
      <BrandPanel />

      <section className="admin-login__content" aria-label="Administrator sign in">
        <AdminLoginForm onLoginSuccess={onLoginSuccess} />
      </section>
    </main>
  )
}

export default AdminLoginPage
