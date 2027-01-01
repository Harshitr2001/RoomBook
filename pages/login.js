import Link from 'next/link'
import { useRouter } from 'next/router'
import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { toast } from 'react-toastify'

import Layout from '@/components/layout/Layout'
import Field from '@/components/ui/Field'
import FormCard from '@/components/ui/FormCard'
import SubmitButton from '@/components/ui/SubmitButton'

/** Only paths inside this site are accepted, so a link cannot send people elsewhere. */
function getNextPath(next) {
  const isInternal = typeof next === 'string' && /^\/(?![/\\])/.test(next)
  return isInternal ? next : '/'
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    setLoading(true)
    const result = await signIn('credentials', { redirect: false, email, password })
    if (result?.ok) {
      await router.push(getNextPath(router.query.next))
      return
    }
    setLoading(false)
    toast.error(result?.error ?? 'Could not log in. Please try again.')
  }

  return (
    <Layout title="Log in">
      <FormCard title="Log in" onSubmit={handleSubmit}>
        <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={setEmail} required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          required
        />
        <p className="text-end small">
          <Link href="/password/forgot">Forgot your password?</Link>
        </p>
        <SubmitButton loading={loading}>Log in</SubmitButton>
        <p className="text-center mt-4 mb-0">
          New here? <Link href="/register">Create an account</Link>
        </p>
      </FormCard>
    </Layout>
  )
}

export { guestPage as getServerSideProps } from '@/server/http/page.js'
