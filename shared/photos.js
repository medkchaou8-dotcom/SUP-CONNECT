// IDs are persisted in SQLite. Keep an existing ID when replacing its image files.
export const campusPhoto = {
  id: 'campus',
  title: 'SUP’COM campus',
  alt: 'The flag, arched entrance and steps of SUP’COM in Tunis',
  width: 1200,
  height: 866,
  smallWidth: 720,
}

function photo(id, title, alt, square = false) {
  return {
    id,
    title,
    alt,
    width: square ? 504 : 760,
    height: 504,
    smallWidth: 252,
  }
}

const collections = {
  tech: [
    photo(
      'robot-event',
      'SUP’Robots competition',
      'Students working together on a small wheeled robot',
      true,
    ),
    photo(
      'coding',
      'At the keyboard',
      'Two students developing a program together on a laptop',
    ),
    photo(
      'ieee-event',
      'Public speaking workshop',
      'IEEE SUP’COM public speaking workshop',
    ),
  ],
  media: [
    photo('media', 'Team SUP’COM', 'Team SUP’COM logo', true),
    photo('forum-event', 'SUP’COM Forum', 'SUP’COM Forum event'),
    photo(
      'photo-walk',
      'Campus Photo Walk',
      'SUP’COM campus during the photo walk',
    ),
    photo(
      'editing-suite',
      'In the edit suite',
      'A student media team editing a film with a camera in the foreground',
    ),
  ],
  sport: [
    photo(
      'sup-basket',
      'SUP’Basket team',
      'SUP’Basket players together on the campus court',
      true,
    ),
    photo(
      'tournament',
      'Game day',
      'A basketball player reaching up for a layup during a match',
    ),
  ],
  cybersecurity: [
    photo('ctf-event', 'CTF War', 'Cybersecurity competition at SUP’COM', true),
  ],
  innovation: [
    photo(
      'innovation',
      'Enactus SUP’COM',
      'Students sketching and sharing ideas at a worktable',
      true,
    ),
    photo(
      'idea-lab',
      'Ideas into objects',
      'A student showing a foam prototype to two teammates',
    ),
  ],
}

export function clubPhotos(theme) {
  return Object.hasOwn(collections, theme) ? collections[theme] : [campusPhoto]
}

// Older databases and API clients can omit a cover. Give each seeded event its
// own image, and give new events a relevant cover from their organizer's set.
const seedCovers = {
  'python-workshop': 'robot-event',
  'prototype-open-lab': 'ieee-event',
  'campus-photo-walk': 'photo-walk',
  'supcom-forum': 'forum-event',
  'inter-school-tournament': 'tournament',
  'ctf-war': 'ctf-event',
  'idea-jam': 'idea-lab',
}

export function eventPhoto(event) {
  const options = clubPhotos(event.theme)
  const id = event.coverId || seedCovers[event.slug]
  return options.find((option) => option.id === id) ?? options[1] ?? options[0]
}

export const campusGallery = [
  campusPhoto,
  collections.tech[1],
  photo('photo-walk', 'Campus Photo Walk', 'Students on a campus photo walk'),
  collections.innovation[0],
]
