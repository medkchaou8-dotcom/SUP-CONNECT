import { imagePath } from './format.js'

const pexelsPhotos = {
  tech: [33373082, 'Hands connecting wires to an Arduino project'],
  coding: [1181263, 'Two people reviewing code on a laptop'],
  hardware: [6754837, 'Hands soldering a circuit board'],
  media: [18045357, 'A photographer holding a camera outdoors'],
  'photo-walk': [25205100, 'A photographer taking pictures in a city street'],
  'editing-suite': [8100060, 'A video editor working at two monitors'],
  sport: [5384572, 'Two people playing basketball on an outdoor court'],
  tournament: [30049693, 'Players competing in an indoor basketball game'],
  green: [7728968, 'Gloved hands preparing soil in seed trays'],
  garden: [5029923, 'Volunteers planting a tree together'],
  art: [3966277, 'A printmaker working at a screen printing bench'],
  'print-studio': [32641559, 'Screen printing frames in a workshop'],
  innovation: [6913338, 'A group brainstorming with laptops and sticky notes'],
  'idea-lab': [8837524, 'A team discussing a project at a worktable'],
  cover: [8114397, 'A close-up of a photographer using a camera outdoors'],
}

export function onlinePhoto(path, width) {
  const match = /^\/images\/([a-z-]+?)(-small)?\.webp$/.exec(path)
  if (!match || !Object.hasOwn(pexelsPhotos, match[1])) return
  const [id, alt] = pexelsPhotos[match[1]]
  const size = width || (match[2] ? 320 : 960)
  return {
    src: `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${size}`,
    alt,
  }
}

export {
  campusGallery,
  clubPhotos,
  eventPhoto,
} from '../../../shared/photos.js'

export function photoSrcset(photo) {
  return `${imagePath(photo.id, true)} ${photo.smallWidth}w, ${imagePath(photo.id)} ${photo.width}w`
}
