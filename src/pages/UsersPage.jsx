import { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'
import UsersTable from '../components/UsersTable'
import UsersMetrics from '../components/UsersMetrics'
import AddUserDialog from '../components/AddUserDialog'
import EditUserDialog from '../components/EditUserDialog'
import DeleteUserDialog from '../components/DeleteUserDialog'
import { createUser, deleteUser, getAllUsers, patchUser } from '../api/userService'
import {
  USER_STATUS,
  USERS_HEADING,
  USERS_FILTER_OPTIONS,
  getPaginatedUsers,
  getUserMetrics,
  mapApiUser,
} from '../utils/usersData'
import './UsersPage.css'

const PAGE_SIZE = 7

function UsersPage({ session, onNavigate, onLogout, users = [], setUsers, setUsersError, usersLoading, usersError, initialAction, onActionHandled }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [deletingUser, setDeletingUser] = useState(null)

  // Handle initial action from detail page
  useEffect(() => {
    if (!usersLoading && initialAction && initialAction.userId) {
      const user = users.find((item) => item.id === initialAction.userId)
      if (user) {
        if (initialAction.type === 'edit') {
          setEditingUser(user)
        } else if (initialAction.type === 'delete') {
          setDeletingUser(user)
        }
      }
      onActionHandled?.()
    }
  }, [initialAction, onActionHandled, users, usersLoading])

  const pagination = getPaginatedUsers({
    users,
    page,
    pageSize: PAGE_SIZE,
    search,
    status: statusFilter,
  })

  const { items, total, totalPages, showingStart, showingEnd } = pagination
  const userMetrics = getUserMetrics(users).map((metric) =>
    usersLoading || usersError
      ? { ...metric, value: '—', caption: usersError ? 'Unable to load users' : 'Loading users…' }
      : metric
  )

  function handleSearchChange(value) {
    setSearch(value)
    setPage(1)
  }

  function handleStatusChange(value) {
    setStatusFilter(value)
    setPage(1)
  }

  function handlePageChange(newPage) {
    setPage(newPage)
  }

  function handleOpenAdd() {
    setIsAddOpen(true)
  }

  async function handleRefresh() {
    setIsRefreshing(true)
    try {
      const response = await getAllUsers()
      if (!Array.isArray(response)) {
        throw new Error('The users API returned an invalid response.')
      }
      setUsers(response.map(mapApiUser))
      setUsersError('')
    } catch (error) {
      setUsersError(error instanceof Error ? error.message : 'Unable to load users.')
    } finally {
      setIsRefreshing(false)
    }
  }

  function handleCloseAdd() {
    setIsAddOpen(false)
  }

  function handleOpenEdit(user) {
    setEditingUser(user)
  }

  function handleCloseEdit() {
    setEditingUser(null)
  }

  function handleOpenDelete(user) {
    setDeletingUser(user)
  }

  function handleCloseDelete() {
    setDeletingUser(null)
  }

  async function handleAddSubmit(formData) {
    await createUser({
      name: formData.fullName.trim(),
      email: formData.email.trim(),
      phoneNumber: formData.phone.trim(),
      password: formData.password,
    })
    setIsAddOpen(false)

    try {
      const response = await getAllUsers()
      if (!Array.isArray(response)) {
        throw new Error('The users API returned an invalid response.')
      }
      setUsers(response.map(mapApiUser))
      setUsersError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
      setUsersError(`User was created, but the list could not be refreshed: ${message}`)
    }
  }

  async function handleEditSubmit(formData) {
    await patchUser(formData.id, {
      name: formData.fullName.trim(),
      email: formData.email.trim(),
      phoneNumber: formData.phone.trim(),
      isActive: formData.status === 'Active',
    })
    setEditingUser(null)

    try {
      const response = await getAllUsers()
      if (!Array.isArray(response)) {
        throw new Error('The users API returned an invalid response.')
      }
      setUsers(response.map(mapApiUser))
      setUsersError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
      setUsersError(`User was updated, but the list could not be refreshed: ${message}`)
    }
  }

  async function handleDeleteConfirm() {
    if (!deletingUser) return

    await deleteUser(deletingUser.id)
    setUsers((currentUsers) => currentUsers.filter((user) => user.id !== deletingUser.id))
    setDeletingUser(null)

    try {
      const response = await getAllUsers()
      if (!Array.isArray(response)) {
        throw new Error('The users API returned an invalid response.')
      }
      setUsers(response.map(mapApiUser))
      setUsersError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
      setUsersError(`User was deleted, but the list could not be refreshed: ${message}`)
    }
  }

  async function handleDisableUser() {
    if (!deletingUser) return

    const disabledUserId = deletingUser.id
    await patchUser(disabledUserId, { isActive: false })

    setUsers((currentUsers) => currentUsers.map((user) => (
      user.id === disabledUserId ? { ...user, status: USER_STATUS.INACTIVE } : user
    )))
    setDeletingUser(null)

    try {
      const response = await getAllUsers()
      if (!Array.isArray(response)) {
        throw new Error('The users API returned an invalid response.')
      }
      setUsers(response.map(mapApiUser))
      setUsersError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
      setUsersError(`User was disabled, but the list could not be refreshed: ${message}`)
    }
  }

  return (
    <AdminLayout
      session={session}
      activeItem="users"
      currentPage="Users"
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <header className="users-heading">
        <div className="users-heading__text">
          <h1 className="users-heading__title">{USERS_HEADING.title}</h1>
          <p className="users-heading__subtitle">{USERS_HEADING.subtitle}</p>
        </div>
        <div className="users-heading__actions">
          <button
            type="button"
            className="users-heading__refresh"
            onClick={handleRefresh}
            disabled={usersLoading || isRefreshing}
          >
            {isRefreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button type="button" className="users-heading__action" onClick={handleOpenAdd}>
            +  Add user
          </button>
        </div>
      </header>

      <UsersMetrics metrics={userMetrics} />
      {usersLoading ? <p role="status">Loading users…</p> : null}
      {usersError ? <p role="alert">Unable to load users: {usersError}</p> : null}

      <section className="users-toolbar" aria-label="Search and filters">
        <div className="users-toolbar__search">
          <svg className="users-toolbar__search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
            <path d="M16 16l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            className="users-toolbar__search-input"
            placeholder="Search users…"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            aria-label="Search users"
          />
        </div>

        <select
          className="users-toolbar__filter"
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          aria-label="Filter by status"
        >
          {USERS_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </section>

      <UsersTable
        users={items}
        onView={(user) => onNavigate('user-detail', user.id)}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
      />

      <nav className="users-pagination" aria-label="Pagination">
        <p className="users-pagination__info">
          Showing {showingStart}–{showingEnd} of {total} records
        </p>
        <div className="users-pagination__controls">
          <button
            type="button"
            className="users-pagination__btn"
            disabled={page === 1}
            onClick={() => handlePageChange(page - 1)}
            aria-label="Previous page"
          >
            ‹ Previous
          </button>
          {Array.from({ length: Math.min(3, totalPages) }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              className={`users-pagination__page${p === page ? ' users-pagination__page--active' : ''}`}
              onClick={() => handlePageChange(p)}
              aria-label={`Page ${p}`}
              aria-current={p === page ? 'page' : undefined}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            className="users-pagination__btn"
            disabled={page === totalPages}
            onClick={() => handlePageChange(page + 1)}
            aria-label="Next page"
          >
            Next ›
          </button>
        </div>
      </nav>

      {isAddOpen && (
        <AddUserDialog onSubmit={handleAddSubmit} onCancel={handleCloseAdd} />
      )}

      {editingUser && (
        <EditUserDialog user={editingUser} onSubmit={handleEditSubmit} onCancel={handleCloseEdit} />
      )}

      {deletingUser && (
        <DeleteUserDialog user={deletingUser} onConfirm={handleDeleteConfirm} onSoftDelete={handleDisableUser} onCancel={handleCloseDelete} />
      )}
    </AdminLayout>
  )
}

export default UsersPage