import { useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import { toast } from 'react-toastify'

import Layout from '@/components/layout/Layout'
import Field from '@/components/ui/Field'
import FormCard from '@/components/ui/FormCard'
import SubmitButton from '@/components/ui/SubmitButton'
import { getErrorMessage, useForgotPasswordMutation } from '@/store/api'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [forgotPassword, { data, isLoading }] = useForgotPasswordMutation()

  const handleSubmit = async () => {
    try {
      await forgotPassword({ email }).unwrap()
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title="Forgot your password">
      <FormCard title="Forgot your password?" onSubmit={handleSubmit}>
        {data && <Alert variant="success">{data.message}</Alert>}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          hint="We will send a link to this address. It works for 30 minutes."
          value={email}
          onChange={setEmail}
          required
        />
        <SubmitButton loading={isLoading}>Send reset link</SubmitButton>
      </FormCard>
    </Layout>
  )
}
