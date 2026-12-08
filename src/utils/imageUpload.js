export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const MAX_EDGE = 1600
const JPEG_QUALITY = 0.8

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('Could not read that image. Try another photo.'))
    }
    image.src = objectUrl
  })
}

// Phone photos are often larger than the 5 MB limit, so shrink them on the
// client before uploading (guide section 3, step 2).
export async function prepareInspectionPhoto(file) {
  if (!file) {
    throw new Error('Choose a photo first.')
  }
  if (file.type && !SUPPORTED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Use a JPEG, PNG or WebP photo.')
  }

  const image = await loadImage(file)
  const longestEdge = Math.max(image.naturalWidth, image.naturalHeight)
  const scale = longestEdge > MAX_EDGE ? MAX_EDGE / longestEdge : 1
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('This browser could not prepare the photo.')
  }
  context.drawImage(image, 0, 0, width, height)

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  })

  if (!blob) {
    throw new Error('Could not prepare the photo. Try another file.')
  }
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('The photo is still larger than 5 MB. Try a smaller image.')
  }

  const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '')
  if (typeof File === 'function') {
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
  }
  return blob
}
