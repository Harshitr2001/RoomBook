// Stays are whole nights at the hotel, so dates travel as plain "YYYY-MM-DD" keys.
// In the database a key is stored as midnight in the hotel's time zone.

const HOTEL_TIME_ZONE = 'Asia/Kolkata'
const HOTEL_UTC_OFFSET = '+05:30'
const DAY_MS = 24 * 60 * 60 * 1000

const keyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: HOTEL_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const displayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: HOTEL_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export const toDateKey = (date) => keyFormat.format(new Date(date))

export const fromDateKey = (key) => new Date(`${key}T00:00:00${HOTEL_UTC_OFFSET}`)

export const todayKey = () => toDateKey(new Date())

export const addDays = (key, days) => toDateKey(fromDateKey(key).getTime() + days * DAY_MS)

export const countNights = (checkIn, checkOut) =>
  Math.round((fromDateKey(checkOut) - fromDateKey(checkIn)) / DAY_MS)

/** Every night of the stay. The check-out day is not a night. */
export const listNights = (checkIn, checkOut) =>
  Array.from({ length: Math.max(0, countNights(checkIn, checkOut)) }, (_, i) => addDays(checkIn, i))

export const formatDate = (date) => displayFormat.format(new Date(date))

// The date picker works with Date objects at midnight in the visitor's own time zone.
export const keyToPickerDate = (key) => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const pickerDateToKey = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
