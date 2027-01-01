import { useSession } from 'next-auth/react'

import AdminHeading from '@/components/admin/AdminHeading'
import EditLink from '@/components/admin/EditLink'
import Layout from '@/components/layout/Layout'
import DataTable from '@/components/ui/DataTable'
import DeleteButton from '@/components/ui/DeleteButton'
import QueryState from '@/components/ui/QueryState'
import { protectedPage } from '@/server/http/page.js'
import { useDeleteUserMutation, useGetAdminUsersQuery } from '@/store/api'

const columns = [
  { label: 'Name', value: (user) => user.name },
  { label: 'Email', value: (user) => user.email },
  { label: 'Role', value: (user) => user.role },
  { label: 'Email confirmed', value: (user) => (user.verified ? 'Yes' : 'No') },
]

export default function AdminUsersPage() {
  const { data: session } = useSession()
  const query = useGetAdminUsersQuery()
  const [deleteUser] = useDeleteUserMutation()
  return (
    <Layout title="Users">
      <AdminHeading title="Users" />
      <QueryState query={query}>
        {(users) => (
          <DataTable
            columns={columns}
            rows={users}
            emptyText="No users yet"
            actions={(user) => (
              <>
                <EditLink href={`/admin/users/${user._id}`} label={`Edit ${user.name}`} />
                {user._id !== session?.user?.id && (
                  <DeleteButton
                    label={`Delete ${user.name}`}
                    message="The account will be removed. This cannot be undone."
                    onDelete={() => deleteUser(user._id)}
                  />
                )}
              </>
            )}
          />
        )}
      </QueryState>
    </Layout>
  )
}

export const getServerSideProps = protectedPage({ admin: true })
