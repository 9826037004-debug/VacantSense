import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { X, Printer, Download, Copy, Check, QrCode, Building2 } from 'lucide-react';

export function QRBadgeModal({ room, isOpen, onClose }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const badgeRef = useRef(null);

  const getDirectUrl = () => {
    if (typeof window === 'undefined') return `https://vacantsense.web.app/#/room/${room?.roomId}`;
    const base = window.location.href.split('#')[0].split('?')[0];
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    return `${cleanBase}#/room/${room?.roomId}`;
  };

  const directUrl = getDirectUrl();

  useEffect(() => {
    if (!room || !isOpen) return;

    QRCode.toDataURL(directUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H'
    }).then(url => {
      setQrDataUrl(url);
    }).catch(err => {
      console.error("Failed to generate QR code:", err);
    });
  }, [room, isOpen, directUrl]);

  if (!isOpen || !room) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(directUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.download = `QR-Badge-${room.roomId}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <QrCode size={20} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Door QR Code Badge</h3>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Stick this QR badge at the entrance of <strong>{room.name}</strong> for instant anonymous crowd check-in.
        </p>

        {/* Printable Physical Badge Display */}
        <div className="qr-badge-card" ref={badgeRef}>
          <div className="qr-badge-header">
            <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.1em', color: '#6366f1', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
              VacantSense Campus Network
            </div>
            <h3>{room.name}</h3>
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginTop: '0.15rem' }}>
              {room.roomId} • {room.building} (Floor {room.floor})
            </div>
          </div>

          <div className="qr-image-wrapper">
            {qrDataUrl ? (
              <img 
                src={qrDataUrl} 
                alt={`QR code for room ${room.roomId}`}
                style={{ width: '200px', height: '200px', borderRadius: '8px' }}
              />
            ) : (
              <div style={{ width: '200px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                Generating...
              </div>
            )}
          </div>

          <div className="qr-badge-footer">
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem', marginBottom: '0.2rem' }}>
              📲 Scan to check if room is free
            </div>
            <div>No app required • Instant anonymous report</div>
          </div>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem' }}>
          <button className="action-btn-subtle" onClick={handlePrint} style={{ flex: 1 }}>
            <Printer size={16} />
            <span>Print Badge</span>
          </button>

          <button className="action-btn-subtle" onClick={handleDownload} style={{ flex: 1 }}>
            <Download size={16} />
            <span>Download QR</span>
          </button>

          <button className="action-btn-subtle" onClick={handleCopyLink} style={{ flex: 1 }}>
            {copied ? <Check size={16} color="var(--free-green)" /> : <Copy size={16} />}
            <span>{copied ? 'Copied!' : 'Copy URL'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
