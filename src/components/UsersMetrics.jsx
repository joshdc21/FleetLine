import MetricCard from './MetricCard'

function UsersMetrics({ metrics }) {
  return (
    <section className="users-metrics" aria-label="User metrics">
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

export default UsersMetrics