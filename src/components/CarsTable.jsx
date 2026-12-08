function CarsTable({ cars, onView, onEdit, onDelete }) {
  return (
    <section className="cars-table-wrapper" aria-label="Cars list">
      <table className="cars-table">
        <thead>
          <tr>
            <th scope="col">Car model</th>
            <th scope="col">License plate</th>
            <th scope="col">Color</th>
            <th scope="col">Size</th>
            <th scope="col">Fuel type</th>
            <th scope="col">Available</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {cars.map((car) => (
            <tr key={car.licensePlate}>
              <td className="cars-table__cell cars-table__cell--model">
                {car.carModel}
              </td>
              <td className="cars-table__cell cars-table__cell--license-plate">{car.licensePlate}</td>
              <td className="cars-table__cell cars-table__cell--color">{car.color}</td>
              <td className="cars-table__cell cars-table__cell--size">{car.size}</td>
              <td className="cars-table__cell cars-table__cell--fuel-type">{car.fuelType}</td>
              <td className="cars-table__cell">
                <span
                  className={`cars-table__active-status cars-table__active-status--${car.is_active}`}
                >
                  {String(car.is_active)}
                </span>
              </td>
              <td className="cars-table__cell cars-table__cell--actions">
                <div className="cars-table__actions">
                  <button
                    type="button"
                    className="cars-table__action"
                    onClick={() => onView?.(car)}
                    aria-label={`View ${car.carModel}`}
                  >
                    View
                  </button>
                  <span className="cars-table__action-sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="cars-table__action"
                    onClick={() => onEdit?.(car)}
                    aria-label={`Edit ${car.carModel}`}
                  >
                    Edit
                  </button>
                  <span className="cars-table__action-sep" aria-hidden="true" />
                  <button
                    type="button"
                    className="cars-table__action cars-table__action--delete"
                    onClick={() => onDelete?.(car)}
                    aria-label={`Delete ${car.carModel}`}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {cars.length === 0 ? (
            <tr>
              <td className="cars-table__empty" colSpan="7">
                No cars match your search or filter.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </section>
  )
}

export default CarsTable