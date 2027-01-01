// Runs once when the server starts, so a missing setting is reported at once and no page is served.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { getEnv } = await import('./server/env.js')
    getEnv()
  }
}
