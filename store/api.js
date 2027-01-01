import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

/** The one client for the app's own API. Lists reload by themselves after a change. */
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Rooms', 'Bookings', 'Users', 'Reviews', 'BookedNights'],
  // Another visitor can change any of this, so open pages start with fresh data.
  refetchOnMountOrArgChange: true,
  endpoints: (build) => ({
    // Account
    register: build.mutation({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    verifyEmail: build.mutation({
      query: (token) => ({ url: `/auth/verify/${token}`, method: 'POST' }),
    }),
    forgotPassword: build.mutation({
      query: (body) => ({ url: '/password/forgot', method: 'POST', body }),
    }),
    resetPassword: build.mutation({
      query: ({ token, ...body }) => ({ url: `/password/reset/${token}`, method: 'PUT', body }),
    }),
    updateProfile: build.mutation({
      query: (body) => ({ url: '/me', method: 'PUT', body }),
    }),

    // Booking
    getBookedNights: build.query({
      query: (roomId) => `/rooms/${roomId}/booked-nights`,
      providesTags: ['BookedNights'],
    }),
    startCheckout: build.mutation({
      query: (body) => ({ url: '/checkout', method: 'POST', body }),
      // Also after a failure: the dates may have been taken by somebody else.
      invalidatesTags: ['BookedNights'],
    }),
    finishTestPayment: build.mutation({
      query: ({ id, action }) => ({ url: `/checkout/test/${id}`, method: 'POST', body: { action } }),
    }),
    getMyBookings: build.query({
      query: () => '/bookings',
      providesTags: ['Bookings'],
    }),
    getBooking: build.query({
      query: (id) => `/bookings/${id}`,
      providesTags: ['Bookings'],
    }),
    saveReview: build.mutation({
      query: ({ roomId, ...body }) => ({ url: `/rooms/${roomId}/reviews`, method: 'PUT', body }),
    }),

    // Admin
    getAdminRooms: build.query({
      query: () => '/admin/rooms',
      providesTags: ['Rooms'],
    }),
    createRoom: build.mutation({
      query: (body) => ({ url: '/rooms', method: 'POST', body }),
      invalidatesTags: ['Rooms'],
    }),
    updateRoom: build.mutation({
      query: ({ id, ...body }) => ({ url: `/rooms/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Rooms'],
    }),
    deleteRoom: build.mutation({
      query: (id) => ({ url: `/rooms/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Rooms'],
    }),
    getAdminBookings: build.query({
      query: () => '/admin/bookings',
      providesTags: ['Bookings'],
    }),
    deleteBooking: build.mutation({
      query: (id) => ({ url: `/admin/bookings/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Bookings'],
    }),
    getAdminUsers: build.query({
      query: () => '/admin/users',
      providesTags: ['Users'],
    }),
    updateUser: build.mutation({
      query: ({ id, ...body }) => ({ url: `/admin/users/${id}`, method: 'PUT', body }),
      invalidatesTags: ['Users'],
    }),
    deleteUser: build.mutation({
      query: (id) => ({ url: `/admin/users/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Users'],
    }),
    getRoomReviews: build.query({
      query: (roomId) => `/rooms/${roomId}/reviews`,
      providesTags: ['Reviews'],
    }),
    deleteReview: build.mutation({
      query: ({ roomId, reviewId }) => ({
        url: `/rooms/${roomId}/reviews/${reviewId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Reviews', 'Rooms'],
    }),
  }),
})

export const getErrorMessage = (error) =>
  error?.data?.message ??
  (error?.status === 'FETCH_ERROR'
    ? 'Could not reach the server. Please check your connection.'
    : 'Something went wrong. Please try again.')

export const {
  useRegisterMutation,
  useVerifyEmailMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useUpdateProfileMutation,
  useGetBookedNightsQuery,
  useStartCheckoutMutation,
  useFinishTestPaymentMutation,
  useGetMyBookingsQuery,
  useGetBookingQuery,
  useSaveReviewMutation,
  useGetAdminRoomsQuery,
  useCreateRoomMutation,
  useUpdateRoomMutation,
  useDeleteRoomMutation,
  useGetAdminBookingsQuery,
  useDeleteBookingMutation,
  useGetAdminUsersQuery,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useGetRoomReviewsQuery,
  useDeleteReviewMutation,
} = api
