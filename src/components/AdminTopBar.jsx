import adminProfilePhoto from '../assets/admin/admin-profile.png'
import './AdminTopBar.css'

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

function AdminTopBar({
  userName,
  userRole,
  currentPage = 'Dashboard',
  isSidebarOpen = false,
  onMenuToggle,
}) {
  return (
    <header className="admin-topbar">
      <div className="admin-topbar__start">
        <button
          type="button"
          className="admin-topbar__menu"
          aria-label={isSidebarOpen ? 'Close navigation' : 'Open navigation'}
          aria-controls="admin-sidebar"
          aria-expanded={isSidebarOpen}
          onClick={onMenuToggle}
        >
          <MenuIcon />
        </button>

        <nav className="admin-breadcrumb" aria-label="Breadcrumb">
          <span className="admin-breadcrumb__root">Workspace</span>
          <span className="admin-breadcrumb__separator" aria-hidden="true">
            /
          </span>
          <span className="admin-breadcrumb__current" aria-current="page">
            {currentPage}
          </span>
        </nav>
      </div>

      <div className="admin-profile">
        <div className="admin-profile__identity">
          <p className="admin-profile__name">{userName}</p>
          <p className="admin-profile__role">{userRole}</p>
        </div>
        <img
          className="admin-profile__photo"
          src={adminProfilePhoto}
          alt=""
          width="36"
          height="36"
        />
      </div>
    </header>
  )
}

export default AdminTopBar
