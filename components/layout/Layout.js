import Head from 'next/head'

import Footer from './Footer'
import Header from './Header'

export default function Layout({ children, title }) {
  return (
    <>
      <Head>
        <title>{title ? `${title} | Room Book` : 'Room Book - Book rooms for your holiday'}</title>
        <meta name="description" content="Find a hotel room, pick your dates and book it online." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <a className="visually-hidden-focusable skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" className="container py-4 py-md-5">
        {children}
      </main>
      <Footer />
    </>
  )
}
