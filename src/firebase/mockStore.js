/**
 * In-Memory Reactive Store for Zero-Config Demo Mode.
 * Mirrors Firestore collections with real-time subscription callbacks and simulated network latency.
 */

const INITIAL_ROOMS = [
  { id: 'ENG-101', roomId: 'ENG-101', name: 'Turing Auditorium', building: 'Engineering Block', floor: 1, capacity: 120, type: 'seminar hall' },
  { id: 'ENG-102', roomId: 'ENG-102', name: 'Ada Lovelace Lab', building: 'Engineering Block', floor: 1, capacity: 45, type: 'lab' },
  { id: 'ENG-201', roomId: 'ENG-201', name: 'Von Neumann Hall', building: 'Engineering Block', floor: 2, capacity: 60, type: 'classroom' },
  { id: 'ENG-202', roomId: 'ENG-202', name: 'Shannon Network Lab', building: 'Engineering Block', floor: 2, capacity: 40, type: 'lab' },
  { id: 'SCI-101', roomId: 'SCI-101', name: 'Curie Lecture Hall', building: 'Science Complex', floor: 1, capacity: 90, type: 'classroom' },
  { id: 'SCI-102', roomId: 'SCI-102', name: 'Ramanujan Math Lab', building: 'Science Complex', floor: 1, capacity: 35, type: 'lab' },
  { id: 'SCI-201', roomId: 'SCI-201', name: 'Einstein Seminar Hall', building: 'Science Complex', floor: 2, capacity: 150, type: 'seminar hall' },
  { id: 'SCI-202', roomId: 'SCI-202', name: 'Bose Physics Lab', building: 'Science Complex', floor: 2, capacity: 50, type: 'lab' },
  { id: 'LIB-G01', roomId: 'LIB-G01', name: 'Quiet Study Pod A', building: 'Central Library', floor: 0, capacity: 25, type: 'classroom' },
  { id: 'LIB-G02', roomId: 'LIB-G02', name: 'Collaborative Space 1', building: 'Central Library', floor: 0, capacity: 30, type: 'classroom' },
  { id: 'LIB-101', roomId: 'LIB-101', name: 'Digital Innovation Hub', building: 'Central Library', floor: 1, capacity: 40, type: 'lab' },
  { id: 'MGMT-101', roomId: 'MGMT-101', name: 'Drucker Case Room', building: 'Management Block', floor: 1, capacity: 75, type: 'classroom' }
];

const INITIAL_SCHEDULE = {
  'ENG-101': [
    { id: 's1', startTime: '09:00', endTime: '11:00', bookedBy: 'CS101 Intro to Computing', dayOfWeek: 'Mon' },
    { id: 's2', startTime: '11:30', endTime: '13:00', bookedBy: 'CS302 Distributed Systems', dayOfWeek: 'Mon' },
    { id: 's3', startTime: '14:00', endTime: '16:00', bookedBy: 'Robotics Workshop', dayOfWeek: 'Mon' },
    { id: 's4', startTime: '16:15', endTime: '18:00', bookedBy: 'Open Q&A Session', dayOfWeek: 'Mon' }
  ],
  'ENG-102': [
    { id: 's5', startTime: '09:00', endTime: '12:00', bookedBy: 'CS204 Database Lab', dayOfWeek: 'Mon' },
    { id: 's6', startTime: '13:30', endTime: '15:30', bookedBy: 'AI Systems Practicum', dayOfWeek: 'Mon' }
  ],
  'ENG-201': [
    { id: 's7', startTime: '08:30', endTime: '10:00', bookedBy: 'MATH201 Linear Algebra', dayOfWeek: 'Mon' },
    { id: 's8', startTime: '10:15', endTime: '11:45', bookedBy: 'EE101 Circuit Analysis', dayOfWeek: 'Mon' },
    { id: 's9', startTime: '13:00', endTime: '14:30', bookedBy: 'CS301 Algorithm Design', dayOfWeek: 'Mon' }
  ],
  'ENG-202': [
    { id: 's10', startTime: '10:00', endTime: '12:00', bookedBy: 'NET301 Computer Networks Lab', dayOfWeek: 'Mon' },
    { id: 's11', startTime: '14:00', endTime: '17:00', bookedBy: 'CYBER401 Security Lab', dayOfWeek: 'Mon' }
  ],
  'SCI-101': [
    { id: 's12', startTime: '09:00', endTime: '10:30', bookedBy: 'CHEM101 Organic Chemistry', dayOfWeek: 'Mon' },
    { id: 's13', startTime: '11:00', endTime: '12:30', bookedBy: 'BIO201 Cell Biology', dayOfWeek: 'Mon' },
    { id: 's14', startTime: '15:00', endTime: '16:30', bookedBy: 'ENV101 Ecology Studies', dayOfWeek: 'Mon' }
  ],
  'SCI-102': [
    { id: 's15', startTime: '10:00', endTime: '12:00', bookedBy: 'STAT202 Probability & Stats', dayOfWeek: 'Mon' },
    { id: 's16', startTime: '14:00', endTime: '16:00', bookedBy: 'MATH305 Numerical Analysis', dayOfWeek: 'Mon' }
  ],
  'SCI-201': [
    { id: 's17', startTime: '11:00', endTime: '13:00', bookedBy: 'Department Colloquium', dayOfWeek: 'Mon' },
    { id: 's18', startTime: '14:30', endTime: '16:30', bookedBy: 'Graduate Research Seminar', dayOfWeek: 'Mon' }
  ],
  'SCI-202': [
    { id: 's19', startTime: '09:00', endTime: '12:00', bookedBy: 'PHYS102 Mechanics Lab', dayOfWeek: 'Mon' },
    { id: 's20', startTime: '13:30', endTime: '16:30', bookedBy: 'PHYS202 Quantum Lab', dayOfWeek: 'Mon' }
  ],
  'LIB-G01': [
    { id: 's21', startTime: '10:00', endTime: '12:00', bookedBy: 'Open Group Discussion', dayOfWeek: 'Mon' }
  ],
  'LIB-G02': [
    { id: 's22', startTime: '13:00', endTime: '15:00', bookedBy: 'Hackathon Team Brainstorm', dayOfWeek: 'Mon' }
  ],
  'LIB-101': [
    { id: 's23', startTime: '09:00', endTime: '11:00', bookedBy: 'VR/AR Dev Cohort', dayOfWeek: 'Mon' },
    { id: 's24', startTime: '14:00', endTime: '17:00', bookedBy: 'Campus AI Hack Lab', dayOfWeek: 'Mon' }
  ],
  'MGMT-101': [
    { id: 's25', startTime: '09:30', endTime: '11:00', bookedBy: 'MGT201 Organizational Behavior', dayOfWeek: 'Mon' },
    { id: 's26', startTime: '11:30', endTime: '13:00', bookedBy: 'FIN301 Financial Modeling', dayOfWeek: 'Mon' },
    { id: 's27', startTime: '14:30', endTime: '16:00', bookedBy: 'MKT101 Principles of Marketing', dayOfWeek: 'Mon' }
  ]
};

// Initial simulated live statuses (with realistic recent timestamps)
const now = Date.now();
const INITIAL_STATUSES = {
  'ENG-101': { roomId: 'ENG-101', status: 'empty', lastUpdatedAt: new Date(now - 3 * 60 * 1000), reportCount: 4, confidence: 'high' },
  'ENG-102': { roomId: 'ENG-102', status: 'occupied', lastUpdatedAt: new Date(now - 7 * 60 * 1000), reportCount: 6, confidence: 'high' },
  'ENG-201': { roomId: 'ENG-201', status: 'empty', lastUpdatedAt: new Date(now - 12 * 60 * 1000), reportCount: 2, confidence: 'high' },
  'SCI-101': { roomId: 'SCI-101', status: 'occupied', lastUpdatedAt: new Date(now - 1 * 60 * 1000), reportCount: 8, confidence: 'high' },
  'LIB-G01': { roomId: 'LIB-G01', status: 'empty', lastUpdatedAt: new Date(now - 5 * 60 * 1000), reportCount: 3, confidence: 'high' },
  'LIB-101': { roomId: 'LIB-101', status: 'occupied', lastUpdatedAt: new Date(now - 15 * 60 * 1000), reportCount: 5, confidence: 'high' },
  // ENG-202, SCI-102, SCI-201, SCI-202, LIB-G02, MGMT-101 will start as unknown / schedule only
};

// Initial simulated usage logs for analytics
const INITIAL_LOGS = [
  { id: 'l1', roomId: 'ENG-101', status: 'empty', timestamp: new Date(now - 25 * 60 * 1000) },
  { id: 'l2', roomId: 'ENG-101', status: 'empty', timestamp: new Date(now - 3 * 60 * 1000) },
  { id: 'l3', roomId: 'ENG-102', status: 'occupied', timestamp: new Date(now - 40 * 60 * 1000) },
  { id: 'l4', roomId: 'ENG-102', status: 'occupied', timestamp: new Date(now - 7 * 60 * 1000) },
  { id: 'l5', roomId: 'SCI-101', status: 'occupied', timestamp: new Date(now - 1 * 60 * 1000) },
  { id: 'l6', roomId: 'LIB-G01', status: 'empty', timestamp: new Date(now - 5 * 60 * 1000) },
  { id: 'l7', roomId: 'MGMT-101', status: 'empty', timestamp: new Date(now - 120 * 60 * 1000) },
  { id: 'l8', roomId: 'ENG-201', status: 'empty', timestamp: new Date(now - 90 * 60 * 1000) },
  { id: 'l9', roomId: 'ENG-202', status: 'occupied', timestamp: new Date(now - 60 * 60 * 1000) },
  { id: 'l10', roomId: 'SCI-201', status: 'empty', timestamp: new Date(now - 180 * 60 * 1000) }
];

class MockFirestoreStore {
  constructor() {
    this.rooms = [...INITIAL_ROOMS];
    this.schedule = JSON.parse(JSON.stringify(INITIAL_SCHEDULE));
    this.roomStatus = { ...INITIAL_STATUSES };
    this.usageLogs = [...INITIAL_LOGS];

    this.roomsListeners = new Set();
    this.statusListeners = new Set();
    this.scheduleListeners = new Set();
    this.logsListeners = new Set();

    // Auto-expiry interval check (every 30 seconds)
    setInterval(() => this.checkStaleStatuses(), 30000);
  }

  checkStaleStatuses() {
    const cutoff = Date.now() - 20 * 60 * 1000;
    let changed = false;

    Object.keys(this.roomStatus).forEach(roomId => {
      const entry = this.roomStatus[roomId];
      if (entry && entry.status !== 'unknown' && entry.lastUpdatedAt) {
        const time = entry.lastUpdatedAt instanceof Date ? entry.lastUpdatedAt.getTime() : new Date(entry.lastUpdatedAt).getTime();
        if (time < cutoff) {
          this.roomStatus[roomId] = {
            ...entry,
            status: 'unknown',
            confidence: 'unconfirmed',
            autoExpired: true
          };
          changed = true;
        }
      }
    });

    if (changed) {
      this.notifyStatusListeners();
    }
  }

  subscribeRooms(callback) {
    this.roomsListeners.add(callback);
    callback([...this.rooms]);
    return () => this.roomsListeners.delete(callback);
  }

  subscribeRoomStatus(callback) {
    this.statusListeners.add(callback);
    callback({ ...this.roomStatus });
    return () => this.statusListeners.delete(callback);
  }

  subscribeSchedule(callback) {
    this.scheduleListeners.add(callback);
    callback({ ...this.schedule });
    return () => this.scheduleListeners.delete(callback);
  }

  subscribeUsageLogs(callback) {
    this.logsListeners.add(callback);
    callback([...this.usageLogs]);
    return () => this.logsListeners.delete(callback);
  }

  notifyRoomsListeners() {
    const data = [...this.rooms];
    this.roomsListeners.forEach(cb => cb(data));
  }

  notifyStatusListeners() {
    const data = { ...this.roomStatus };
    this.statusListeners.forEach(cb => cb(data));
  }

  notifyScheduleListeners() {
    const data = { ...this.schedule };
    this.scheduleListeners.forEach(cb => cb(data));
  }

  notifyLogsListeners() {
    const data = [...this.usageLogs];
    this.logsListeners.forEach(cb => cb(data));
  }

  async reportRoomStatus(roomId, status) {
    const currentEntry = this.roomStatus[roomId] || { reportCount: 0 };
    const updatedEntry = {
      roomId,
      status, // 'empty' | 'occupied' | 'unknown'
      lastUpdatedAt: new Date(),
      reportCount: (currentEntry.reportCount || 0) + 1,
      confidence: 'high'
    };

    this.roomStatus[roomId] = updatedEntry;
    
    // Add to usageLogs (anonymous, no user identity)
    const logEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      roomId,
      status,
      timestamp: new Date()
    };
    this.usageLogs.unshift(logEntry);

    // Trigger instant reactive broadcast
    this.notifyStatusListeners();
    this.notifyLogsListeners();

    return { success: true, entry: updatedEntry };
  }

  async seedRooms(roomsArray) {
    roomsArray.forEach(room => {
      const idx = this.rooms.findIndex(r => r.roomId === room.roomId);
      if (idx >= 0) {
        this.rooms[idx] = { ...this.rooms[idx], ...room };
      } else {
        this.rooms.push({ id: room.roomId, ...room });
      }
    });
    this.notifyRoomsListeners();
    return { count: roomsArray.length };
  }

  async seedSchedule(scheduleArray) {
    scheduleArray.forEach(slot => {
      const roomId = slot.roomId;
      if (!this.schedule[roomId]) {
        this.schedule[roomId] = [];
      }
      this.schedule[roomId].push({
        id: `s-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        startTime: slot.startTime,
        endTime: slot.endTime,
        bookedBy: slot.bookedBy,
        dayOfWeek: slot.dayOfWeek || 'Mon'
      });
    });
    this.notifyScheduleListeners();
    return { count: scheduleArray.length };
  }
}

export const mockStore = new MockFirestoreStore();
