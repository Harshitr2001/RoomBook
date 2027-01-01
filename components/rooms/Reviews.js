import Rating from '../ui/Rating'
import ReviewForm from './ReviewForm'

export default function Reviews({ room, canReview, ownReview }) {
  return (
    <section aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="h4">
        Reviews
      </h2>
      {canReview && <ReviewForm roomId={room._id} ownReview={ownReview} />}
      {room.reviews.length === 0 && <p className="text-secondary">This room has no reviews yet.</p>}
      <ul className="review-list">
        {room.reviews.map((review) => (
          <li key={review._id}>
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <strong>{review.name}</strong>
              <Rating value={review.rating} />
            </div>
            <p className="mb-0 mt-1">{review.comment}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
