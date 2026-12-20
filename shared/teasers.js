const seeded = new Set(['campus-photo-walk'])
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
    src: base + '.mp4?v=177e414da2c5',
    poster: '/images/campus-photo-walk.png',
    captions: null,
    seconds: null,
  }
}
