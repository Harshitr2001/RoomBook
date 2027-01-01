import { useRouter } from 'next/router'
import { useState } from 'react'
import { toast } from 'react-toastify'

import Layout from '@/components/layout/Layout'
import Field from '@/components/ui/Field'
import FormCard from '@/components/ui/FormCard'
import SubmitButton from '@/components/ui/SubmitButton'
import { protectedPage } from '@/server/http/page.js'
import { getUser } from '@/server/services/users.js'
import { getErrorMessage, useUpdateUserMutation } from '@/store/api'

const ROLES = [
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' },
]

export default function EditUserPage({ user }) {
  const router = useRouter()
  const [form, setForm] = useState({ name: user.name, email: user.email, role: user.role })
  const [updateUser, { isLoading }] = useUpdateUserMutation()

  const set = (name) => (value) => setForm({ ...form, [name]: value })

  const handleSubmit = async () => {
    try {
      await updateUser({ id: user._id, ...form }).unwrap()
      toast.success('User saved')
      router.push('/admin/users')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title={`Edit ${user.name}`}>
      <FormCard title="Edit user" onSubmit={handleSubmit}>
        <Field label="Name" name="name" maxLength={50} value={form.name} onChange={set('name')} required />
        <Field label="Email" name="email" type="email" value={form.email} onChange={set('email')} required />
        <Field label="Role" name="role" options={ROLES} value={form.role} onChange={set('role')} />
        <SubmitButton loading={isLoading}>Save user</SubmitButton>
      </FormCard>
    </Layout>
  )
}

export const getServerSideProps = protectedPage({
  admin: true,
  getProps: async ({ params }) => ({ user: await getUser(params.id) }),
})
