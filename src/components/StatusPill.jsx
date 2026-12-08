import './StatusPill.css'

function StatusPill({ status }) {
  const statusClass = status.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return <span className={`status-pill status-pill--${statusClass}`}>{status}</span>
}

export default StatusPill
