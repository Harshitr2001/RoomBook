import { BsStar, BsStarFill } from 'react-icons/bs'

/** Star picker built from radio buttons, so it also works with the keyboard. */
export default function RatingInput({ value, onChange }) {
  return (
    <fieldset className="rating-input mb-3">
      <legend className="form-label fs-6">Your rating</legend>
      {[1, 2, 3, 4, 5].map((star) => {
        const Star = star <= value ? BsStarFill : BsStar
        return (
          <label key={star}>
            <input
              className="visually-hidden"
              type="radio"
              name="rating"
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              required
            />
            <Star aria-hidden="true" />
            <span className="visually-hidden">{star} out of 5</span>
          </label>
        )
      })}
    </fieldset>
  )
}
