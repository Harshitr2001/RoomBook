import mongoose from 'mongoose'

import { getEnv } from './env.js'

// Kept on globalThis so hot reloads and warm serverless calls reuse one connection.
const cache = (globalThis.roomBookDb ??= { promise: null })

export function connectDb() {
  cache.promise ??= mongoose
    .connect(getEnv().DB_URI, { serverSelectionTimeoutMS: 8000 })
    .catch((error) => {
      cache.promise = null
      throw error
    })
  return cache.promise
}
