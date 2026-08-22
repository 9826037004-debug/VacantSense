import React, { useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner, Html5Qrcode } from 'html5-qrcode';
import { X, Camera, Sparkles, AlertCircle } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';

export function QRScannerModal({ isOpen, onClose, onScanSuccess }) {
  const { rooms } = useFirebase();
  const [scanError, setScanError] = useState(null);
  const [manualRoomId, setManualRoomId] = useState('');
  const scannerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    let html5QrCode;
    const elementId = "qr-reader-container";

    const timeout = setTimeout(() => {
      try {
        const config = {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          showTorchButtonIfSupported: true
        };

        const scanner = new Html5QrcodeScanner(elementId, config, false);
        scannerRef.current = scanner;

        scanner.render((decodedText) => {
          // Parse room ID from full URL (e.g., https://site.web.app/room/ENG-101) or raw string
          let detectedRoomId = decodedText;
          if (decodedText.includes('/room/')) {
            const parts = decodedText.split('/room/');
            detectedRoomId = parts[1].split('?')[0].split('#')[0];
          }

          scanner.clear().catch(e => console.warn(e));
          onScanSuccess(detectedRoomId);
        }, (errorMessage) => {
          // Ignored standard frame scan failures
        });
      } catch (err) {
        console.warn("Scanner initialization fallback:", err);
        setScanError("Camera access unavailable or restricted in this environment. You can use the quick room selector below!");
      }
    }, 100);

    return () => {
      clearTimeout(timeout);
      if (scannerRef.current) {
        scannerRef.current.clear().catch(e => console.warn("Cleanup scanner err:", e));
      }
    };
  }, [isOpen, onScanSuccess]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Camera size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Scan Room QR Code</h3>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Point your device camera at the QR code sticker on any classroom or lab door.
        </p>

        {/* Scanner Container */}
        <div 
          id="qr-reader-container" 
          style={{ 
            width: '100%', 
            minHeight: '260px', 
            background: 'rgba(0,0,0,0.4)', 
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            marginBottom: '1rem'
          }}
        ></div>

        {scanError && (
          <div style={{
            background: 'var(--unconfirmed-amber-bg)',
            border: '1px solid var(--unconfirmed-amber-border)',
            color: 'var(--unconfirmed-amber)',
            padding: '0.65rem 0.85rem',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.8rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem'
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>{scanError}</span>
          </div>
        )}

        {/* Hackathon Demo Quick Picker */}
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.5rem' }}>
            <Sparkles size={14} color="#38bdf8" />
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              Hackathon Quick Test Simulator
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <select 
              className="filter-select"
              style={{ flex: 1 }}
              value={manualRoomId}
              onChange={(e) => setManualRoomId(e.target.value)}
            >
              <option value="">Select a campus room to simulate scan...</option>
              {rooms.map(r => (
                <option key={r.roomId} value={r.roomId}>
                  {r.roomId} - {r.name} ({r.building})
                </option>
              ))}
            </select>

            <button 
              className="nav-btn nav-btn-primary"
              disabled={!manualRoomId}
              onClick={() => onScanSuccess(manualRoomId)}
            >
              Check In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
