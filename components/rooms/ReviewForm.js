import { useRouter } from 'next/router'
import { useState } from 'react'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Modal from 'react-bootstrap/Modal'
import { toast } from 'react-toastify'

import { getErrorMessage, useSaveReviewMutation } from '@/store/api'
import RatingInput from '../ui/RatingInput'
import SubmitButton from '../ui/SubmitButton'

export default function ReviewForm({ roomId, ownReview }) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [rating, setRating] = useState(ownReview?.rating ?? 0)
  const [comment, setComment] = useState(ownReview?.comment ?? '')
  const [saveReview, { isLoading }] = useSaveReviewMutation()

  const handleSubmit = async (event) => {
    event.preventDefault()
    try {
      await saveReview({ roomId, rating, comment }).unwrap()
      toast.success('Thank you for your review')
      setIsOpen(false)
      router.replace(router.asPath, undefined, { scroll: false })
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <>
      <Button variant="outline-primary" className="mb-3" onClick={() => setIsOpen(true)}>
        {ownReview ? 'Change your review' : 'Write a review'}
      </Button>
      <Modal show={isOpen} onHide={() => setIsOpen(false)} centered>
        <Form onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title as="h2" className="h5">
              Your review
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <RatingInput value={rating} onChange={setRating} />
            <Form.Group controlId="comment">
              <Form.Label>Comment</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                maxLength={1000}
                required
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <SubmitButton loading={isLoading}>Save review</SubmitButton>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}
