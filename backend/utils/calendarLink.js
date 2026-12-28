const toCalendarStamp = (date, time) => `${date.replaceAll('-', '')}T${time.replace(':', '')}00`;

/**
 * "Add to Google Calendar" link the customer can click - works without any OAuth.
 */
export const buildCustomerCalendarUrl = ({ business, service, booking }) => {
  const businessName = business.businessName || business.name || 'BookMe';
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${service.name} with ${businessName}`,
    dates: `${toCalendarStamp(booking.date, booking.startTime)}/${toCalendarStamp(booking.date, booking.endTime)}`,
    details: [`Booked via BookMe`, booking.notes ? `Notes: ${booking.notes}` : ''].filter(Boolean).join('\n'),
    ctz: business.timezone || 'Asia/Kolkata',
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};
