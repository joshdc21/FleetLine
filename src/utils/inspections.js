// Zone names come from FRONTEND-ADMIN.md section 3. They are side-neutral
// (driver side / passenger side) so they work for any steering side.
export const INSPECTION_ZONES = [
  { id: 'front_bumper', label: 'Front bumper', area: 'bumper' },
  { id: 'hood', label: 'Hood', area: 'hood' },
  { id: 'driver_mirror', label: 'Driver mirror', area: 'mirror-left', compact: true },
  { id: 'windshield', label: 'Windshield', area: 'windshield' },
  { id: 'passenger_mirror', label: 'Passenger mirror', area: 'mirror-right', compact: true },
  { id: 'driver_door', label: 'Driver door', area: 'door-left', tall: true },
  { id: 'roof', label: 'Roof', area: 'roof', tall: true },
  { id: 'passenger_door', label: 'Passenger door', area: 'door-right', tall: true },
  { id: 'rear_driver_door', label: 'Rear driver door', area: 'rear-left', tall: true },
  { id: 'rear_passenger_door', label: 'Rear passenger door', area: 'rear-right', tall: true },
  { id: 'trunk', label: 'Trunk', area: 'trunk' },
  { id: 'rear_bumper', label: 'Rear bumper', area: 'rear-bumper' },
  { id: 'interior', label: 'Interior', area: 'interior', hint: 'Seats, dashboard' },
]

export const EXTERIOR_ZONES = INSPECTION_ZONES.filter((zone) => zone.id !== 'interior')

export const DAMAGE_TYPES = [
  { value: 'scratch', label: 'Scratch' },
  { value: 'dent', label: 'Dent' },
  { value: 'crack', label: 'Crack' },
  { value: 'stain', label: 'Stain' },
  { value: 'other', label: 'Other' },
]

export const ZONE_COUNT = INSPECTION_ZONES.length

export function formatDamageType(value) {
  const match = DAMAGE_TYPES.find((type) => type.value === value)
  if (match) return match.label
  if (!value) return ''
  return String(value).replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function getZoneMarks(marks = [], zoneId) {
  return marks.filter((mark) => mark.zone === zoneId)
}

// Colour rules from the guide: damage = red, photographed and intact = green,
// untouched = grey.
export function getZoneTone(marks = [], zoneId) {
  const zoneMarks = getZoneMarks(marks, zoneId)
  if (!zoneMarks.length) return 'empty'
  return zoneMarks.some((mark) => mark.hasDamage) ? 'damage' : 'ok'
}

export function getPhotographedZoneCount(marks = []) {
  return INSPECTION_ZONES.filter((zone) => getZoneMarks(marks, zone.id).length > 0).length
}

export function getDamagedZoneCount(marks = []) {
  return INSPECTION_ZONES.filter(
    (zone) => getZoneMarks(marks, zone.id).some((mark) => mark.hasDamage)
  ).length
}

export function getDamagedZoneIds(marks = []) {
  return new Set(
    INSPECTION_ZONES
      .filter((zone) => getZoneMarks(marks, zone.id).some((mark) => mark.hasDamage))
      .map((zone) => zone.id)
  )
}

// Same rules the compare endpoint uses: damage flagged at pickup is
// pre-existing, damage flagged only at return is new.
export function getZoneComparison(pickupMarks = [], returnMarks = []) {
  const pickupDamaged = getDamagedZoneIds(pickupMarks)
  const returnDamaged = getDamagedZoneIds(returnMarks)

  return {
    preExisting: INSPECTION_ZONES.filter((zone) => pickupDamaged.has(zone.id)),
    newDamage: INSPECTION_ZONES.filter(
      (zone) => returnDamaged.has(zone.id) && !pickupDamaged.has(zone.id)
    ),
    clear: INSPECTION_ZONES.filter(
      (zone) => !pickupDamaged.has(zone.id) && !returnDamaged.has(zone.id)
    ),
  }
}

export const COMPARE_STATUS_LABELS = {
  pre_existing: 'Pre-existing',
  new_damage: 'New damage',
  clear: 'Clear',
}

export function formatCompareStatus(status) {
  const key = String(status ?? '').trim().toLowerCase()
  if (COMPARE_STATUS_LABELS[key]) return COMPARE_STATUS_LABELS[key]
  if (!key) return 'Clear'
  return key.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function getCompareTone(status, photoCount = 0) {
  const key = String(status ?? '').trim().toLowerCase()
  if (key === 'pre_existing') return 'pre-existing'
  if (key === 'new_damage') return 'damage'
  return photoCount > 0 ? 'ok' : 'empty'
}

// The compare endpoint already returns all zones, but enforce the documented
// order and tolerate missing groups so the outline always renders fully.
export function getCompareZoneRows(apiZones = []) {
  const byZone = new Map(
    apiZones
      .filter((zone) => zone && typeof zone.zone === 'string')
      .map((zone) => [zone.zone, zone])
  )

  return INSPECTION_ZONES.map((zone) => {
    const match = byZone.get(zone.id)
    return {
      ...zone,
      status: typeof match?.status === 'string' ? match.status : 'clear',
      pickup: Array.isArray(match?.pickup) ? match.pickup : [],
      return: Array.isArray(match?.return) ? match.return : [],
    }
  })
}
