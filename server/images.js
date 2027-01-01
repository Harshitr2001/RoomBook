import { randomUUID } from 'node:crypto'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { v2 as cloudinary } from 'cloudinary'

import { getEnv } from './env.js'
import { AppError } from './errors.js'

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads')
const MAX_BYTES = 2 * 1024 * 1024
const LOCAL_PREFIX = 'local/'

const startsWith = (buffer, bytes) => bytes.every((byte, i) => buffer[i] === byte)

function detectExtension(buffer) {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return 'jpg'
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47])) return 'png'
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'webp'
  return null
}

function decodeImage(dataUri) {
  const buffer = Buffer.from(dataUri.slice(dataUri.indexOf(',') + 1), 'base64')
  const extension = detectExtension(buffer)
  if (!extension) throw new AppError('Images must be JPEG, PNG or WebP files')
  if (buffer.length > MAX_BYTES) throw new AppError('Each image must be smaller than 2 MB')
  return { buffer, extension }
}

function getCloudinary() {
  const env = getEnv()
  if (!env.enabled.cloudinary) return null
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  })
  return cloudinary
}

/** Stores a base64 image on Cloudinary, or in public/uploads when it is not configured. */
export async function saveImage(dataUri, folder) {
  const { buffer, extension } = decodeImage(dataUri)
  const cloud = getCloudinary()

  if (cloud) {
    const result = await cloud.uploader.upload(dataUri, { folder: `roombook/${folder}` })
    return { public_id: result.public_id, url: result.secure_url }
  }

  const fileName = `${folder}-${randomUUID()}.${extension}`
  await mkdir(UPLOAD_DIR, { recursive: true })
  await writeFile(path.join(UPLOAD_DIR, fileName), buffer)
  return { public_id: `${LOCAL_PREFIX}${fileName}`, url: `/uploads/${fileName}` }
}

export async function saveImages(dataUris, folder) {
  const results = await Promise.allSettled(dataUris.map((uri) => saveImage(uri, folder)))
  const saved = results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
  const failed = results.find((r) => r.status === 'rejected')
  if (failed) {
    await deleteImages(saved)
    throw failed.reason
  }
  return saved
}

/** Removes stored images. A failure is only logged, because the record is already gone. */
export async function deleteImages(images) {
  await Promise.all(
    images.filter((image) => image?.public_id).map(async ({ public_id: id }) => {
      try {
        if (id.startsWith(LOCAL_PREFIX)) {
          await rm(path.join(UPLOAD_DIR, path.basename(id)), { force: true })
        } else {
          await getCloudinary()?.uploader.destroy(id)
        }
      } catch (error) {
        console.error(`Could not delete image ${id}:`, error.message)
      }
    }),
  )
}
