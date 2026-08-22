import { isReportFresh } from './timeUtils';

/**
 * Computes fused room availability state by merging official schedule and live crowd reports.
 * 
 * @param {Object|null} activeSlot - The currently active official schedule slot ({ bookedBy, startTime, endTime })
 * @param {Object|null} liveStatusDoc - The roomStatus doc from Firestore ({ status, lastUpdatedAt, reportCount })
 * @returns {Object} { status, badgeClass, badgeLabel, confidenceScore, confidenceLevel, explanation }
 */
export function deriveRoomAvailability(activeSlot, liveStatusDoc) {
  const isBookedOfficially = !!activeSlot;
  const rawCrowdStatus = liveStatusDoc?.status; // 'empty' | 'occupied' | 'unknown'
  const isFresh = isReportFresh(liveStatusDoc?.lastUpdatedAt);
  const crowdStatus = isFresh ? rawCrowdStatus : 'unknown';

  // Case 1: Officially Free (No active booking)
  if (!isBookedOfficially) {
    if (crowdStatus === 'empty') {
      return {
        status: 'free',
        badgeClass: 'free',
        badgeLabel: 'Verified Free',
        confidenceScore: 95,
        confidenceLevel: 'high',
        explanation: 'No official booking & confirmed empty by recent student check-in.'
      };
    }
    if (crowdStatus === 'occupied') {
      return {
        status: 'occupied',
        badgeClass: 'occupied',
        badgeLabel: 'Ad-hoc Occupied',
        confidenceScore: 90,
        confidenceLevel: 'high',
        explanation: 'Timetable says free, but crowd reported room is in use.'
      };
    }
    // No recent crowd report
    return {
      status: 'free',
      badgeClass: 'free',
      badgeLabel: 'Likely Free (Sched)',
      confidenceScore: 75,
      confidenceLevel: 'medium',
      explanation: 'Free on official timetable; awaiting live student verification.'
    };
  }

  // Case 2: Officially Booked (Has active booking: e.g. "CS101")
  if (isBookedOfficially) {
    if (crowdStatus === 'empty') {
      // The "Phantom Booking" killer feature
      return {
        status: 'free',
        badgeClass: 'free',
        badgeLabel: 'Phantom Free',
        confidenceScore: 85,
        confidenceLevel: 'high',
        explanation: `Booked for "${activeSlot.bookedBy}", but crowd verified the room is sitting empty!`
      };
    }
    if (crowdStatus === 'occupied') {
      return {
        status: 'occupied',
        badgeClass: 'occupied',
        badgeLabel: 'In Session',
        confidenceScore: 95,
        confidenceLevel: 'high',
        explanation: `Class in session: "${activeSlot.bookedBy}". Confirmed by live report.`
      };
    }
    // No recent crowd report for booked room
    return {
      status: 'booked',
      badgeClass: 'booked',
      badgeLabel: 'Booked (Sched)',
      confidenceScore: 80,
      confidenceLevel: 'medium',
      explanation: `Officially scheduled: "${activeSlot.bookedBy}". Unverified by live scan.`
    };
  }

  // Fallback
  return {
    status: 'unconfirmed',
    badgeClass: 'unconfirmed',
    badgeLabel: 'Unconfirmed',
    confidenceScore: 50,
    confidenceLevel: 'low',
    explanation: 'Awaiting timetable and crowd data.'
  };
}
