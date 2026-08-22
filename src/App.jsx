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

  // 1. Detect Direct Room URL (e.g. /room/ENG-101)
  useEffect(() => {
    const handleLocation = () => {
      const path = window.location.pathname;
      if (path.startsWith('/room/')) {
        const id = path.replace('/room/', '').trim();
        if (id) {
          setDirectRoomId(decodeURIComponent(id));
        }
      } else {
        setDirectRoomId(null);
      }
    };

    handleLocation();
    window.addEventListener('popstate', handleLocation);
    return () => window.removeEventListener('popstate', handleLocation);
  }, []);

  const navigateToRoom = (roomId) => {
    window.history.pushState({}, '', `/room/${roomId}`);
    setDirectRoomId(roomId);
  };

  const navigateToHome = () => {
    window.history.pushState({}, '', '/');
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
