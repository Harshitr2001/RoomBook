import 'bootstrap/dist/css/bootstrap.min.css'
import 'react-datepicker/dist/react-datepicker.css'
import '@/styles/globals.css'

import { SessionProvider } from 'next-auth/react'
import { useState } from 'react'
import { Provider } from 'react-redux'
import { ToastContainer } from 'react-toastify'

import { createStore } from '@/store'

export default function App({ Component, pageProps }) {
  const [store] = useState(createStore)
  return (
    <SessionProvider>
      <Provider store={store}>
        <Component {...pageProps} />
        <ToastContainer position="top-right" autoClose={4000} />
      </Provider>
    </SessionProvider>
  )
}
