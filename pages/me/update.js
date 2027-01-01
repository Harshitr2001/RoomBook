import { signOut, useSession } from 'next-auth/react'
import { useState } from 'react'
import { toast } from 'react-toastify'

import AvatarField from '@/components/account/AvatarField'
import Layout from '@/components/layout/Layout'
import Field from '@/components/ui/Field'
import FormCard from '@/components/ui/FormCard'
import SubmitButton from '@/components/ui/SubmitButton'
import { MIN_PASSWORD_LENGTH } from '@/lib/rules'
import { protectedPage } from '@/server/http/page.js'
import { getErrorMessage, useUpdateProfileMutation } from '@/store/api'

export default function ProfilePage({ user }) {
  const { update: refreshSession } = useSession()
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    newPassword: '',
    currentPassword: '',
  })
  const [avatar, setAvatar] = useState()
  const [updateProfile, { isLoading }] = useUpdateProfileMutation()

  const set = (name) => (value) => setForm({ ...form, [name]: value })
  const needsPassword = form.newPassword !== '' || form.email !== user.email

  const handleSubmit = async () => {
    try {
      const { emailPending, passwordChanged } = await updateProfile({
        name: form.name,
        email: form.email,
        newPassword: form.newPassword || undefined,
        currentPassword: needsPassword ? form.currentPassword : undefined,
        avatar,
      }).unwrap()

      if (passwordChanged) {
        await signOut({ callbackUrl: '/login' })
        return
      }
      await refreshSession()
      setForm((current) => ({ ...current, email: user.email, currentPassword: '' }))
      toast.success(
        emailPending ? `Saved. Open the link we sent to ${form.email} to use the new email.` : 'Profile saved',
      )
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title="Profile">
      <FormCard title="Your profile" onSubmit={handleSubmit}>
        <Field label="Full name" name="name" autoComplete="name" maxLength={50} value={form.name} onChange={set('name')} required />
        <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
        <Field
          label="New password (optional)"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint="You will be asked to log in again on all devices."
          value={form.newPassword}
          onChange={set('newPassword')}
        />
        {needsPassword && (
          <Field
            label="Current password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            hint="Needed to change your email or password."
            value={form.currentPassword}
            onChange={set('currentPassword')}
            required
          />
        )}
        <AvatarField value={avatar ?? user.avatar} onChange={setAvatar} />
        <SubmitButton loading={isLoading}>Save profile</SubmitButton>
      </FormCard>
    </Layout>
  )
}

export const getServerSideProps = protectedPage({ getProps: (context, user) => ({ user }) })
