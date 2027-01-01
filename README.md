# Room Book

A hotel room booking app built with Next.js and MongoDB. Guests search rooms, pick free dates, pay with
Stripe and review their stay. Admins manage rooms, bookings, users and reviews.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2-764ABC?logo=redux&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_9-47A248?logo=mongodb&logoColor=white)
![NextAuth.js](https://img.shields.io/badge/NextAuth.js-4-5A3FC0)
![Stripe](https://img.shields.io/badge/Stripe-Checkout-635BFF?logo=stripe&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-images-3448C5?logo=cloudinary&logoColor=white)

![Room list with search](screenshots/home.png)

## Features

**Guests**

- Search rooms by city, number of guests and room type
- See booked nights in the calendar and book the free ones
- Pay with Stripe Checkout, then view and print the booking
- Write one review per booked room, and change it later
- Sign up with email confirmation, reset a forgotten password, edit the profile and picture

**Admins**

- Add, edit and delete rooms with up to six images
- View and delete bookings
- Change a user's details or role, or delete the user
- Read and delete the reviews of a room

## Screenshots

| Room page | Payment (local test mode) |
| --- | --- |
| ![Room page with calendar](screenshots/room.png) | ![Local test payment page](screenshots/test-payment.png) |

| Booking | My bookings |
| --- | --- |
| ![Booking details](screenshots/booking.png) | ![My bookings](screenshots/my-bookings.png) |

| Admin: rooms | Admin: bookings |
| --- | --- |
| ![Admin room list](screenshots/admin-rooms.png) | ![Admin booking list](screenshots/admin-bookings.png) |

| Admin: add a room | Room page on a phone | Admin on a phone |
| --- | --- | --- |
| ![Add a room form](screenshots/admin-add-room.png) | ![Room page on a phone](screenshots/mobile-room.png) | ![Admin bookings on a phone](screenshots/mobile-admin.png) |

## Tech stack

Next.js 16 (pages router) serves both the pages and the API. Data is stored in MongoDB through Mongoose.
The browser talks to the API with RTK Query from Redux Toolkit. NextAuth handles logins, Zod checks all
input, and the UI uses Bootstrap 5. Stripe takes payments, Cloudinary stores images and Nodemailer sends
email.

## Run it locally

You need:

- Node.js 20.19 or newer (`node --version`)
- MongoDB running on `127.0.0.1:27017`

No Stripe, Cloudinary or email account is needed.

1. Get the code and install the packages.

   ```bash
   git clone https://github.com/Harshitr2001/RoomBook.git
   cd RoomBook
   npm install
   ```

2. Create your settings file.

   ```bash
   cp .env.example .env
   openssl rand -hex 32
   ```

   Open `.env` and paste the printed value as `NEXTAUTH_SECRET`.

3. Add the demo rooms, users and bookings. This replaces everything in the local `roombook` database.

   ```bash
   npm run seed
   ```

4. Start the app.

   ```bash
   npm run dev
   ```

5. Open http://localhost:4101 and log in. The password for each account is `roombook123`.

   | Email | Role |
   | --- | --- |
   | `guest@roombook.test` | Guest with bookings and reviews |
   | `guest2@roombook.test` | Guest |
   | `admin@roombook.test` | Admin |

Without the optional keys, the app uses local replacements:

| Service | Without keys |
| --- | --- |
| Stripe | A page marked "Local test mode" where you simulate the payment |
| Cloudinary | Images are saved in `public/uploads` |
| Email | The message, with its link, is printed in the terminal |

These only exist in local use. In production every page answers with an error until all services are configured,
and the missing names are in the server log.

## Environment variables

| Name | Needed | Purpose |
| --- | --- | --- |
| `DB_URI` | Always | MongoDB connection string |
| `NEXTAUTH_URL` | Always | Public address of the site, used in email links and Stripe redirects |
| `NEXTAUTH_SECRET` | Always | Signs the login cookie, 32 characters or more |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Production | Payments |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Production | Image uploads |
| `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL` | Production | Email login and sender |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM_NAME` | Optional | Default to Gmail on port 465 and "Room Book" |

None of these reach the browser. They are checked when the server starts, and the log names each one that is missing or wrong.

### Stripe webhook

Bookings are only marked as paid by the webhook. In the Stripe dashboard, send the events
`checkout.session.completed` and `checkout.session.expired` to `https://your-site/api/webhook`.

## How booking works

- The browser sends a room and two dates. The server works out the nights and the price.
- Each booked night is one document with a unique index on room and night, so MongoDB refuses a second
  booking even when two people press the button at the same moment.
- The dates are held for 35 minutes while the guest pays. An unpaid hold frees them again.
- If a payment arrives after the hold ended and somebody else has the dates, it is refunded.
- The check-out day is not a booked night, so the next guest can arrive that day.

## Project layout

```text
pages/         pages and, in pages/api, thin API routes
components/    UI, grouped by rooms, bookings, account, admin and shared parts
store/         Redux store and the API client
lib/           dates, prices and limits shared by browser and server
server/        settings, database, login, email and images
  http/        error handling and access checks for routes and pages
  models/      Mongoose models
  services/    the rules for accounts, rooms, bookings, payments and reviews
scripts/       demo data
tests/         automated tests
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run build` | Creates the production build |
| `npm start` | Runs the production build. Needs every production setting |
| `npm run seed` | Replaces the local data with demo data |
| `npm test` | Runs the tests in a separate `roombook_test` database |
| `npm run lint` | Checks the code with ESLint |

The tests cover prices, overlapping and simultaneous bookings, the Stripe webhook, logins, password
resets and who may see or change what. Calls to Stripe itself are replaced in the tests.

## Known limits

- Login attempts are not rate limited.
- Guests cannot cancel a paid booking. When an admin deletes one, the refund has to be made in Stripe.
- All dates use Indian time, and prices are in Indian rupees.
