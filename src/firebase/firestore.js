import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  onSnapshot, 
  serverTimestamp, 
  query, 
  orderBy, 
  limit,
  writeBatch
} from 'firebase/firestore';
import { db, isLiveFirebaseConfigured } from './config';
import { mockStore } from './mockStore';

/**
 * 1. Subscribe to Rooms Collection
 */
export function subscribeToRooms(callback) {
  if (isLiveFirebaseConfigured && db) {
    try {
      const q = collection(db, 'rooms');
      return onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const rooms = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          callback(rooms);
        } else {
          // If Firestore is empty, fall back to mock seed
          mockStore.subscribeRooms(callback);
        }
      }, (err) => {
        console.warn("Firestore rooms error, falling back to mockStore:", err);
        mockStore.subscribeRooms(callback);
      });
    } catch (e) {
      console.warn("Error setting up rooms listener, using mockStore:", e);
      return mockStore.subscribeRooms(callback);
    }
  } else {
    return mockStore.subscribeRooms(callback);
  }
}

/**
 * 2. Subscribe to Room Status Collection
 */
export function subscribeToRoomStatus(callback) {
  if (isLiveFirebaseConfigured && db) {
    try {
      const q = collection(db, 'roomStatus');
      return onSnapshot(q, (snapshot) => {
        const statuses = {};
        snapshot.docs.forEach(d => {
          statuses[d.id] = { roomId: d.id, ...d.data() };
        });
        callback(statuses);
      }, (err) => {
        console.warn("Firestore roomStatus error, falling back to mockStore:", err);
        mockStore.subscribeRoomStatus(callback);
      });
    } catch (e) {
      return mockStore.subscribeRoomStatus(callback);
    }
  } else {
    return mockStore.subscribeRoomStatus(callback);
  }
}

/**
 * 3. Subscribe to Schedule Collection (or mapped by roomId)
 */
export function subscribeToSchedule(callback) {
  if (isLiveFirebaseConfigured && db) {
    try {
      const scheduleMap = {};
      const roomsRef = collection(db, 'rooms');
      
      // Listen to schedule slots across rooms
      return onSnapshot(roomsRef, (roomsSnap) => {
        roomsSnap.docs.forEach(roomDoc => {
          const roomId = roomDoc.id;
          const slotsRef = collection(db, `schedule/${roomId}/slots`);
          onSnapshot(slotsRef, (slotsSnap) => {
            scheduleMap[roomId] = slotsSnap.docs.map(s => ({ id: s.id, ...s.data() }));
            callback({ ...scheduleMap });
          });
        });
      }, (err) => {
        console.warn("Firestore schedule error, falling back to mockStore:", err);
        mockStore.subscribeSchedule(callback);
      });
    } catch (e) {
      return mockStore.subscribeSchedule(callback);
    }
  } else {
    return mockStore.subscribeSchedule(callback);
  }
}

/**
 * 4. Subscribe to Usage Logs Collection for Admin Analytics
 */
export function subscribeToUsageLogs(callback) {
  if (isLiveFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'usageLogs'), orderBy('timestamp', 'desc'), limit(100));
      return onSnapshot(q, (snapshot) => {
        const logs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        callback(logs);
      }, (err) => {
        console.warn("Firestore usageLogs error, falling back to mockStore:", err);
        mockStore.subscribeUsageLogs(callback);
      });
    } catch (e) {
      return mockStore.subscribeUsageLogs(callback);
    }
  } else {
    return mockStore.subscribeUsageLogs(callback);
  }
}

/**
 * 5. Report Room Status (Crowd Check-In Action)
 * Anonymous write to roomStatus/{roomId} and append-only log to usageLogs
 */
export async function reportRoomStatus(roomId, status) {
  if (!roomId || !status) throw new Error("Room ID and status are required");

  if (isLiveFirebaseConfigured && db) {
    try {
      const statusRef = doc(db, 'roomStatus', roomId);
      await setDoc(statusRef, {
        roomId,
        status, // 'empty' | 'occupied' | 'unknown'
        lastUpdatedAt: serverTimestamp(),
        confidence: 'high',
        reportedVia: 'qr_code_web'
      }, { merge: true });

      // Append to usageLogs
      const logsRef = collection(db, 'usageLogs');
      await addDoc(logsRef, {
        roomId,
        status,
        timestamp: serverTimestamp(),
        reportedVia: 'qr_code_web'
      });

      return { success: true };
    } catch (err) {
      console.warn("Error writing to Firestore, falling back to mockStore:", err);
      return await mockStore.reportRoomStatus(roomId, status);
    }
  } else {
    return await mockStore.reportRoomStatus(roomId, status);
  }
}

/**
 * 6. Batch Seed Rooms from CSV Data
 */
export async function seedRooms(roomsArray) {
  if (!roomsArray || roomsArray.length === 0) return { count: 0 };

  if (isLiveFirebaseConfigured && db) {
    try {
      const batch = writeBatch(db);
      roomsArray.forEach(room => {
        const roomRef = doc(db, 'rooms', room.roomId);
        batch.set(roomRef, room, { merge: true });
      });
      await batch.commit();
      return { count: roomsArray.length };
    } catch (err) {
      console.warn("Firestore batch seed rooms error, saving to mockStore:", err);
      return await mockStore.seedRooms(roomsArray);
    }
  } else {
    return await mockStore.seedRooms(roomsArray);
  }
}

/**
 * 7. Batch Seed Schedule from CSV Data
 */
export async function seedSchedule(scheduleArray) {
  if (!scheduleArray || scheduleArray.length === 0) return { count: 0 };

  if (isLiveFirebaseConfigured && db) {
    try {
      const batch = writeBatch(db);
      scheduleArray.forEach(slot => {
        const slotRef = doc(collection(db, `schedule/${slot.roomId}/slots`));
        batch.set(slotRef, {
          startTime: slot.startTime,
          endTime: slot.endTime,
          bookedBy: slot.bookedBy,
          dayOfWeek: slot.dayOfWeek || 'Mon'
        });
      });
      await batch.commit();
      return { count: scheduleArray.length };
    } catch (err) {
      console.warn("Firestore batch seed schedule error, saving to mockStore:", err);
      return await mockStore.seedSchedule(scheduleArray);
    }
  } else {
    return await mockStore.seedSchedule(scheduleArray);
  }
}
