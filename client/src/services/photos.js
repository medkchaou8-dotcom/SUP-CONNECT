import { imagePath } from './format.js'

const pexelsPhotos = {
  coding: [1181263, 'Two people reviewing code on a laptop'],
  'editing-suite': [8100060, 'A video editor working at two monitors'],
  tournament: [30049693, 'Players competing in an indoor basketball game'],
  'idea-lab': [8837524, 'A team discussing a project at a worktable'],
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
