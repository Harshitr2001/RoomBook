import { BsStar, BsStarFill, BsStarHalf } from 'react-icons/bs'

function starFor(rating, position) {
  if (rating >= position - 0.25) return BsStarFill
  if (rating >= position - 0.75) return BsStarHalf
  return BsStar
}

export default function Rating({ value }) {
  return (
    <span className="rating" role="img" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((position) => {
        const Star = starFor(value, position)
        return <Star key={position} aria-hidden="true" />
      })}
    </span>
  )
}
