import React from 'react';
import { 
  Building2, 
  QrCode, 
  MapPin, 
  BarChart3, 
  ShieldCheck, 
  Radio, 
  Layers,
  Sparkles,
  Camera
} from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { getCurrentTimeString, getCurrentDayAbbrev } from '../utils/timeUtils';

export function Navbar({ activeTab, setActiveTab, onOpenScanner }) {
  const { isLive, user, currentTime } = useFirebase();
  const timeStr = getCurrentTimeString(currentTime);
  const dayStr = getCurrentDayAbbrev(currentTime);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {/* Brand & Live Indicator */}
        <div className="brand-logo" onClick={() => setActiveTab('explore')}>
          <div className="logo-badge">
            <Radio size={20} className="animate-pulse" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="brand-name font-display">VacantSense</span>
              <span className="brand-tag">Real-Time</span>
            </div>
            <div style={{ fontSize: '0.725rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span>{dayStr} {timeStr}</span>
              <span>•</span>
              <span style={{ color: isLive ? 'var(--free-green)' : '#38bdf8' }}>
                {isLive ? '🔥 Firestore Connected' : '⚡ Local Reactive Mode'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="nav-links">
          <button 
            className={`nav-btn ${activeTab === 'explore' ? 'active' : ''}`}
            onClick={() => setActiveTab('explore')}
          >
            <Layers size={16} />
            <span>Rooms</span>
          </button>

          <button 
            className={`nav-btn ${activeTab === 'map' ? 'active' : ''}`}
            onClick={() => setActiveTab('map')}
          >
            <MapPin size={16} />
            <span>Floor Map</span>
          </button>

          <button 
            className={`nav-btn ${activeTab === 'admin' ? 'active' : ''}`}
            onClick={() => setActiveTab('admin')}
          >
            <BarChart3 size={16} />
            <span>Admin & Analytics</span>
          </button>

          {/* Quick QR Scanner Button */}
          <button 
            className="nav-btn nav-btn-primary"
            onClick={onOpenScanner}
            title="Scan room door QR code"
          >
            <Camera size={16} />
            <span>Scan QR</span>
          </button>
        </nav>

        {/* Anonymous Privacy Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div 
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.35rem', 
              fontSize: '0.75rem', 
              color: 'var(--text-muted)',
              background: 'rgba(255,255,255,0.04)',
              padding: '0.35rem 0.65rem',
              borderRadius: 'var(--radius-full)',
              border: '1px solid var(--border-subtle)'
            }}
            title={`Session ID: ${user?.uid || 'anonymous'} (No personal data collected)`}
          >
            <ShieldCheck size={14} color="var(--free-green)" />
            <span>100% Anonymous</span>
          </div>
        </div>
      </div>
    </header>
  );
}
