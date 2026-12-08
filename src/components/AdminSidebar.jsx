import {
  BookingsIcon,
  CarIcon,
  HomeIcon,
  LicenseIcon,
  LogoutIcon,
  MapIcon,
  ProfileIcon,
} from './NavIcons'
import './AdminSidebar.css'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', Icon: HomeIcon },
  { id: 'users', label: 'Users', Icon: ProfileIcon },
  { id: 'drivers', label: 'Drivers', Icon: ProfileIcon },
  { id: 'cars', label: 'Cars', Icon: CarIcon },
  { id: 'bookings', label: 'Bookings', Icon: BookingsIcon },
  { id: 'tracking', label: 'Live Map', Icon: MapIcon },
  { id: 'licenses', label: 'Driving Licenses', Icon: LicenseIcon },
]

function AdminSidebar({ isOpen = false, activeItem = 'dashboard', onNavigate, onLogout }) {
  return (
    <aside
      id="admin-sidebar"
      className={`admin-sidebar${isOpen ? ' admin-sidebar--open' : ''}`}
      aria-label="Admin navigation"
    >
      <div className="admin-sidebar__brand">
        <p className="admin-sidebar__logo">FLEETLINE</p>
        <p className="admin-sidebar__tagline">ADMIN WORKSPACE</p>
      </div>

      <nav className="admin-sidebar__nav">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = id === activeItem

          return (
            <button
              key={id}
              type="button"
              className={`admin-sidebar__link${
                isActive ? ' admin-sidebar__link--active' : ''
              }`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onNavigate?.(id)}
            >
              <span className="admin-sidebar__icon-frame">
                <Icon />
              </span>
              <span>{label}</span>
            </button>
          )
        })}
      </nav>

      <div className="admin-sidebar__footer">
        <button type="button" className="admin-sidebar__logout" onClick={onLogout}>
          <span className="admin-sidebar__icon-frame">
            <LogoutIcon />
          </span>
          <span>Logout</span>
        </button>
        <p className="admin-sidebar__note">Fleetline · Admin portal</p>
      </div>
    </aside>
  )
}

export default AdminSidebar
