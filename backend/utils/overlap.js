/** Two HH:mm ranges overlap when each starts before the other ends. */
export const timesOverlap = (startA, endA, startB, endB) => startA < endB && startB < endA;

export const toMinutes = (time = '00:00') => {
  const [h, m] = String(time).split(':').map(Number);
  return h * 60 + (m || 0);
};

export const toTimeString = (minutes) => {
  const h = String(Math.floor(minutes / 60)).padStart(2, '0');
  const m = String(minutes % 60).padStart(2, '0');
  return `${h}:${m}`;
};

export const isValidTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));
export const isValidDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value)) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
