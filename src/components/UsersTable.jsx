import StatusBadge from './StatusBadge'

function UsersTable({ users, onView, onEdit, onDelete }) {
  return (
    <section className="users-table-wrapper" aria-label="Users list">
      <table className="users-table">
        <thead>
          <tr>
            <th scope="col">Customer</th>
            <th scope="col">Email address</th>
            <th scope="col">Phone number</th>
            <th scope="col">Account ID</th>
            <th scope="col">Status</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr>
              <td className="users-table__cell" colSpan={6}>No users found.</td>
            </tr>
          ) : users.map((user) => (
            <tr key={user.id}>
              <td className="users-table__cell users-table__cell--name">
                {user.fullName}
              </td>
              <td className="users-table__cell">{user.email}</td>
              <td className="users-table__cell">{user.phone}</td>
              <td className="users-table__cell users-table__cell--id">{user.id}</td>
              <td className="users-table__cell">
                <StatusBadge status={user.status} />
              </td>
              <td className="users-table__cell users-table__cell--actions">
                <div className="users-table__actions">
                  <button
                    type="button"
                    className="users-table__action"
                    onClick={() => onView?.(user)}
                    aria-label={`View ${user.fullName}`}
                  >
                    View
                  </button>
                  <span className="users-table__action-sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="users-table__action"
                    onClick={() => onEdit?.(user)}
                    aria-label={`Edit ${user.fullName}`}
                  >
                    Edit
                  </button>
                  <span className="users-table__action-sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="users-table__action users-table__action--delete"
                    onClick={() => onDelete?.(user)}
                    aria-label={`Delete ${user.fullName}`}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default UsersTable