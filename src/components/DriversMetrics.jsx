import MetricCard from './MetricCard'

function DriversMetrics({ metrics }) {
  return (
    <section className="drivers-metrics" aria-label="Driver metrics">
      {metrics.map((metric) => (
        <MetricCard
          key={metric.id}
          label={metric.label}
          value={metric.value}
          caption={metric.caption}
        />
      ))}
    </section>
  )
}

export default DriversMetrics