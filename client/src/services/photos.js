import { imagePath } from './format.js'

export {
  campusGallery,
  clubPhotos,
  eventPhoto,
} from '../../../shared/photos.js'

export function photoSrcset(photo) {
  return `${imagePath(photo.id, true)} ${photo.smallWidth}w, ${imagePath(photo.id)} ${photo.width}w`
}
