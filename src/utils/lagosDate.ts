const LAGOS_TIME_ZONE = "Africa/Lagos";

const lagosDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: LAGOS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const lagosHumanDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: LAGOS_TIME_ZONE,
  weekday: "short",
  month: "short",
  day: "numeric",
});

export const getLagosDateString = (input: Date | string | number = new Date()): string => {
  const date = input instanceof Date ? input : new Date(input);
  return lagosDateFormatter.format(date);
};

export const parseDateStringUtc = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
};

export const shiftDateString = (dateStr: string, days: number): string => {
  const nextDate = parseDateStringUtc(dateStr);
  nextDate.setUTCDate(nextDate.getUTCDate() + days);
  return lagosDateFormatter.format(nextDate);
};

export const getWeekRange = (targetDate: string) => {
  const date = parseDateStringUtc(targetDate);
  const dayOfWeek = date.getUTCDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const start = shiftDateString(targetDate, mondayOffset);
  const end = shiftDateString(start, 6);
  return { start, end };
};

export const getMonthRange = (targetDate: string) => {
  const [year, month] = targetDate.split("-").map(Number);
  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const monthEndDate = new Date(Date.UTC(year, month, 0, 12, 0, 0));
  return {
    start: monthStart,
    end: lagosDateFormatter.format(monthEndDate),
  };
};

export const getDateRange = (startDate: string, endDate: string): string[] => {
  const values: string[] = [];
  let cursor = startDate;
  while (cursor <= endDate) {
    values.push(cursor);
    cursor = shiftDateString(cursor, 1);
  }
  return values;
};

export const formatLagosHumanDate = (dateStr: string): string => {
  return lagosHumanDateFormatter.format(parseDateStringUtc(dateStr));
};

export const getWeekdayLabel = (dateStr: string): string => {
  return formatLagosHumanDate(dateStr).split(",")[0] || formatLagosHumanDate(dateStr);
};

export { LAGOS_TIME_ZONE };
