import React from 'react';
import { X, Calendar, Clock, BookOpen, AlertCircle, Sparkles } from 'lucide-react';
import { isSlotActive, getCurrentTimeString, getCurrentDayAbbrev } from '../utils/timeUtils';

export function ScheduleViewerModal({ room, slots = [], currentTime, isOpen, onClose }) {
  if (!isOpen || !room) return null;

  const currentDay = getCurrentDayAbbrev(currentTime);
  const currentTimeStr = getCurrentTimeString(currentTime);

  const sortedSlots = [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={20} color="var(--accent-primary)" />
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{room.name} Timetable</h3>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.15rem' }}>
              {room.roomId} • {room.building} (Floor {room.floor}) • {currentDay} {currentTimeStr}
            </div>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div style={{
          background: 'rgba(99,102,241,0.08)',
          border: '1px solid var(--border-glow)',
          padding: '0.75rem 1rem',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
          marginBottom: '1.25rem',
          display: 'flex',
          gap: '0.5rem'
        }}>
          <Sparkles size={16} color="#818cf8" style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            <strong>Crowd Layer:</strong> If a scheduled class is canceled or finishes early, students can scan the door QR code to mark it free.
          </span>
        </div>

        {sortedSlots.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
            <p>No official timetable slots recorded for this room today.</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '0.35rem' }}>
              The space is open for unscheduled study unless crowd-marked occupied.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {sortedSlots.map((slot) => {
              const active = isSlotActive(slot.startTime, slot.endTime, currentTimeStr);
              return (
                <div 
                  key={slot.id || `${slot.startTime}-${slot.endTime}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    background: active ? 'var(--booked-purple-bg)' : 'rgba(255,255,255,0.03)',
                    border: active ? '1px solid var(--booked-purple-border)' : '1px solid var(--border-subtle)',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      padding: '0.4rem 0.6rem',
                      borderRadius: 'var(--radius-sm)',
                      background: active ? 'var(--booked-purple)' : 'rgba(255,255,255,0.06)',
                      color: active ? '#fff' : 'var(--text-muted)',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      fontFamily: 'JetBrains Mono, monospace'
                    }}>
                      {slot.startTime} - {slot.endTime}
                    </div>

                    <div>
                      <div style={{ fontWeight: 600, color: active ? '#fff' : 'var(--text-main)', fontSize: '0.9rem' }}>
                        {slot.bookedBy}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                        {slot.dayOfWeek || 'Mon-Fri'}
                      </div>
                    </div>
                  </div>

                  {active && (
                    <span className="status-badge booked" style={{ fontSize: '0.7rem' }}>
                      Current Slot
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
