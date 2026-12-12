const seeded = new Set([
  'python-workshop',
  'campus-photo-walk',
  'inter-school-tournament',
  'campus-planting-day',
  'poster-print-lab',
  'idea-jam',
  'prototype-open-lab',
])
export function teaserFor(slug, version) {
  if (version)
    return {
      src: '/api/media/events/' + slug + '/teaser?v=' + version,
      poster: null,
      captions: null,
      seconds: null,
    }
  if (!seeded.has(slug)) return null
  const base = '/media/teasers/' + slug
  return {
    src: base + '.mp4',
    poster: base + '.webp',
    captions: base + '.vtt',
    seconds: 10,
  }
}
