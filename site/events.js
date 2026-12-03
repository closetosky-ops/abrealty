export const eventLimits = {
  title: 160, description: 380, category: 65, startDate: 10, endDate: 10,
  startTime: 5, location: 160, beneficiary: 160, rsvpUrl: 1200, details: 16000,
  recap: 16000, galleryUrl: 1200, alt: 180, credit: 250,
};

const chicagoDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit',
});
const shortDate = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'medium' });
const longDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
});
const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' });

export function dateInChicago(now = new Date()) {
  const parts = Object.fromEntries(chicagoDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

function lastDate(event) {
  return event.endDate || event.startDate;
}

export function eventHasEnded(event, today = dateInChicago()) {
  const last = lastDate(event);
  return Boolean(last && last < today);
}

export function splitEvents(events, now = new Date()) {
  const today = dateInChicago(now);
  const upcoming = [];
  const past = [];
  for (const event of events) {
    (eventHasEnded(event, today) ? past : upcoming).push(event);
  }
  const compareStart = (first, second) => first.startDate.localeCompare(second.startDate) ||
    (first.startTime || '99:99').localeCompare(second.startTime || '99:99') || first.title.localeCompare(second.title);
  upcoming.sort(compareStart);
  past.sort((first, second) => lastDate(second).localeCompare(lastDate(first)) || compareStart(second, first));
  return { upcoming, past };
}

export function formatEventDate(value, compact = false) {
  return (compact ? shortDate : longDate).format(new Date(`${value}T00:00:00Z`));
}

export function formatEventTime(value) {
  return `${clock.format(new Date(`2000-01-01T${value}:00Z`))} CT`;
}
