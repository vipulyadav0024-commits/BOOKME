import client from './client';

export const getPublicBusiness = (slug) => client.get(`/public/${slug}`);
export const getPublicSlots = (slug, params) => client.get(`/public/${slug}/slots`, { params });
export const requestPublicBookingOtp = (slug, customerEmail) => client.post(`/public/${slug}/otp`, { customerEmail });
export const verifyPublicBookingOtp = (slug, payload) => client.post(`/public/${slug}/otp/verify`, payload);
export const createPublicBooking = (slug, payload) => client.post(`/public/${slug}/bookings`, payload);
export const getBookingStatus = (params) => client.get('/public/bookings/status', { params });
export const cancelPublicBookingPayment = (bookingId) =>
  client.post('/public/bookings/cancel-payment', { booking_id: bookingId });
