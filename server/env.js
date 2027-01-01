import { z } from 'zod'

const optional = z.preprocess((value) => value || undefined, z.string().optional())

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DB_URI: z.string().startsWith('mongodb'),
  NEXTAUTH_URL: z.url(),
  NEXTAUTH_SECRET: z.string().min(32, 'must be at least 32 characters'),
  STRIPE_SECRET_KEY: optional,
  STRIPE_WEBHOOK_SECRET: optional,
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: optional,
  SMTP_PASSWORD: optional,
  SMTP_FROM_EMAIL: optional,
  SMTP_FROM_NAME: z.string().default('Room Book'),
})

const SERVICES = {
  stripe: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'],
  cloudinary: ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'],
  smtp: ['SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM_EMAIL'],
}

/**
 * Validates the environment and returns the settings plus which services are configured.
 * Locally a service may be left out completely and a local replacement is used.
 * In production every service is required.
 */
export function parseEnv(source) {
  // An empty value in .env means "not set".
  const values = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''))
  const result = schema.safeParse(values)
  const problems = result.success
    ? []
    : result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)

  const isProduction = values.NODE_ENV === 'production'
  const enabled = {}
  for (const [service, keys] of Object.entries(SERVICES)) {
    const missing = keys.filter((key) => !values[key])
    enabled[service] = missing.length === 0
    if (missing.length > 0 && (isProduction || missing.length < keys.length)) {
      problems.push(`${service}: ${missing.join(', ')} must be set`)
    }
  }

  if (problems.length > 0) {
    throw new Error(`Invalid environment settings:\n  - ${problems.join('\n  - ')}`)
  }

  return { ...result.data, isProduction, enabled }
}

let env

export function getEnv() {
  env ??= parseEnv(process.env)
  return env
}
