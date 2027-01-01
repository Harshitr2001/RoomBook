import Link from 'next/link'
import { BsPencil } from 'react-icons/bs'

export default function EditLink({ href, label }) {
  return (
    <Link href={href} className="btn btn-outline-primary btn-sm" aria-label={label} title={label}>
      <BsPencil aria-hidden="true" />
    </Link>
  )
}
