import Link from 'next/link'
import { useState } from 'react'
import { toast } from 'react-toastify'

import AvatarField from '@/components/account/AvatarField'
import Layout from '@/components/layout/Layout'
import EmptyState from '@/components/ui/EmptyState'
import Field from '@/components/ui/Field'
import FormCard from '@/components/ui/FormCard'
import SubmitButton from '@/components/ui/SubmitButton'
import { MIN_PASSWORD_LENGTH } from '@/lib/rules'
import { getErrorMessage, useRegisterMutation } from '@/store/api'

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [avatar, setAvatar] = useState()
  const [register, { isLoading, isSuccess }] = useRegisterMutation()

  const set = (name) => (value) => setForm({ ...form, [name]: value })

  const handleSubmit = async () => {
    try {
      await register({ ...form, avatar }).unwrap()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title="Create an account">
      {isSuccess ? (
        <EmptyState title="Check your email">
          <p>We have sent a link to {form.email}. Open it to confirm your account, then log in.</p>
          <Link href="/login" className="btn btn-primary">
            Go to log in
          </Link>
        </EmptyState>
      ) : (
        <FormCard title="Create an account" onSubmit={handleSubmit}>
          <Field label="Full name" name="name" autoComplete="name" maxLength={50} value={form.name} onChange={set('name')} required />
          <Field label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
            hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
            value={form.password}
            onChange={set('password')}
            required
          />
          <AvatarField value={avatar} onChange={setAvatar} />
          <SubmitButton loading={isLoading}>Create account</SubmitButton>
          <p className="text-center mt-4 mb-0">
            Already have an account? <Link href="/login">Log in</Link>
          </p>
        </FormCard>
      )}
    </Layout>
  )
}

export { guestPage as getServerSideProps } from '@/server/http/page.js'
