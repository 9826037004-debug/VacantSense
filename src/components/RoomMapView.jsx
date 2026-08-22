import React, { useState, useMemo } from 'react';
import { Building2, MapPin, Sparkles, Users, Info } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { getCurrentScheduleSlot } from '../utils/timeUtils';
import { deriveRoomAvailability } from '../utils/confidence';

export function RoomMapView({ onCheckIn, onShowQR }) {
  const { rooms, roomStatuses, schedule, currentTime } = useFirebase();

  const buildings = useMemo(() => {
    return Array.from(new Set(rooms.map(r => r.building).filter(Boolean)));
  }, [rooms]);

  const [activeBuilding, setActiveBuilding] = useState(buildings[0] || 'Engineering Block');

  // Floors in active building
  const availableFloors = useMemo(() => {
    const buildingRooms = rooms.filter(r => r.building === activeBuilding);
    const floors = Array.from(new Set(buildingRooms.map(r => r.floor)));
    return floors.sort((a, b) => a - b);
  }, [rooms, activeBuilding]);

  const [activeFloor, setActiveFloor] = useState(availableFloors[0] !== undefined ? availableFloors[0] : 1);

  // Update activeFloor if activeBuilding changes
  React.useEffect(() => {
    if (availableFloors.length > 0 && !availableFloors.includes(activeFloor)) {
      setActiveFloor(availableFloors[0]);
    }
  }, [activeBuilding, availableFloors, activeFloor]);

  const floorRooms = useMemo(() => {
    return rooms.filter(r => r.building === activeBuilding && r.floor === activeFloor);
  }, [rooms, activeBuilding, activeFloor]);

  return (
    <div className="map-view-container animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Campus Spatial Floor Map</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Visual floor layout with live occupancy signals for fast on-campus navigation.
          </p>
        </div>

        {/* Building Selector */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {buildings.map(b => (
            <button
              key={b}
              className={`nav-btn ${activeBuilding === b ? 'active' : ''}`}
              onClick={() => setActiveBuilding(b)}
            >
              <Building2 size={16} />
              <span>{b}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Floor Selector */}
      <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div className="floor-selector" style={{ margin: 0, padding: 0 }}>
          {availableFloors.map(floor => (
            <button
              key={floor}
              className={`floor-btn ${activeFloor === floor ? 'active' : ''}`}
              onClick={() => setActiveFloor(floor)}
            >
              {floor === 0 ? 'Ground Floor (0)' : `Floor ${floor}`}
            </button>
          ))}
        </div>

        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Info size={14} color="#38bdf8" />
          <span>Click any room box to check-in or view door QR</span>
        </div>
      </div>

      {/* Interactive Floor Plan Grid */}
      <div className="floor-layout-grid">
        {floorRooms.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            No rooms configured on this floor.
          </div>
        ) : (
          floorRooms.map(room => {
            const slots = schedule[room.roomId] || [];
            const activeSlot = getCurrentScheduleSlot(slots, currentTime);
            const liveStatus = roomStatuses[room.roomId];
            const availability = deriveRoomAvailability(activeSlot, liveStatus);

            return (
              <div
                key={room.roomId}
                className={`map-room-node ${availability.badgeClass} glass-panel-hover`}
                onClick={() => onCheckIn(room.roomId)}
                title={`Click to check in at ${room.name}`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-dim)' }}>
                    {room.roomId}
                  </span>
                  <span className={`status-dot ${availability.badgeClass}`}></span>
                </div>

                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)', marginTop: '0.25rem' }}>
                  {room.name}
                </div>

                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                  <Users size={12} />
                  <span>{room.capacity} seats • {room.type}</span>
                </div>

                <div className={`status-badge ${availability.badgeClass}`} style={{ margin: '0.5rem auto 0 auto', fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
                  {availability.badgeLabel}
                </div>

                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                  {activeSlot ? `Scheduled: ${activeSlot.bookedBy.substring(0, 18)}...` : 'No booking now'}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Map Legend */}
      <div className="glass-panel" style={{ padding: '1rem 1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-around', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          <span className="status-dot free"></span>
          <span><strong>Free:</strong> Empty & available for study</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          <span className="status-dot occupied"></span>
          <span><strong>Occupied:</strong> In use (class or group)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          <span className="status-dot booked"></span>
          <span><strong>Booked:</strong> Official class in session</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
          <span className="status-dot unconfirmed"></span>
          <span><strong>Unconfirmed:</strong> Awaiting live scan</span>
        </div>
      </div>
    </div>
  );
}
