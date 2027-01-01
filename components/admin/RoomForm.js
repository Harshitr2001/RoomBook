import Image from 'next/image'
import { useState } from 'react'
import Form from 'react-bootstrap/Form'
import { toast } from 'react-toastify'

import { readImage } from '@/lib/readImage'
import { MAX_BEDS, MAX_GUESTS, MAX_ROOM_IMAGES, ROOM_CATEGORIES, ROOM_FEATURES } from '@/lib/rules'
import Field from '../ui/Field'
import FormCard from '../ui/FormCard'
import SubmitButton from '../ui/SubmitButton'

const EMPTY_ROOM = {
  name: '',
  pricePerNight: '',
  description: '',
  address: '',
  category: ROOM_CATEGORIES[0],
  guestCapacity: 1,
  numOfBeds: 1,
  internet: false,
  meal: false,
  AC: false,
  roomCleaning: false,
}

const upTo = (max) => Array.from({ length: max }, (_, i) => i + 1)

/** Used to add a room and to edit one. New images replace the old ones. */
export default function RoomForm({ room, title, submitText, loading, onSave }) {
  const [form, setForm] = useState(() =>
    Object.fromEntries(Object.keys(EMPTY_ROOM).map((key) => [key, room?.[key] ?? EMPTY_ROOM[key]])),
  )
  const [images, setImages] = useState([])

  const set = (name) => (value) => setForm({ ...form, [name]: value })

  const handleFiles = async (event) => {
    const files = Array.from(event.target.files)
    if (files.length > MAX_ROOM_IMAGES) {
      toast.error(`You can add up to ${MAX_ROOM_IMAGES} images`)
      event.target.value = ''
      return
    }
    try {
      setImages(await Promise.all(files.map((file) => readImage(file))))
    } catch (error) {
      toast.error(error.message)
    }
  }

  const handleSubmit = () => {
    if (!room && images.length === 0) {
      toast.error('Please add at least one image')
      return
    }
    onSave(images.length > 0 ? { ...form, images } : form)
  }

  const previews = images.length > 0 ? images : (room?.images ?? []).map((image) => image.url)

  return (
    <FormCard title={title} wide onSubmit={handleSubmit}>
      <Field label="Name" name="name" value={form.name} onChange={set('name')} maxLength={100} required />
      <Field label="Address" name="address" value={form.address} onChange={set('address')} maxLength={300} required />
      <Field
        label="Description"
        name="description"
        as="textarea"
        rows={6}
        value={form.description}
        onChange={set('description')}
        required
      />
      <div className="form-grid">
        <Field
          label="Price per night (INR)"
          name="pricePerNight"
          type="number"
          min={1}
          max={100000}
          value={form.pricePerNight}
          onChange={set('pricePerNight')}
          required
        />
        <Field label="Category" name="category" options={ROOM_CATEGORIES} value={form.category} onChange={set('category')} />
        <Field
          label="Guest capacity"
          name="guestCapacity"
          options={upTo(MAX_GUESTS)}
          value={form.guestCapacity}
          onChange={set('guestCapacity')}
        />
        <Field
          label="Number of beds"
          name="numOfBeds"
          options={upTo(MAX_BEDS)}
          value={form.numOfBeds}
          onChange={set('numOfBeds')}
        />
      </div>

      <fieldset className="mb-3">
        <legend className="form-label fs-6">Features</legend>
        {ROOM_FEATURES.map(({ field, label }) => (
          <Form.Check
            key={field}
            inline
            type="checkbox"
            id={field}
            label={label}
            checked={form[field]}
            onChange={(event) => set(field)(event.target.checked)}
          />
        ))}
      </fieldset>

      <Form.Group className="mb-4" controlId="images">
        <Form.Label>Images</Form.Label>
        <Form.Control type="file" accept="image/*" multiple onChange={handleFiles} />
        {room && <Form.Text>Leave empty to keep the current images.</Form.Text>}
        <div className="image-previews">
          {previews.map((src) => (
            <Image key={src} src={src} alt="" width={96} height={64} unoptimized={src.startsWith('data:')} />
          ))}
        </div>
      </Form.Group>
      <SubmitButton loading={loading}>{submitText}</SubmitButton>
    </FormCard>
  )
}
