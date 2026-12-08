import AdminLayout from '../components/AdminLayout'
import StatusBadge from '../components/StatusBadge'
import './UserDetailPage.css'

function UserDetailPage({ session, onNavigate, onLogout, userId, users = [], usersLoading, usersError }) {
  const user = users.find((item) => item.id === userId)

  if (usersLoading || usersError || !user) {
    const title = usersLoading ? 'Loading user…' : usersError ? 'Unable to load user' : 'User not found'
    return (
      <AdminLayout
        session={session}
        activeItem="users"
        currentPage={title}
        onNavigate={onNavigate}
        onLogout={onLogout}
      >
        <div className="user-detail__not-found">
          <h1>{title}</h1>
          <p>
            {usersLoading
              ? 'Loading customer details…'
              : usersError || `No user with ID ${userId} exists.`}
          </p>
          <button type="button" className="user-detail__back" onClick={() => onNavigate('users')}>
            ← Back to users
          </button>
        </div>
      </AdminLayout>
    )
  }

  function handleBack() {
    onNavigate('users')
  }

  function handleEdit() {
    onNavigate('edit-user', userId)
  }

  function handleDelete() {
    onNavigate('delete-user', userId)
  }

  return (
    <AdminLayout
      session={session}
      activeItem="users"
      currentPage={user.fullName}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <div className="user-detail">
        <button type="button" className="user-detail__back" onClick={handleBack}>
          ←  Back to users
        </button>

        <header className="user-detail__header">
          <div className="user-detail__title-block">
            <h1 className="user-detail__name">{user.fullName}</h1>
            <span className="user-detail__id">{user.id}</span>
          </div>
          <div className="user-detail__actions">
            <button type="button" className="user-detail__btn user-detail__btn--delete" onClick={handleDelete}>
              Delete user
            </button>
            <button type="button" className="user-detail__btn user-detail__btn--edit" onClick={handleEdit}>
              Edit user
            </button>
          </div>
        </header>

        <div className="user-detail__grid">
          <section className="user-detail__info" aria-labelledby="info-title">
            <h2 id="info-title" className="user-detail__section-title">Customer information</h2>

            <div className="user-detail__field-row">
              <div className="user-detail__field">
                <span className="user-detail__label">Full name</span>
                <span className="user-detail__value">{user.fullName}</span>
              </div>
              <div className="user-detail__field">
                <span className="user-detail__label">Email address</span>
                <span className="user-detail__value">{user.email}</span>
              </div>
            </div>

            <div className="user-detail__field-row">
              <div className="user-detail__field">
                <span className="user-detail__label">Phone number</span>
                <span className="user-detail__value">{user.phone}</span>
              </div>
            </div>

            <div className="user-detail__field-row">
              <div className="user-detail__field">
                <span className="user-detail__label">Account status</span>
                <span className="user-detail__value">
                  <StatusBadge status={user.status} />
                </span>
              </div>
              <div className="user-detail__field">
                <span className="user-detail__label">Account ID</span>
                <span className="user-detail__value user-detail__value--id">{user.id}</span>
              </div>
            </div>
          </section>

          <aside className="user-detail__context" aria-labelledby="context-title">
            <div className="user-detail__context-card">
              <h2 id="context-title" className="user-detail__section-title">Customer accounts</h2>

              <StatusBadge status={user.status} className="user-detail__status-badge" />

              <p className="user-detail__context-desc">
                Keep contact details accurate so rental assignments stay connected to the right customer.
              </p>

              <dl className="user-detail__context-list">
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Member since</dt>
                  <dd className="user-detail__context-value">{user.memberSince}</dd>
                </div>
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Total bookings</dt>
                  <dd className="user-detail__context-value">{user.totalBookings}</dd>
                </div>
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Driving license</dt>
                  <dd className="user-detail__context-value">{user.drivingLicense}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </AdminLayout>
  )
}

export default UserDetailPage