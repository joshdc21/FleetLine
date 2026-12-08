function DriversTable({ drivers, onView, onEdit, onDelete }) {
  return (
    <section className="drivers-table-wrapper" aria-label="Drivers list">
      <table className="drivers-table">
        <thead>
          <tr>
            <th scope="col">Driver</th>
            <th scope="col">Driver ID</th>
            <th scope="col">Phone number</th>
            <th scope="col">Availability</th>
            <th scope="col">Added on</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {drivers.map((driver) => (
            <tr key={driver.id}>
              <td className="drivers-table__cell drivers-table__cell--name">
                {driver.fullName}
              </td>
              <td className="drivers-table__cell drivers-table__cell--id">{driver.id}</td>
              <td className="drivers-table__cell">{driver.phone}</td>
              <td className="drivers-table__cell">
                <span
                  className={`driver-availability driver-availability--${driver.availability.toLowerCase()}`}
                >
                  {driver.availability}
                </span>
              </td>
              <td className="drivers-table__cell">{driver.addedOn}</td>
              <td className="drivers-table__cell drivers-table__cell--actions">
                <div className="drivers-table__actions">
                  <button
                    type="button"
                    className="drivers-table__action"
                    onClick={() => onView?.(driver)}
                    aria-label={`View ${driver.fullName}`}
                  >
                    View
                  </button>
                  <span className="drivers-table__action-sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="drivers-table__action"
                    onClick={() => onEdit?.(driver)}
                    aria-label={`Edit ${driver.fullName}`}
                  >
                    Edit
                  </button>
                  <span className="drivers-table__action-sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="drivers-table__action drivers-table__action--delete"
                    onClick={() => onDelete?.(driver)}
                    aria-label={`Delete ${driver.fullName}`}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {drivers.length === 0 ? (
            <tr>
              <td className="drivers-table__empty" colSpan="6">
                No drivers match your search or filter.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </section>
  )
}

export default DriversTable