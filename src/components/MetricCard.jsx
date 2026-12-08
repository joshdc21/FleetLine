import './MetricCard.css'

function MetricCard({ label, value, caption }) {
  return (
    <article className="metric-card">
      <p className="metric-card__label">{label}</p>
      <p className="metric-card__value">{value}</p>
      <p className="metric-card__caption">{caption}</p>
    </article>
  )
}

export default MetricCard
