import moment from 'moment';

export const AVAILABILITY_WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

export const AVAILABILITY_MOMENTS = ['morning', 'afternoon', 'evening'];

// The hours behind each part of the grid: morning 07-12, afternoon 12-18,
// evening 18-01. A meeting is offered at the start of the window, an hour in
// for the morning so nobody is invited at seven.
export const AVAILABILITY_START_HOUR: Record<string, number> = { morning: 9, afternoon: 14, evening: 18 };

// Which part of the grid a given time falls into.
export const availabilityMomentOf = (value: moment.Moment): string => {
  const hour = value.hour();
  if (hour >= 18 || hour < 7) return 'evening';
  return hour < 12 ? 'morning' : 'afternoon';
};

// Next occurrence of a {weekday}_{morning|afternoon|evening} grid slot, at
// least tomorrow, at the start of that window.
export const nextAvailabilityOccurrence = (slot: string): moment.Moment | null => {
  const [day, momentOfDay] = slot.split('_');
  const weekday = AVAILABILITY_WEEKDAYS.indexOf(day);
  if (weekday < 0) return null;
  let date = moment()
    .isoWeekday(weekday + 1)
    .hour(AVAILABILITY_START_HOUR[momentOfDay] ?? 9)
    .minute(0)
    .second(0)
    .millisecond(0);
  while (date.isBefore(moment().add(1, 'day'))) {
    date = date.clone().add(1, 'week');
  }
  return date;
};

// Every upcoming occurrence of what the candidate ticked, over the coming
// weeks, in chronological order.
export const availabilityOccurrences = (availability: string[], weeks = 4): moment.Moment[] => {
  const out: moment.Moment[] = [];
  availability.forEach((slot) => {
    const first = nextAvailabilityOccurrence(slot);
    if (!first) return;
    for (let week = 0; week < weeks; week += 1) {
      out.push(first.clone().add(week, 'week'));
    }
  });
  return out.sort((a, b) => a.valueOf() - b.valueOf());
};

// The earliest upcoming slot among everything the candidate ticked.
export const nearestAvailabilitySlot = (availability: string[]): moment.Moment | null => {
  const dates = availability
    .map(nextAvailabilityOccurrence)
    .filter((d): d is moment.Moment => !!d)
    .sort((a, b) => a.valueOf() - b.valueOf());
  return dates[0] ?? null;
};
