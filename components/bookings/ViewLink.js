import Link from 'next/link'
import { BsEye } from 'react-icons/bs'

export default function ViewLink({ href }) {
  return (
    <Link href={href} className="btn btn-outline-primary btn-sm" aria-label="View booking" title="View booking">
      <BsEye aria-hidden="true" />
    </Link>
  )
}
