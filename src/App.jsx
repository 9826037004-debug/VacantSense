import React, { useState, useEffect } from 'react';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import { Navbar } from './components/Navbar';
import { RoomList } from './components/RoomList';
import { RoomMapView } from './components/RoomMapView';
import { AdminDashboard } from './components/AdminDashboard';
import { QRCheckIn } from './components/QRCheckIn';
import { QRScannerModal } from './components/QRScannerModal';
import { QRBadgeModal } from './components/QRBadgeModal';
import { ScheduleViewerModal } from './components/ScheduleViewerModal';

function MainApp() {
  const { schedule, currentTime } = useFirebase();

  // Navigation State
  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'map' | 'admin'
  const [directRoomId, setDirectRoomId] = useState(null);

  // Modals State
  const [scannerOpen, setScannerOpen] = useState(false);
  const [qrBadgeRoom, setQrBadgeRoom] = useState(null);
  const [scheduleModalRoom, setScheduleModalRoom] = useState(null);

  // 1. Detect Direct Room URL (e.g. /room/ENG-101, /VacantSense/room/ENG-101, #/room/ENG-101, or ?room=ENG-101)
  useEffect(() => {
    const handleLocation = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      const searchParams = new URLSearchParams(window.location.search);

      // Check query param (?room=ENG-101)
      if (searchParams.get('room')) {
        setDirectRoomId(searchParams.get('room'));
        return;
      }

      // Check hash routing (#/room/ENG-101 or #room=ENG-101)
      if (hash.includes('/room/')) {
        const id = hash.split('/room/')[1].split('?')[0].split('&')[0];
        if (id) {
          setDirectRoomId(decodeURIComponent(id));
          return;
        }
      }

      // Check path routing (/room/ENG-101 or /VacantSense/room/ENG-101)
      if (path.includes('/room/')) {
        const id = path.split('/room/')[1].split('?')[0].split('#')[0];
        if (id) {
          setDirectRoomId(decodeURIComponent(id));
          return;
        }
      }

      setDirectRoomId(null);
    };

    handleLocation();
    window.addEventListener('popstate', handleLocation);
    window.addEventListener('hashchange', handleLocation);
    return () => {
      window.removeEventListener('popstate', handleLocation);
      window.removeEventListener('hashchange', handleLocation);
    };
  }, []);

  const navigateToRoom = (roomId) => {
    window.location.hash = `/room/${roomId}`;
    setDirectRoomId(roomId);
  };

  const navigateToHome = () => {
    window.location.hash = '';
    setDirectRoomId(null);
  };

  // If user navigated directly via QR scan to /room/:roomId
  if (directRoomId) {
    return (
      <div className="app-container">
        <Navbar 
          activeTab={activeTab} 
          setActiveTab={(tab) => { navigateToHome(); setActiveTab(tab); }} 
          onOpenScanner={() => setScannerOpen(true)} 
        />
        <main className="main-content">
          <QRCheckIn 
            roomId={directRoomId} 
            onBack={navigateToHome} 
          />
        </main>

        <QRScannerModal 
          isOpen={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onScanSuccess={(scannedId) => {
            setScannerOpen(false);
            navigateToRoom(scannedId);
          }}
        />
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Top Navigation */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onOpenScanner={() => setScannerOpen(true)} 
      />

      {/* Main View Area */}
      <main className="main-content">
        {activeTab === 'explore' && (
          <RoomList 
            onCheckIn={(roomId) => navigateToRoom(roomId)}
            onViewSchedule={(room) => setScheduleModalRoom(room)}
            onShowQR={(room) => setQrBadgeRoom(room)}
          />
        )}

        {activeTab === 'map' && (
          <RoomMapView 
            onCheckIn={(roomId) => navigateToRoom(roomId)}
            onShowQR={(room) => setQrBadgeRoom(room)}
          />
        )}

        {activeTab === 'admin' && (
          <AdminDashboard 
            onShowQRForRoom={(room) => setQrBadgeRoom(room)}
          />
        )}
      </main>

      {/* Camera QR Scanner Modal */}
      <QRScannerModal 
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanSuccess={(scannedId) => {
          setScannerOpen(false);
          navigateToRoom(scannedId);
        }}
      />

      {/* Printable Door QR Badge Modal */}
      <QRBadgeModal 
        room={qrBadgeRoom}
        isOpen={Boolean(qrBadgeRoom)}
        onClose={() => setQrBadgeRoom(null)}
      />

      {/* Full Timetable Schedule Modal */}
      <ScheduleViewerModal 
        room={scheduleModalRoom}
        slots={scheduleModalRoom ? (schedule[scheduleModalRoom.roomId] || []) : []}
        currentTime={currentTime}
        isOpen={Boolean(scheduleModalRoom)}
        onClose={() => setScheduleModalRoom(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <FirebaseProvider>
      <MainApp />
    </FirebaseProvider>
  );
}
