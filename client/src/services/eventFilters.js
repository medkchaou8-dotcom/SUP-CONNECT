import { localDateTime } from './format.js'

export function filterEvents(
  events,
  { search = '', club = '', type = '', period = '' },
  now = new Date(),
) {
  const term = search.trim().toLowerCase()
  const month = localDateTime(now).slice(0, 7)
  const weekEnd = now.valueOf() + 7 * 86400000
  return events.filter((event) => {
    if (club && club !== event.clubSlug) return false
    if (type && type !== event.type) return false
    if (period === 'week') {
      const start = Date.parse(event.startsAt)
      if (start < now.valueOf() || start > weekEnd) return false
    }
    if (period === 'month' && !localDateTime(event.startsAt).startsWith(month))
      return false
    return [event.title, event.clubName, event.location].some((value) =>
      value.toLowerCase().includes(term),
    )
  })
}
