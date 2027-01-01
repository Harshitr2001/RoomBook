import { describe, expect, it } from 'vitest'

import { parseEnv } from '../server/env.js'

const required = {
  DB_URI: 'mongodb://127.0.0.1:27017/roombook',
  NEXTAUTH_URL: 'http://localhost:4101',
  NEXTAUTH_SECRET: 'x'.repeat(32),
}

describe('environment settings', () => {
  it('allow local use without any external service', () => {
    const env = parseEnv({ ...required, NODE_ENV: 'development', STRIPE_SECRET_KEY: '' })
    expect(env.enabled).toEqual({ stripe: false, cloudinary: false, smtp: false })
  })

  it('refuse production without Stripe, so test payments cannot run there', () => {
    expect(() => parseEnv({ ...required, NODE_ENV: 'production' })).toThrow(/stripe: STRIPE_SECRET_KEY/)
  })

  it('refuse a service that is only half configured', () => {
    expect(() => parseEnv({ ...required, STRIPE_SECRET_KEY: 'sk_test_x' })).toThrow(/STRIPE_WEBHOOK_SECRET/)
  })

  it('refuse a short login secret', () => {
    expect(() => parseEnv({ ...required, NEXTAUTH_SECRET: 'short' })).toThrow(/NEXTAUTH_SECRET/)
  })
})
