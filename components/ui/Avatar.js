import Image from 'next/image'

const DEFAULT_AVATAR = '/images/default-avatar.svg'

/** The name is always shown next to the picture, so the picture itself has no alt text. */
export default function Avatar({ src, size }) {
  // A preview of a chosen file is a data URI, which the image optimizer cannot handle.
  const isPreview = src?.startsWith('data:')
  return (
    <Image
      className="avatar"
      src={src || DEFAULT_AVATAR}
      alt=""
      width={size}
      height={size}
      unoptimized={isPreview}
    />
  )
}
