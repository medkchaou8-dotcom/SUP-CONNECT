const timeZone = 'Africa/Tunis'
const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  month: 'short',
  day: 'numeric',
})
const longFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})
const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})
const localFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function dateParts(value) {
  const parts = dateFormatter.formatToParts(new Date(value))
  return Object.fromEntries(parts.map(({ type, value: part }) => [type, part]))
}

export const fullDate = (value) => longFormatter.format(new Date(value))
export const time = (value) =>
  timeFormatter.format(new Date(value)).toUpperCase()
export const timeRange = (start, end) => {
  const first = time(start)
  const last = time(end)
  if (localDateTime(start).slice(0, 10) !== localDateTime(end).slice(0, 10)) {
    return `${first} – ${fullDate(end)}, ${last}`
  }
  return `${first.slice(-2) === last.slice(-2) ? first.slice(0, -3) : first} – ${last}`
}
export const isUpcoming = (event) =>
  new Date(event.startsAt).valueOf() > Date.now()
export const isFinished = (event) =>
  new Date(event.endsAt).valueOf() <= Date.now()
export const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
export const plural = (count, one, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`
export const imagePath = (theme, small = false) =>
  theme === 'photo-walk'
    ? `/images/campus-photo-walk${small ? '-small' : ''}.png`
    : `/images/${{ tech: 'robot-event', cybersecurity: 'ctf-event', sport: 'sup-basket' }[theme] || theme}${small ? '-small' : ''}.webp`

export function localDateTime(value) {
  const parts = Object.fromEntries(
    localFormatter
      .formatToParts(new Date(value))
      .map(({ type, value: part }) => [type, part]),
  )
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}
