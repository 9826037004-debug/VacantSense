import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  ShieldCheck, 
  ArrowLeft, 
  Building2, 
  Users, 
  Layers,
  Clock
} from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { getCurrentScheduleSlot, formatTimeAgo } from '../utils/timeUtils';
import { deriveRoomAvailability } from '../utils/confidence';

export function QRCheckIn({ roomId, onBack }) {
  const { rooms, roomStatuses, schedule, currentTime, submitStatus } = useFirebase();
  const [submitting, setSubmitting] = useState(false);
  const [submittedStatus, setSubmittedStatus] = useState(null);

  const room = rooms.find(r => r.roomId === roomId) || {
    roomId: roomId,
    name: `Room ${roomId}`,
    building: 'Campus Building',
    floor: 1,
    capacity: 40,
    type: 'classroom'
  };

  const currentSlots = schedule[roomId] || [];
  const activeSlot = getCurrentScheduleSlot(currentSlots, currentTime);
  const liveStatus = roomStatuses[roomId];
  const availability = deriveRoomAvailability(activeSlot, liveStatus);

  const handleReport = async (status) => {
    try {
      setSubmitting(true);
      await submitStatus(roomId, status);
      setSubmittedStatus(status);

      // Trigger celebratory confetti
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: status === 'empty' ? ['#10b981', '#34d399', '#6ee7b7'] : ['#f43f5e', '#fb7185', '#fda4af']
      });
    } catch (err) {
      console.error("Check-in failed:", err);
      alert("Failed to submit status. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkin-container animate-fade-in">
      <div className="glass-panel checkin-card">
        {/* Back Link */}
        {onBack && (
          <button 
            onClick={onBack}
            className="action-btn-subtle"
            style={{ position: 'absolute', top: '1.25rem', left: '1.25rem', width: 'auto', padding: '0.4rem 0.75rem' }}
          >
            <ArrowLeft size={14} />
            <span>Campus</span>
          </button>
        )}

        {/* Room Header Info */}
        <div className="checkin-hero-header">
          <div style={{ display: 'inline-flex', padding: '0.75rem', borderRadius: '50%', background: 'rgba(99,102,241,0.15)', color: '#818cf8', marginBottom: '0.75rem' }}>
            <Building2 size={32} />
          </div>
          <h1>{room.name}</h1>
          <div className="checkin-room-details">
            <span>{room.roomId}</span>
            <span>•</span>
            <span>{room.building} (Floor {room.floor})</span>
          </div>
        </div>

        {/* Current State Summary */}
        <div style={{ 
          background: 'rgba(0,0,0,0.3)', 
          borderRadius: 'var(--radius-md)', 
          padding: '1rem', 
          border: '1px solid var(--border-subtle)',
          marginBottom: '1.5rem',
          textAlign: 'left'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textTransform: 'uppercase' }}>Current Timetable</span>
            <span className={`status-badge ${availability.badgeClass}`} style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>
              {availability.badgeLabel}
            </span>
          </div>

          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>
            {activeSlot ? activeSlot.bookedBy : 'No Official Class Scheduled Right Now'}
          </div>

          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            {liveStatus?.lastUpdatedAt ? `Last crowd report was ${formatTimeAgo(liveStatus.lastUpdatedAt)}` : 'No recent crowd reports for this room yet.'}
          </div>
        </div>

        {/* Feedback Alert if just submitted */}
        {submittedStatus && (
          <div style={{
            background: submittedStatus === 'empty' ? 'var(--free-green-bg)' : 'var(--occupied-red-bg)',
            border: `1px solid ${submittedStatus === 'empty' ? 'var(--free-green-border)' : 'var(--occupied-red-border)'}`,
            color: submittedStatus === 'empty' ? 'var(--free-green)' : 'var(--occupied-red)',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            fontWeight: 600
          }}>
            <CheckCircle2 size={18} />
            <span>
              {submittedStatus === 'empty' 
                ? 'Thanks! Room is marked EMPTY for all students.' 
                : 'Thanks! Room is marked OCCUPIED.'}
            </span>
          </div>
        )}

        <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>What is the reality in this room right now?</h3>
        <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
          One tap instantly updates the live availability map for everyone on campus.
        </p>

        {/* 2 Primary Check-in Buttons */}
        <div className="checkin-actions-stack">
          <button 
            className="btn-report btn-report-empty"
            disabled={submitting}
            onClick={() => handleReport('empty')}
          >
            <CheckCircle2 size={24} />
            <span>Mark Empty (Free for Study)</span>
          </button>

          <button 
            className="btn-report btn-report-occupied"
            disabled={submitting}
            onClick={() => handleReport('occupied')}
          >
            <XCircle size={24} />
            <span>Mark Occupied (In Use)</span>
          </button>
        </div>

        {/* Privacy Assurance */}
        <div className="checkin-privacy-notice">
          <ShieldCheck size={14} color="var(--free-green)" />
          <span>Zero login, zero tracking. 100% anonymous crowd-sensing.</span>
        </div>
      </div>
    </div>
  );
}
