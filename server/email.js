import nodemailer from 'nodemailer'

import { getEnv } from './env.js'

let transporter

function getTransporter(env) {
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
  })
  return transporter
}

/** Sends an email. Without SMTP settings (local only) it is printed to the console. */
export async function sendEmail({ to, subject, text }) {
  const env = getEnv()

  if (!env.enabled.smtp) {
    if (env.NODE_ENV === 'development') {
      console.log(`\n--- Email (not sent, SMTP is not configured) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`)
    }
    return
  }

  await getTransporter(env).sendMail({
    from: { name: env.SMTP_FROM_NAME, address: env.SMTP_FROM_EMAIL },
    to,
    subject,
    text,
  })
}
