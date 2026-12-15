import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Returns the start and end of a given day (or today) in IST timezone,
 * converted to UTC Date objects for database querying.
 */
export function getISTDayRange(dateStringOrDate?: string | Date) {
  // If no date provided, use current time
  const targetDate = dateStringOrDate ? new Date(dateStringOrDate) : new Date();
  
  // If a string was provided (like "2024-10-02"), it might be parsed as UTC midnight.
  // We want to treat that year/month/date as the IST year/month/date.
  let isStringDate = typeof dateStringOrDate === 'string';
  
  let targetYear, targetMonth, targetDay;
  if (isStringDate) {
    // e.g. "2024-10-02" -> treat as 2nd Oct.
    const parts = (dateStringOrDate as string).split('-');
    if (parts.length === 3) {
      targetYear = parseInt(parts[0]);
      targetMonth = parseInt(parts[1]) - 1;
      targetDay = parseInt(parts[2]);
    } else {
      // Fallback
      targetYear = targetDate.getUTCFullYear();
      targetMonth = targetDate.getUTCMonth();
      targetDay = targetDate.getUTCDate();
    }
  } else {
    // It's a Date object (like now). We need to see what date it is in IST.
    const currentIST = new Date(targetDate.getTime() + (5.5 * 60 * 60 * 1000));
    targetYear = currentIST.getUTCFullYear();
    targetMonth = currentIST.getUTCMonth();
    targetDay = currentIST.getUTCDate();
  }

  // Create a Date object representing the start of that day in UTC,
  // but we know it's actually IST.
  const startOfISTDay = new Date(Date.UTC(targetYear, targetMonth, targetDay, 0, 0, 0, 0));
  const endOfISTDay = new Date(Date.UTC(targetYear, targetMonth, targetDay, 23, 59, 59, 999));
  
  // Subtract 5.5 hours to get the ACTUAL UTC time for IST midnight
  const startUTC = new Date(startOfISTDay.getTime() - (5.5 * 60 * 60 * 1000));
  const endUTC = new Date(endOfISTDay.getTime() - (5.5 * 60 * 60 * 1000));
  
  return { start: startUTC, end: endUTC };
}

/**
 * Returns the start and end of the current month (or a given date's month) in IST timezone,
 * converted to UTC Date objects for database querying.
 */
export function getISTMonthRange(dateStringOrDate?: string | Date) {
  const targetDate = dateStringOrDate ? new Date(dateStringOrDate) : new Date();
  
  let targetYear: number, targetMonth: number;
  if (typeof dateStringOrDate === 'string') {
    const parts = dateStringOrDate.split('-');
    if (parts.length >= 2) {
      targetYear = parseInt(parts[0], 10);
      targetMonth = parseInt(parts[1], 10) - 1;
    } else {
      const currentIST = new Date(targetDate.getTime() + (5.5 * 60 * 60 * 1000));
      targetYear = currentIST.getUTCFullYear();
      targetMonth = currentIST.getUTCMonth();
    }
  } else {
    const currentIST = new Date(targetDate.getTime() + (5.5 * 60 * 60 * 1000));
    targetYear = currentIST.getUTCFullYear();
    targetMonth = currentIST.getUTCMonth();
  }

  // First day of month at 00:00:00.000 in IST
  const startOfISTMonth = new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0, 0));
  // Last day of month at 23:59:59.999 in IST
  const endOfISTMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0, 23, 59, 59, 999));

  const startUTC = new Date(startOfISTMonth.getTime() - (5.5 * 60 * 60 * 1000));
  const endUTC = new Date(endOfISTMonth.getTime() - (5.5 * 60 * 60 * 1000));

  return { start: startUTC, end: endUTC };
}

/**
 * Formats a Date as YYYY-MM-DD in IST timezone.
 */
export function formatISTDateInput(date: Date = new Date()): string {
  const shifted = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}
