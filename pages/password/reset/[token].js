import { useRouter } from 'next/router'
import { useState } from 'react'
import { toast } from 'react-toastify'

import Layout from '@/components/layout/Layout'
import Field from '@/components/ui/Field'
import FormCard from '@/components/ui/FormCard'
import SubmitButton from '@/components/ui/SubmitButton'
import { MIN_PASSWORD_LENGTH } from '@/lib/rules'
import { getErrorMessage, useResetPasswordMutation } from '@/store/api'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [resetPassword, { isLoading }] = useResetPasswordMutation()

  const handleSubmit = async () => {
    try {
      const { message } = await resetPassword({
        token: router.query.token,
        password,
        confirmPassword,
      }).unwrap()
      toast.success(message)
      router.push('/login')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title="New password">
      <FormCard title="Choose a new password" onSubmit={handleSubmit}>
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={MIN_PASSWORD_LENGTH}
          hint={`At least ${MIN_PASSWORD_LENGTH} characters`}
          value={password}
          onChange={setPassword}
          required
        />
        <Field
          label="Repeat the new password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          required
        />
        <SubmitButton loading={isLoading}>Save new password</SubmitButton>
      </FormCard>
    </Layout>
  )
}

// Rendered on the server so the token is known from the start.
export const getServerSideProps = () => ({ props: {} })
