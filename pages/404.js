import Link from 'next/link'

import Layout from '@/components/layout/Layout'

export default function NotFoundPage() {
  return (
    <Layout title="Page not found">
      <div className="text-center py-5">
        <p className="error-code">404</p>
        <h1 className="h3">Page not found</h1>
        <p className="text-secondary">This page does not exist, or you do not have access to it.</p>
        <Link href="/" className="btn btn-primary">
          See all rooms
        </Link>
      </div>
    </Layout>
  )
}
