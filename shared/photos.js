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
      'tech',
      'Robotics lab',
      'Students working together on a small wheeled robot',
      true,
    ),
    photo(
      'coding',
      'At the keyboard',
      'Two students developing a program together on a laptop',
    ),
    photo(
      'hardware',
      'Prototype bench',
      'Students testing a wired prototype under a work lamp',
    ),
  ],
  media: [
    photo(
      'media',
      'Behind the lens',
      'A student photographer looking through her camera',
      true,
    ),
    photo(
      'photo-walk',
      'Campus photo walk',
      'Students choosing a composition on a sunny campus walkway',
    ),
    photo(
      'editing-suite',
      'In the edit suite',
      'A student media team editing a film with a camera in the foreground',
    ),
  ],
  sport: [
    photo(
      'sport',
      'On the court',
      'Student basketball players moving down the court',
      true,
    ),
    photo(
      'tournament',
      'Game day',
      'A basketball player reaching up for a layup during a match',
    ),
  ],
  green: [
    photo(
      'green',
      'Growing together',
      'Students planting a young tree in the soil',
      true,
    ),
    photo(
      'garden',
      'Campus garden',
      'A group of students planting herbs in a sunny garden',
    ),
  ],
  art: [
    photo(
      'art',
      'Open studio',
      'Art students working on a print together',
      true,
    ),
    photo(
      'print-studio',
      'Print workshop',
      'Students screen-printing vermilion and blue shapes on paper',
    ),
  ],
  innovation: [
    photo(
      'innovation',
      'Around the table',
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
  'python-workshop': 'coding',
  'prototype-open-lab': 'hardware',
  'campus-photo-walk': 'photo-walk',
  'inter-school-tournament': 'tournament',
  'campus-planting-day': 'garden',
  'poster-print-lab': 'print-studio',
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
  collections.media[1],
  collections.art[1],
]
