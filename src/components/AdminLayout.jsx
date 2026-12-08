import { useEffect, useState } from 'react'
import AdminSidebar from './AdminSidebar'
import AdminTopBar from './AdminTopBar'
import LogoutConfirmDialog from './LogoutConfirmDialog'
import './AdminLayout.css'

function AdminLayout({
  session,
  activeItem = 'dashboard',
  currentPage = 'Dashboard',
  onNavigate,
  onLogout,
  children,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isLogoutOpen, setIsLogoutOpen] = useState(false)

  useEffect(() => {
    if (!isSidebarOpen) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape') setIsSidebarOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSidebarOpen])

  function handleNavigate(itemId) {
    setIsSidebarOpen(false)
    onNavigate?.(itemId)
  }

  function handleLogoutRequest() {
    setIsSidebarOpen(false)
    setIsLogoutOpen(true)
  }

  function handleLogoutConfirm() {
    setIsLogoutOpen(false)
    onLogout?.()
  }

  return (
    <div className="admin-shell">
      <AdminSidebar
        isOpen={isSidebarOpen}
        activeItem={activeItem}
        onNavigate={handleNavigate}
        onLogout={handleLogoutRequest}
      />

      {isSidebarOpen ? (
        <button
          type="button"
          className="admin-shell__scrim"
          aria-label="Close navigation"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      <div className="admin-workspace">
        <AdminTopBar
          userName={session?.admin?.name ?? 'Ananya Rao'}
          userRole={session?.admin?.role ?? 'Administrator'}
          currentPage={currentPage}
          isSidebarOpen={isSidebarOpen}
          onMenuToggle={() => setIsSidebarOpen((open) => !open)}
        />

        <main className="admin-page">{children}</main>
      </div>

      {isLogoutOpen ? (
        <LogoutConfirmDialog
          onConfirm={handleLogoutConfirm}
          onCancel={() => setIsLogoutOpen(false)}
        />
      ) : null}
    </div>
  )
}

export default AdminLayout
