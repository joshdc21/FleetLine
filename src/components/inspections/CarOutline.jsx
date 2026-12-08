import { EXTERIOR_ZONES, getZoneMarks, getZoneTone, INSPECTION_ZONES } from '../../utils/inspections'
import './CarOutline.css'

function describeTone(tone) {
  if (tone === 'damage') return ', damage recorded'
  if (tone === 'pre-existing') return ', pre-existing damage'
  return ''
}

function ZoneButton({ zone, marks, zoneTones, zoneCounts, onSelect, variant }) {
  const zoneMarks = getZoneMarks(marks, zone.id)
  const count = zoneCounts?.[zone.id] ?? zoneMarks.length
  const tone = zoneTones?.[zone.id] ?? getZoneTone(marks, zone.id)
  const modifier = zone.compact ? ' car-zone--compact' : zone.tall ? ' car-zone--tall' : ''
  const description = count
    ? `${count} photo${count === 1 ? '' : 's'}${describeTone(tone)}`
    : 'not photographed'

  return (
    <button
      type="button"
      className={`car-zone car-zone--${tone}${variant === 'interior' ? ' car-zone--interior' : ''}${modifier}`}
      style={variant === 'interior' ? undefined : { gridArea: zone.area }}
      onClick={() => onSelect(zone.id)}
      aria-label={`${zone.label}: ${description}`}
      title={`${zone.label}: ${description}`}
    >
      <span className="car-zone__label">{zone.label}</span>
      {zone.hint ? <span className="car-zone__hint">{zone.hint}</span> : null}
      {count ? <span className="car-zone__badge">{count}</span> : null}
    </button>
  )
}

function CarOutline({ marks = [], zoneTones, zoneCounts, onSelect }) {
  const interior = INSPECTION_ZONES.find((zone) => zone.id === 'interior')

  return (
    <div className="car-outline-wrap">
      <div className="car-outline" role="group" aria-label="Car zones, seen from above">
        {EXTERIOR_ZONES.map((zone) => (
          <ZoneButton
            key={zone.id}
            zone={zone}
            marks={marks}
            zoneTones={zoneTones}
            zoneCounts={zoneCounts}
            onSelect={onSelect}
          />
        ))}
      </div>
      {interior ? (
        <ZoneButton
          zone={interior}
          marks={marks}
          zoneTones={zoneTones}
          zoneCounts={zoneCounts}
          onSelect={onSelect}
          variant="interior"
        />
      ) : null}
    </div>
  )
}

export default CarOutline
