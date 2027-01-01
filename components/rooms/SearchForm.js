import { useRouter } from 'next/router'
import { useState } from 'react'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import { BsSearch } from 'react-icons/bs'

import { MAX_GUESTS, ROOM_CATEGORIES } from '@/lib/rules'

export default function SearchForm({ initial }) {
  const router = useRouter()
  const [filters, setFilters] = useState(initial)

  const set = (name) => (event) => setFilters({ ...filters, [name]: event.target.value })

  const handleSubmit = (event) => {
    event.preventDefault()
    const query = Object.fromEntries(Object.entries(filters).filter(([, value]) => value.trim()))
    router.push({ pathname: '/', query })
  }

  return (
    <Form className="search-form" role="search" onSubmit={handleSubmit}>
      <Form.Group controlId="location">
        <Form.Label>City or area</Form.Label>
        <Form.Control placeholder="Delhi, Jaipur, Goa..." value={filters.location} onChange={set('location')} />
      </Form.Group>
      <Form.Group controlId="guests">
        <Form.Label>Guests</Form.Label>
        <Form.Select value={filters.guests} onChange={set('guests')}>
          <option value="">Any</option>
          {Array.from({ length: MAX_GUESTS }, (_, i) => i + 1).map((count) => (
            <option key={count} value={count}>
              {count === MAX_GUESTS ? count : `${count} or more`}
            </option>
          ))}
        </Form.Select>
      </Form.Group>
      <Form.Group controlId="category">
        <Form.Label>Room type</Form.Label>
        <Form.Select value={filters.category} onChange={set('category')}>
          <option value="">Any</option>
          {ROOM_CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </Form.Select>
      </Form.Group>
      <Button type="submit">
        <BsSearch className="me-2" aria-hidden="true" />
        Search
      </Button>
    </Form>
  )
}
