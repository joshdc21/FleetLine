import './BrandPanel.css'

function BrandPanel() {
  return (
    <aside className="brand-panel" aria-label="Fleetline admin workspace">
      <div className="brand-panel__identity">
        <p className="brand-panel__wordmark">FLEETLINE</p>
        <p className="brand-panel__workspace">ADMIN WORKSPACE</p>
      </div>

      <div className="brand-panel__message">
        <p className="brand-panel__headline">
          Every rental.
          <br />
          One clear workspace.
        </p>
        <p className="brand-panel__body">
          Your customers, drivers, cars, and bookings.
          <br />
          Organized in one place.
        </p>
      </div>

      <p className="brand-panel__footer">
        {'FLEETLINE  /  CAR RENTAL MANAGEMENT'}
      </p>
    </aside>
  )
}

export default BrandPanel
