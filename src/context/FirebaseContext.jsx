import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  subscribeToRooms, 
  subscribeToRoomStatus, 
  subscribeToSchedule, 
  subscribeToUsageLogs,
  reportRoomStatus,
  seedRooms,
  seedSchedule
} from '../firebase/firestore';
import { initAnonymousAuth } from '../firebase/auth';
import { isLiveFirebaseConfigured } from '../firebase/config';

const FirebaseContext = createContext(null);

export function FirebaseProvider({ children }) {
  const [rooms, setRooms] = useState([]);
  const [roomStatuses, setRoomStatuses] = useState({});
  const [schedule, setSchedule] = useState({});
  const [usageLogs, setUsageLogs] = useState([]);
  const [user, setUser] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);

  // 1. Initialize Anonymous Auth
  useEffect(() => {
    const unsubscribeAuth = initAnonymousAuth((userData) => {
      setUser(userData);
    });
    return () => {
      if (typeof unsubscribeAuth === 'function') unsubscribeAuth();
    };
  }, []);

  // 2. Real-time Clock Ticker (updates every 10 seconds for slot transitions & freshness)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // 3. Real-time Firestore Subscriptions
  useEffect(() => {
    let unsubs = [];

    const unsubRooms = subscribeToRooms((roomsData) => {
      setRooms(roomsData);
      setLoading(false);
    });
    unsubs.push(unsubRooms);

    const unsubStatus = subscribeToRoomStatus((statusData) => {
      setRoomStatuses(statusData);
    });
    unsubs.push(unsubStatus);

    const unsubSchedule = subscribeToSchedule((scheduleData) => {
      setSchedule(scheduleData);
    });
    unsubs.push(unsubSchedule);

    const unsubLogs = subscribeToUsageLogs((logsData) => {
      setUsageLogs(logsData);
    });
    unsubs.push(unsubLogs);

    return () => {
      unsubs.forEach(fn => {
        if (typeof fn === 'function') fn();
      });
    };
  }, []);

  // 4. Report Room Status Action
  const submitStatus = async (roomId, status) => {
    // Optimistic UI update
    setRoomStatuses(prev => ({
      ...prev,
      [roomId]: {
        roomId,
        status,
        lastUpdatedAt: new Date(),
        reportCount: (prev[roomId]?.reportCount || 0) + 1,
        confidence: 'high'
      }
    }));

    try {
      return await reportRoomStatus(roomId, status);
    } catch (err) {
      console.error("Failed to submit status:", err);
      throw err;
    }
  };

  const importRooms = async (roomsArray) => {
    return await seedRooms(roomsArray);
  };

  const importSchedule = async (scheduleArray) => {
    return await seedSchedule(scheduleArray);
  };

  const value = {
    rooms,
    roomStatuses,
    schedule,
    usageLogs,
    user,
    currentTime,
    loading,
    isLive: isLiveFirebaseConfigured,
    submitStatus,
    importRooms,
    importSchedule
  };

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const context = useContext(FirebaseContext);
  if (!context) {
    throw new Error("useFirebase must be used within a FirebaseProvider");
  }
  return context;
}
