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
