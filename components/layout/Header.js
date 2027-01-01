import Link from 'next/link'
import { useRouter } from 'next/router'
import { signOut, useSession } from 'next-auth/react'
import Dropdown from 'react-bootstrap/Dropdown'

import Avatar from '../ui/Avatar'

const ADMIN_LINKS = [
  { href: '/admin/rooms', label: 'Rooms' },
  { href: '/admin/bookings', label: 'Bookings' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/reviews', label: 'Reviews' },
]

const USER_LINKS = [
  { href: '/bookings/me', label: 'My bookings' },
  { href: '/me/update', label: 'Profile' },
]

function MenuLinks({ links, pathname }) {
  return links.map(({ href, label }) => (
    <Dropdown.Item key={href} as={Link} href={href} active={pathname === href}>
      {label}
    </Dropdown.Item>
  ))
}

export default function Header() {
  const { data: session, status } = useSession()
  const { pathname } = useRouter()
  const user = session?.user

  return (
    <header className="site-header">
      <nav className="container d-flex align-items-center justify-content-between" aria-label="Main">
        <Link href="/" className="brand">
          Room Book
        </Link>

        {user && (
          <Dropdown align="end">
            <Dropdown.Toggle variant="link" className="user-menu">
              <Avatar src={user.avatar} size={36} />
              <span className="user-menu-name">{user.name}</span>
            </Dropdown.Toggle>
            <Dropdown.Menu>
              {user.role === 'admin' && (
                <>
                  <Dropdown.Header>Admin</Dropdown.Header>
                  <MenuLinks links={ADMIN_LINKS} pathname={pathname} />
                  <Dropdown.Divider />
                </>
              )}
              <MenuLinks links={USER_LINKS} pathname={pathname} />
              <Dropdown.Divider />
              <Dropdown.Item as="button" className="text-danger" onClick={() => signOut({ callbackUrl: '/' })}>
                Log out
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        )}
        {!user && status !== 'loading' && (
          <Link href="/login" className="btn btn-primary px-4">
            Log in
          </Link>
        )}
      </nav>
    </header>
  )
}
