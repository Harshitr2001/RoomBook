import { useRouter } from 'next/router'
import { toast } from 'react-toastify'

import Layout from '@/components/layout/Layout'
import FormCard from '@/components/ui/FormCard'
import SubmitButton from '@/components/ui/SubmitButton'
import { getErrorMessage, useVerifyEmailMutation } from '@/store/api'

/** A button instead of automatic confirmation, because mail scanners open links too. */
export default function VerifyEmailPage() {
  const router = useRouter()
  const [verifyEmail, { isLoading }] = useVerifyEmailMutation()

  const handleSubmit = async () => {
    try {
      const { message } = await verifyEmail(router.query.token).unwrap()
      toast.success(message)
      router.push('/login')
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title="Confirm your email">
      <FormCard title="Confirm your email" onSubmit={handleSubmit}>
        <p>One click and your email address is confirmed.</p>
        <SubmitButton loading={isLoading}>Confirm email</SubmitButton>
      </FormCard>
    </Layout>
  )
}

// Rendered on the server so the token is known from the start.
export const getServerSideProps = () => ({ props: {} })
