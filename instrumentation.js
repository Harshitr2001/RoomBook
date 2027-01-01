// Runs once when the server starts, so a missing setting stops the app at startup.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { getEnv } = await import('./server/env.js')
    getEnv()
  }
}
