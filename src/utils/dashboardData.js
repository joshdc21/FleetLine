export const DASHBOARD_HEADING = {
  title: 'Your fleet, at a glance',
}

export function getDashboardSubtitle(date = new Date()) {
  const formattedDate = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)

  return `${formattedDate} · Here’s what’s happening today.`
}

export const OVERVIEW_METRICS = [
  {
    id: 'customers',
    label: 'Total customers',
    value: '—',
    caption: 'All customer accounts',
  },
  {
    id: 'drivers',
    label: 'Total drivers',
    value: '—',
    caption: 'All registered drivers',
  },
  {
    id: 'cars',
    label: 'Total cars',
    value: '—',
    caption: 'Your rental fleet',
  },
  {
    id: 'bookings',
    label: 'Total bookings',
    value: '—',
    caption: 'All rental bookings',
  },
  {
    id: 'available-cars',
    label: 'Available cars',
    value: '54',
    caption: 'Ready to rent',
  },
  {
    id: 'booked-cars',
    label: 'Booked cars',
    value: '—',
    caption: 'Currently on rental',
  },
]

