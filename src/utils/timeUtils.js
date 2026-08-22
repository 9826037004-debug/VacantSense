/**
 * Time and Schedule Utilities for VacantSense
 */

// Freshness window for crowd reports in minutes
export const CROWD_REPORT_EXPIRY_MINUTES = 20;

/**
 * Format current time as HH:MM string (e.g. "10:30")
 */
export function getCurrentTimeString(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Get current day abbreviated (e.g. "Mon", "Tue")
 */
export function getCurrentDayAbbrev(date = new Date()) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[date.getDay()];
}

/**
 * Compare two HH:MM strings. Returns negative if timeA < timeB, positive if timeA > timeB, 0 if equal.
 */
export function compareTimeStrings(timeA, timeB) {
  const [hA, mA] = timeA.split(':').map(Number);
  const [hB, mB] = timeB.split(':').map(Number);
  if (hA !== hB) return hA - hB;
  return mA - mB;
}

/**
 * Determine if a given time slot is currently active
 */
export function isSlotActive(startTime, endTime, currentTime = getCurrentTimeString()) {
  if (!startTime || !endTime) return false;
  return compareTimeStrings(currentTime, startTime) >= 0 && compareTimeStrings(currentTime, endTime) < 0;
}

/**
 * Find the currently active schedule slot for a room
 * @param {Array} slots - Array of { startTime, endTime, bookedBy, dayOfWeek }
 * @param {Date} date
 */
export function getCurrentScheduleSlot(slots = [], date = new Date()) {
  if (!slots || slots.length === 0) return null;
  const currentDay = getCurrentDayAbbrev(date);
  const currentTime = getCurrentTimeString(date);

  // First try matching today's day (or wildcard slots without dayOfWeek)
  const todaySlots = slots.filter(s => !s.dayOfWeek || s.dayOfWeek.toLowerCase() === currentDay.toLowerCase());

  return todaySlots.find(slot => isSlotActive(slot.startTime, slot.endTime, currentTime)) || null;
}

/**
 * Find the next upcoming slot today
 */
export function getNextScheduleSlot(slots = [], date = new Date()) {
  if (!slots || slots.length === 0) return null;
  const currentDay = getCurrentDayAbbrev(date);
  const currentTime = getCurrentTimeString(date);

  const todaySlots = slots
    .filter(s => !s.dayOfWeek || s.dayOfWeek.toLowerCase() === currentDay.toLowerCase())
    .filter(s => compareTimeStrings(s.startTime, currentTime) > 0)
    .sort((a, b) => compareTimeStrings(a.startTime, b.startTime));

  return todaySlots[0] || null;
}

/**
 * Check if a crowd status report is fresh (less than 20 min old)
 */
export function isReportFresh(timestamp) {
  if (!timestamp) return false;
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const ageInMinutes = (Date.now() - date.getTime()) / (1000 * 60);
  return ageInMinutes >= 0 && ageInMinutes <= CROWD_REPORT_EXPIRY_MINUTES;
}

/**
 * Get human readable relative time (e.g. "3m ago", "Just now")
 */
export function formatTimeAgo(timestamp) {
  if (!timestamp) return 'No reports yet';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (seconds < 30) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
