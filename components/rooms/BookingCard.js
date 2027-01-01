import Link from 'next/link'
import { useRouter } from 'next/router'
import { useSession } from 'next-auth/react'
import { useState } from 'react'
import DatePicker from 'react-datepicker'
import { toast } from 'react-toastify'

import {
  addDays,
  countNights,
  formatDate,
  fromDateKey,
  keyToPickerDate,
  listNights,
  pickerDateToKey,
  todayKey,
} from '@/lib/dates'
import { formatPrice, plural } from '@/lib/format'
import { BOOKING_WINDOW_DAYS, MAX_NIGHTS } from '@/lib/rules'
import { getErrorMessage, useGetBookedNightsQuery, useStartCheckoutMutation } from '@/store/api'
import QueryState from '../ui/QueryState'
import SubmitButton from '../ui/SubmitButton'

/**
 * While the check-out day is being chosen, the next booked night is still allowed,
 * because the guest leaves on the morning before it. Later days are not.
 */
function getCalendarLimits(bookedNights, checkIn, checkOut) {
  const lastDay = addDays(todayKey(), BOOKING_WINDOW_DAYS)
  if (!checkIn || checkOut) return { excluded: bookedNights, maxDay: lastDay }

  const nextBooked = bookedNights.filter((night) => night > checkIn).toSorted()[0] ?? lastDay
  const maxDay = [lastDay, addDays(checkIn, MAX_NIGHTS), nextBooked].toSorted()[0]
  return { excluded: bookedNights.filter((night) => night !== nextBooked), maxDay }
}

function Calendar({ bookedNights, stay, onChange }) {
  const { excluded, maxDay } = getCalendarLimits(bookedNights, stay.checkIn, stay.checkOut)

  const handleChange = ([start, end]) => {
    const checkIn = start && pickerDateToKey(start)
    const checkOut = end && pickerDateToKey(end)
    // A second click on the same day is not a stay, so keep waiting for the check-out day.
    onChange({ checkIn, checkOut: checkOut === checkIn ? null : checkOut })
  }

  return (
    <DatePicker
      inline
      selectsRange
      selected={stay.checkIn && keyToPickerDate(stay.checkIn)}
      startDate={stay.checkIn && keyToPickerDate(stay.checkIn)}
      endDate={stay.checkOut && keyToPickerDate(stay.checkOut)}
      minDate={keyToPickerDate(todayKey())}
      maxDate={keyToPickerDate(maxDay)}
      excludeDates={excluded.map(keyToPickerDate)}
      onChange={handleChange}
    />
  )
}

export default function BookingCard({ room }) {
  const router = useRouter()
  const { data: session } = useSession()
  const query = useGetBookedNightsQuery(room._id)
  const [startCheckout, { isLoading }] = useStartCheckoutMutation()
  const [stay, setStay] = useState({ checkIn: null, checkOut: null })

  const { checkIn, checkOut } = stay
  const nights = checkIn && checkOut ? countNights(checkIn, checkOut) : 0
  const isTaken = nights > 0 && listNights(checkIn, checkOut).some((night) => query.data?.includes(night))

  const book = async () => {
    try {
      const { url } = await startCheckout({ roomId: room._id, checkIn, checkOut }).unwrap()
      window.location.assign(url)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <section className="booking-card" aria-labelledby="booking-heading">
      <h2 id="booking-heading" className="h5">
        <strong className="fs-4">{formatPrice(room.pricePerNight)}</strong>
        <span className="text-secondary fw-normal"> / night</span>
      </h2>
      <p className="text-secondary small">Choose your check-in day, then your check-out day.</p>

      <QueryState query={query}>
        {(bookedNights) => <Calendar bookedNights={bookedNights} stay={stay} onChange={setStay} />}
      </QueryState>

      <div aria-live="polite" className="mt-3">
        {checkIn && !checkOut && <p className="small">Check-in {formatDate(fromDateKey(checkIn))}. Now choose check-out.</p>}
        {isTaken && <p className="text-danger">These dates are not available. Please choose others.</p>}
        {nights > 0 && !isTaken && (
          <dl className="booking-summary">
            <dt>Check-in</dt>
            <dd>{formatDate(fromDateKey(checkIn))}</dd>
            <dt>Check-out</dt>
            <dd>{formatDate(fromDateKey(checkOut))}</dd>
            <dt>{plural(nights, 'night')}</dt>
            <dd>
              <strong>{formatPrice(nights * room.pricePerNight)}</strong>
            </dd>
          </dl>
        )}
      </div>

      {session?.user ? (
        <SubmitButton type="button" onClick={book} loading={isLoading} disabled={nights === 0 || isTaken}>
          {nights > 0 && !isTaken ? `Pay ${formatPrice(nights * room.pricePerNight)}` : 'Choose your dates'}
        </SubmitButton>
      ) : (
        <Link href={`/login?next=${encodeURIComponent(router.asPath)}`} className="btn btn-primary btn-lg w-100">
          Log in to book
        </Link>
      )}
    </section>
  )
}
