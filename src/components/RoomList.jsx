import React, { useState, useMemo } from 'react';
import { Search, Filter, CheckCircle2, Sparkles, AlertCircle, Building2 } from 'lucide-react';
import { RoomCard } from './RoomCard';
import { useFirebase } from '../context/FirebaseContext';
import { getCurrentScheduleSlot } from '../utils/timeUtils';
import { deriveRoomAvailability } from '../utils/confidence';

export function RoomList({ onCheckIn, onViewSchedule, onShowQR }) {
  const { rooms, roomStatuses, schedule, currentTime, loading } = useFirebase();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState('ALL');
  const [selectedType, setSelectedType] = useState('ALL');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sortBy, setSortBy] = useState('confidence');

  // Extract unique buildings and types for filter dropdowns
  const buildings = useMemo(() => {
    const set = new Set(rooms.map(r => r.building).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [rooms]);

  const roomTypes = useMemo(() => {
    const set = new Set(rooms.map(r => r.type).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [rooms]);

  // Filter and sort rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter(room => {
      // 1. Text search
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch = !query || 
        room.name.toLowerCase().includes(query) ||
        room.roomId.toLowerCase().includes(query) ||
        room.building.toLowerCase().includes(query);

      if (!matchesSearch) return false;

      // 2. Building filter
      if (selectedBuilding !== 'ALL' && room.building !== selectedBuilding) return false;

      // 3. Room type filter
      if (selectedType !== 'ALL' && room.type !== selectedType) return false;

      // 4. "Available Now" filter
      if (availableOnly) {
        const slots = schedule[room.roomId] || [];
        const activeSlot = getCurrentScheduleSlot(slots, currentTime);
        const liveStatus = roomStatuses[room.roomId];
        const availability = deriveRoomAvailability(activeSlot, liveStatus);
        if (availability.status !== 'free') return false;
      }

      return true;
    }).sort((a, b) => {
      const slotsA = schedule[a.roomId] || [];
      const slotsB = schedule[b.roomId] || [];
      const availA = deriveRoomAvailability(getCurrentScheduleSlot(slotsA, currentTime), roomStatuses[a.roomId]);
      const availB = deriveRoomAvailability(getCurrentScheduleSlot(slotsB, currentTime), roomStatuses[b.roomId]);

      if (sortBy === 'confidence') {
        // Sort verified free to top
        if (availA.status === 'free' && availB.status !== 'free') return -1;
        if (availA.status !== 'free' && availB.status === 'free') return 1;
        return availB.confidenceScore - availA.confidenceScore;
      } else if (sortBy === 'capacity') {
        return (b.capacity || 0) - (a.capacity || 0);
      } else {
        return a.name.localeCompare(b.name);
      }
    });
  }, [rooms, roomStatuses, schedule, currentTime, searchQuery, selectedBuilding, selectedType, availableOnly, sortBy]);

  // Quick stats summary
  const stats = useMemo(() => {
    let freeCount = 0;
    let occupiedCount = 0;
    let bookedCount = 0;

    rooms.forEach(room => {
      const slots = schedule[room.roomId] || [];
      const activeSlot = getCurrentScheduleSlot(slots, currentTime);
      const liveStatus = roomStatuses[room.roomId];
      const availability = deriveRoomAvailability(activeSlot, liveStatus);

      if (availability.status === 'free') freeCount++;
      else if (availability.status === 'occupied') occupiedCount++;
      else bookedCount++;
    });

    return { total: rooms.length, freeCount, occupiedCount, bookedCount };
  }, [rooms, roomStatuses, schedule, currentTime]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <div className="status-dot free" style={{ width: 16, height: 16, margin: '0 auto 1rem auto' }}></div>
        <p style={{ color: 'var(--text-muted)' }}>Loading real-time campus room data...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Hero Quick Banner */}
      <div style={{ marginBottom: '1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Campus Spaces</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Real-time occupancy signals merged with official timetable schedules.
          </p>
        </div>

        {/* Live Counters */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="status-badge free">
            <span className="status-dot free"></span>
            <span>{stats.freeCount} Free Now</span>
          </div>
          <div className="status-badge occupied">
            <span className="status-dot occupied"></span>
            <span>{stats.occupiedCount} Occupied</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Controls Bar */}
      <div className="glass-panel controls-bar">
        <div className="search-input-wrapper">
          <Search size={16} className="search-icon" />
          <input 
            type="text"
            placeholder="Search room name, code (e.g. ENG-101), or building..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-group">
          {/* Building Filter */}
          <select 
            className="filter-select"
            value={selectedBuilding}
            onChange={(e) => setSelectedBuilding(e.target.value)}
          >
            {buildings.map(b => (
              <option key={b} value={b}>{b === 'ALL' ? '🏢 All Buildings' : b}</option>
            ))}
          </select>

          {/* Type Filter */}
          <select 
            className="filter-select"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            {roomTypes.map(t => (
              <option key={t} value={t}>{t === 'ALL' ? '🏷️ All Types' : t.toUpperCase()}</option>
            ))}
          </select>

          {/* Sort By */}
          <select 
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="confidence">⚡ Best Availability First</option>
            <option value="capacity">👥 Highest Capacity</option>
            <option value="name">🔤 Name (A-Z)</option>
          </select>

          {/* Available Now Quick Toggle */}
          <button 
            className={`toggle-chip ${availableOnly ? 'active' : ''}`}
            onClick={() => setAvailableOnly(!availableOnly)}
          >
            <CheckCircle2 size={14} />
            <span>Available Now</span>
          </button>
        </div>
      </div>

      {/* Grid of Room Cards */}
      {filteredRooms.length === 0 ? (
        <div className="glass-panel" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <AlertCircle size={36} color="var(--unconfirmed-amber)" style={{ margin: '0 auto 0.75rem auto' }} />
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.35rem' }}>No matching rooms found</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Try resetting your search query or filter options.
          </p>
          <button 
            className="action-btn-subtle" 
            style={{ marginTop: '1rem', display: 'inline-flex' }}
            onClick={() => {
              setSearchQuery('');
              setSelectedBuilding('ALL');
              setSelectedType('ALL');
              setAvailableOnly(false);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="room-grid">
          {filteredRooms.map(room => (
            <RoomCard 
              key={room.roomId}
              room={room}
              liveStatus={roomStatuses[room.roomId]}
              scheduleSlots={schedule[room.roomId] || []}
              currentTime={currentTime}
              onCheckIn={onCheckIn}
              onViewSchedule={onViewSchedule}
              onShowQR={onShowQR}
            />
          ))}
        </div>
      )}
    </div>
  );
}
