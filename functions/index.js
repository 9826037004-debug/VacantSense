const { onDocumentWritten } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onRequest } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// Status expiry threshold in minutes
const EXPIRY_MINUTES = 20;

/**
 * Core helper: Marks room statuses older than EXPIRY_MINUTES as "unknown" / unconfirmed
 */
async function cleanupStaleStatuses() {
  const cutoffTime = new Date(Date.now() - EXPIRY_MINUTES * 60 * 1000);
  const cutoffTimestamp = Timestamp.fromDate(cutoffTime);

  const snapshot = await db.collection("roomStatus")
    .where("lastUpdatedAt", "<", cutoffTimestamp)
    .where("status", "in", ["empty", "occupied"])
    .get();

  if (snapshot.empty) {
    return { modifiedCount: 0, message: "No stale room statuses found." };
  }

  const batch = db.batch();
  let count = 0;

  snapshot.forEach((doc) => {
    batch.update(doc.ref, {
      status: "unknown",
      confidence: "unconfirmed",
      autoExpiredAt: FieldValue.serverTimestamp(),
      staleReason: `Exceeded ${EXPIRY_MINUTES}min freshness window without new crowd reports`
    });
    count++;
  });

  await batch.commit();
  console.log(`Auto-expired ${count} stale room statuses.`);
  return { modifiedCount: count, message: `Auto-expired ${count} stale room statuses.` };
}

/**
 * 1. Scheduled Cloud Function (Runs every 5 minutes on Cloud Scheduler)
 */
exports.expireStaleRoomStatuses = onSchedule("every 5 minutes", async (event) => {
  try {
    const result = await cleanupStaleStatuses();
    console.log("Scheduled expiry run result:", result);
  } catch (error) {
    console.error("Error in expireStaleRoomStatuses:", error);
  }
});

/**
 * 2. HTTP Callable Trigger for instant on-demand status expiry (free tier friendly)
 */
exports.expireStaleHttp = onRequest(async (req, res) => {
  try {
    const result = await cleanupStaleStatuses();
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error("Error running expireStaleHttp:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 3. Firestore Trigger: Logs anonymous room status updates to usageLogs for analytics
 */
exports.onRoomStatusUpdated = onDocumentWritten("roomStatus/{roomId}", async (event) => {
  const afterData = event.data?.after?.data();
  if (!afterData) return null; // Document was deleted

  // Avoid logging auto-expirations as crowd reports
  if (afterData.status === "unknown") return null;

  try {
    await db.collection("usageLogs").add({
      roomId: event.params.roomId,
      status: afterData.status,
      timestamp: afterData.lastUpdatedAt || FieldValue.serverTimestamp(),
      reportedVia: afterData.reportedVia || "qr_code_web",
      // Strictly NO user identifier or IP attached
    });
    console.log(`Anonymous usage log recorded for room ${event.params.roomId}: ${afterData.status}`);
  } catch (error) {
    console.error("Error writing usage log:", error);
  }
  return null;
});
