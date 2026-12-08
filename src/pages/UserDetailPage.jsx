import { useEffect, useState } from 'react'
import AdminLayout from '../components/AdminLayout'
import StatusBadge from '../components/StatusBadge'
import { getUserById, patchUser } from '../api/userService'
import { USER_STATUS, mapApiUser } from '../utils/usersData'
import { formatDateOnly, formatDateTime } from '../utils/bookingsData'
import './UserDetailPage.css'

const DOCUMENT_LABELS = {
  ktp: 'KTP (national ID)',
  sim: 'Driving licence',
  passport: 'Passport',
}

function formatDocumentType(type) {
  if (!type) return 'Document'
  return DOCUMENT_LABELS[String(type).toLowerCase()] ?? String(type).toUpperCase()
}

function UserDetailPage({ session, onNavigate, onLogout, userId, setUsers }) {
  const [detailState, setDetailState] = useState({ userId: null, user: null, error: '' })
  const [reloadKey, setReloadKey] = useState(0)
  const [isToggling, setIsToggling] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let cancelled = false

    getUserById(userId)
      .then((response) => {
        if (cancelled) return
        setDetailState({ userId, user: mapApiUser(response), error: '' })
      })
      .catch((error) => {
        if (cancelled) return
        setDetailState({
          userId,
          user: null,
          error: error instanceof Error ? error.message : 'Unable to load this customer.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [userId, reloadKey])

  const isLoading = detailState.userId !== userId
  const user = isLoading ? null : detailState.user
  const loadError = isLoading ? '' : detailState.error

  function handleBack() {
    onNavigate('users')
  }

  function handleEdit() {
    onNavigate('edit-user', userId)
  }

  function handleDelete() {
    onNavigate('delete-user', userId)
  }

  function handleRetry() {
    setDetailState({ userId: null, user: null, error: '' })
    setReloadKey((key) => key + 1)
  }

  async function handleToggleActive() {
    if (!user || isToggling) return

    const nextActive = !user.isActive
    setIsToggling(true)
    setActionError('')

    try {
      await patchUser(user.id, { isActive: nextActive })

      const updatedUser = {
        ...user,
        isActive: nextActive,
        status: nextActive ? USER_STATUS.ACTIVE : USER_STATUS.INACTIVE,
      }

      setDetailState({ userId, user: updatedUser, error: '' })
      setUsers?.((current) => current.map((item) => (
        item.id === updatedUser.id ? { ...item, ...updatedUser } : item
      )))
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : `Could not ${nextActive ? 'enable' : 'disable'} this account.`
      )
    } finally {
      setIsToggling(false)
    }
  }

  if (isLoading || loadError || !user) {
    const title = isLoading ? 'Loading user…' : loadError ? 'Unable to load user' : 'User not found'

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
            {isLoading
              ? 'Loading customer details…'
              : loadError || `No user with ID ${userId} exists.`}
          </p>
          <div className="user-detail__not-found-actions">
            {!isLoading && loadError ? (
              <button type="button" className="user-detail__back" onClick={handleRetry}>
                Try again
              </button>
            ) : null}
            <button type="button" className="user-detail__back" onClick={handleBack}>
              ← Back to users
            </button>
          </div>
        </div>
      </AdminLayout>
    )
  }

  const licence = user.drivingLicenseObject
  const bookings = user.bookings ?? { total: user.totalBookings ?? 0, active: 0 }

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
            <span className="user-detail__id">Customer #{user.id}</span>
          </div>
          <div className="user-detail__actions">
            <button
              type="button"
              className="user-detail__btn user-detail__btn--soft"
              onClick={handleToggleActive}
              disabled={isToggling}
            >
              {isToggling
                ? 'Saving…'
                : user.isActive ? 'Disable account' : 'Enable account'}
            </button>
            <button type="button" className="user-detail__btn user-detail__btn--delete" onClick={handleDelete}>
              Delete user
            </button>
            <button type="button" className="user-detail__btn user-detail__btn--edit" onClick={handleEdit}>
              Edit user
            </button>
          </div>
        </header>

        {actionError ? <p className="user-detail__alert" role="alert">{actionError}</p> : null}

        <div className="user-detail__grid">
          <div className="user-detail__stack">
            <section className="user-detail__info" aria-labelledby="info-title">
              <h2 id="info-title" className="user-detail__section-title">Customer information</h2>

              <div className="user-detail__field-row">
                <div className="user-detail__field">
                  <span className="user-detail__label">Full name</span>
                  <span className="user-detail__value">{user.fullName}</span>
                </div>
                <div className="user-detail__field">
                  <span className="user-detail__label">Email address</span>
                  <span className="user-detail__value">{user.email || '—'}</span>
                </div>
              </div>

              <div className="user-detail__field-row">
                <div className="user-detail__field">
                  <span className="user-detail__label">Phone number</span>
                  <span className="user-detail__value">{user.phone || '—'}</span>
                </div>
                <div className="user-detail__field">
                  <span className="user-detail__label">Account status</span>
                  <span className="user-detail__value">
                    <StatusBadge status={user.status} />
                  </span>
                </div>
              </div>

              <div className="user-detail__field-row">
                <div className="user-detail__field">
                  <span className="user-detail__label">Member since</span>
                  <span className="user-detail__value">
                    {user.createdAt ? formatDateOnly(user.createdAt) : '—'}
                  </span>
                </div>
                <div className="user-detail__field">
                  <span className="user-detail__label">Last updated</span>
                  <span className="user-detail__value">
                    {user.updatedAt ? formatDateTime(user.updatedAt) : '—'}
                  </span>
                </div>
              </div>

              <div className="user-detail__field-row">
                <div className="user-detail__field">
                  <span className="user-detail__label">Sign-in</span>
                  <span className="user-detail__value">
                    {user.hasPassword ? 'Password set' : 'No password'}
                    {user.googleLinked ? ' · Google linked' : ''}
                  </span>
                </div>
              </div>
            </section>

            <section className="user-detail__info" aria-labelledby="identity-title">
              <h2 id="identity-title" className="user-detail__section-title">Identity documents</h2>

              {user.identityDocuments.length === 0 ? (
                <p className="user-detail__muted">No identity documents on file.</p>
              ) : (
                <ul className="user-doc-list">
                  {user.identityDocuments.map((document) => (
                    <li className="user-doc" key={document.id ?? `${document.type}-${document.number}`}>
                      <div className="user-doc__body">
                        <p className="user-doc__type">{formatDocumentType(document.type)}</p>
                        <dl className="user-doc__meta">
                          <div>
                            <dt>Number</dt>
                            <dd>{document.number || '—'}</dd>
                          </div>
                          <div>
                            <dt>Issuing country</dt>
                            <dd>{document.issuingCountry || '—'}</dd>
                          </div>
                          <div>
                            <dt>Expires</dt>
                            <dd>{document.expiryDate ? formatDateOnly(document.expiryDate) : 'No expiry'}</dd>
                          </div>
                          <div>
                            <dt>Status</dt>
                            <dd>{document.isActive === false ? 'Inactive' : 'Active'}</dd>
                          </div>
                        </dl>
                      </div>
                      {document.photoUrl ? (
                        <a
                          className="user-doc__photo"
                          href={document.photoUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open the document photo full size"
                        >
                          <img
                            src={document.photoUrl}
                            alt={`${formatDocumentType(document.type)} for ${user.fullName}`}
                            loading="lazy"
                          />
                        </a>
                      ) : (
                        <p className="user-doc__no-photo">No photo</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="user-detail__info" aria-labelledby="licence-title">
              <h2 id="licence-title" className="user-detail__section-title">Driving licence</h2>

              {!licence ? (
                <p className="user-detail__muted">No driving licence on file.</p>
              ) : (
                <div className="user-license">
                  <div className="user-detail__field-row">
                    <div className="user-detail__field">
                      <span className="user-detail__label">Licence number</span>
                      <span className="user-detail__value">{licence.number || '—'}</span>
                    </div>
                    <div className="user-detail__field">
                      <span className="user-detail__label">Issuing country</span>
                      <span className="user-detail__value">{licence.issuingCountry || '—'}</span>
                    </div>
                  </div>
                  <div className="user-detail__field-row">
                    <div className="user-detail__field">
                      <span className="user-detail__label">Issued</span>
                      <span className="user-detail__value">
                        {licence.issueDate ? formatDateOnly(licence.issueDate) : '—'}
                      </span>
                    </div>
                    <div className="user-detail__field">
                      <span className="user-detail__label">Expires</span>
                      <span className="user-detail__value">
                        {licence.expiryDate ? formatDateOnly(licence.expiryDate) : '—'}
                      </span>
                    </div>
                  </div>
                  {licence.photoUrl ? (
                    <a
                      className="user-license__photo"
                      href={licence.photoUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Open the licence photo full size"
                    >
                      <img
                        src={licence.photoUrl}
                        alt={`Driving licence for ${user.fullName}`}
                        loading="lazy"
                      />
                    </a>
                  ) : (
                    <p className="user-detail__muted">No licence photo on file.</p>
                  )}
                </div>
              )}
            </section>
          </div>

          <aside className="user-detail__context" aria-labelledby="context-title">
            <div className="user-detail__context-card">
              <h2 id="context-title" className="user-detail__section-title">Account summary</h2>

              <StatusBadge status={user.status} />

              <p className="user-detail__context-desc">
                Keep contact details accurate so rental assignments stay connected to the right customer.
              </p>

              <dl className="user-detail__context-list">
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Total bookings</dt>
                  <dd className="user-detail__context-value">{bookings.total}</dd>
                </div>
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Active bookings</dt>
                  <dd className="user-detail__context-value">{bookings.active}</dd>
                </div>
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Member since</dt>
                  <dd className="user-detail__context-value">
                    {user.createdAt ? formatDateOnly(user.createdAt) : '—'}
                  </dd>
                </div>
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Driving licence</dt>
                  <dd className="user-detail__context-value">{user.drivingLicense || '—'}</dd>
                </div>
                <div className="user-detail__context-item">
                  <dt className="user-detail__context-label">Account ID</dt>
                  <dd className="user-detail__context-value user-detail__value--id">{user.id}</dd>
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
