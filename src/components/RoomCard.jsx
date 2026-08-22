import React from 'react';
import { 
  Users, 
  MapPin, 
  Clock, 
  QrCode, 
  Calendar, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Sparkles,
  Layers
} from 'lucide-react';
import { getCurrentScheduleSlot, getNextScheduleSlot, formatTimeAgo } from '../utils/timeUtils';
import { deriveRoomAvailability } from '../utils/confidence';

export function RoomCard({ 
  room, 
  liveStatus, 
  scheduleSlots = [], 
  currentTime, 
  onCheckIn, 
  onViewSchedule, 
  onShowQR 
}) {
  const activeSlot = getCurrentScheduleSlot(scheduleSlots, currentTime);
  const nextSlot = getNextScheduleSlot(scheduleSlots, currentTime);
  const availability = deriveRoomAvailability(activeSlot, liveStatus);

  const timeAgoStr = formatTimeAgo(liveStatus?.lastUpdatedAt);

  return (
    <div className={`glass-panel glass-panel-hover room-card status-${availability.badgeClass} animate-fade-in`}>
      <div>
        {/* Header: Room Name & Fused Badge */}
        <div className="room-card-header">
          <div className="room-name-block">
            <h3>{room.name}</h3>
            <span className="room-id-tag">{room.roomId} • Floor {room.floor}</span>
          </div>

          <div className={`status-badge ${availability.badgeClass}`} title={availability.explanation}>
            <span className={`status-dot ${availability.badgeClass}`}></span>
            <span>{availability.badgeLabel}</span>
          </div>
        </div>

        {/* Room Attributes */}
        <div className="room-meta-row" style={{ marginTop: '0.75rem' }}>
          <span className="meta-item">
            <MapPin size={14} color="var(--text-dim)" />
            <span>{room.building}</span>
          </span>
          <span className="meta-item">
            <Users size={14} color="var(--text-dim)" />
            <span>{room.capacity} seats</span>
          </span>
          <span className="meta-item" style={{ textTransform: 'capitalize' }}>
            <Layers size={14} color="var(--text-dim)" />
            <span>{room.type}</span>
          </span>
        </div>

        {/* Schedule & Crowd Reality Box */}
        <div className="card-schedule-box" style={{ marginTop: '0.85rem' }}>
          <div className="schedule-header-line">
            <span>Official Schedule</span>
            <span>{activeSlot ? 'Currently Booked' : 'Free in Timetable'}</span>
          </div>

          {activeSlot ? (
            <div>
              <div className="schedule-booked-text">
                {activeSlot.bookedBy}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.2rem' }}>
                Slot: {activeSlot.startTime} - {activeSlot.endTime}
              </div>
            </div>
          ) : nextSlot ? (
            <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
              Next booking: <strong style={{ color: 'var(--text-main)' }}>{nextSlot.bookedBy}</strong> at {nextSlot.startTime}
            </div>
          ) : (
            <div style={{ fontSize: '0.775rem', color: 'var(--free-green)' }}>
              No further bookings scheduled today
            </div>
          )}

          {/* Crowd Fusion Note */}
          <div style={{ 
            marginTop: '0.5rem', 
            paddingTop: '0.45rem', 
            borderTop: '1px solid rgba(255,255,255,0.06)',
            fontSize: '0.75rem',
            color: 'var(--text-muted)'
          }}>
            <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>Live Signal: </span>
            {availability.explanation}
          </div>
        </div>
      </div>

      {/* Footer / Confidence & Actions */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
          <div className="confidence-meter" style={{ width: '60%' }}>
            <span>{availability.confidenceScore}% Confidence</span>
            <div className="meter-track">
              <div 
                className={`meter-fill ${availability.confidenceLevel}`}
                style={{ width: `${availability.confidenceScore}%` }}
              ></div>
            </div>
          </div>
          <span style={{ fontSize: '0.725rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Clock size={12} />
            {timeAgoStr}
          </span>
        </div>

        <div className="room-card-actions">
          <button 
            className="action-btn-subtle" 
            onClick={() => onCheckIn(room.roomId)}
            style={{ color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.25)' }}
            title="Mark room empty or occupied"
          >
            <Sparkles size={14} />
            <span>Check-In</span>
          </button>

          <button 
            className="action-btn-subtle" 
            onClick={() => onViewSchedule(room)}
            title="View full room timetable"
          >
            <Calendar size={14} />
            <span>Schedule</span>
          </button>

          <button 
            className="action-btn-subtle" 
            onClick={() => onShowQR(room)}
            title="Get printable door QR sticker"
          >
            <QrCode size={14} />
            <span>Door QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}
