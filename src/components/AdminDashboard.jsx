import React, { useEffect, useRef, useState, useMemo } from 'react';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  BarElement, 
  Title, 
  Tooltip, 
  Legend, 
  PointElement, 
  LineElement,
  ArcElement,
  BarController,
  DoughnutController
} from 'chart.js';
import { 
  BarChart3, 
  Layers, 
  Users, 
  Clock, 
  ShieldCheck, 
  RefreshCw, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle,
  QrCode
} from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { CSVImporter } from './CSVImporter';
import { formatTimeAgo, getCurrentScheduleSlot } from '../utils/timeUtils';
import { deriveRoomAvailability } from '../utils/confidence';

// Register Chart.js components
ChartJS.register(
  CategoryScale, 
  LinearScale, 
  BarElement, 
  Title, 
  Tooltip, 
  Legend, 
  PointElement, 
  LineElement,
  ArcElement,
  BarController,
  DoughnutController
);

export function AdminDashboard({ onShowQRForRoom }) {
  const { rooms, roomStatuses, schedule, usageLogs, currentTime } = useFirebase();

  const barChartRef = useRef(null);
  const doughnutChartRef = useRef(null);
  const barChartInstance = useRef(null);
  const doughnutChartInstance = useRef(null);

  // Compute Analytics Metrics
  const metrics = useMemo(() => {
    let freeCount = 0;
    let occupiedCount = 0;
    let phantomFreeCount = 0;
    let unconfirmedCount = 0;

    rooms.forEach(r => {
      const slots = schedule[r.roomId] || [];
      const activeSlot = getCurrentScheduleSlot(slots, currentTime);
      const liveStatus = roomStatuses[r.roomId];
      const availability = deriveRoomAvailability(activeSlot, liveStatus);

      if (availability.status === 'free') {
        freeCount++;
        if (availability.badgeLabel === 'Phantom Free') {
          phantomFreeCount++;
        }
      } else if (availability.status === 'occupied') {
        occupiedCount++;
      } else {
        unconfirmedCount++;
      }
    });

    const totalCheckins = usageLogs.length;
    const occupancyRate = rooms.length > 0 ? Math.round((occupiedCount / rooms.length) * 100) : 0;

    return {
      totalRooms: rooms.length,
      freeCount,
      occupiedCount,
      phantomFreeCount,
      unconfirmedCount,
      totalCheckins,
      occupancyRate
    };
  }, [rooms, roomStatuses, schedule, usageLogs, currentTime]);

  // Aggregate Usage Logs by Room for Chart.js
  const roomActivityData = useMemo(() => {
    const roomCounts = {};
    rooms.forEach(r => {
      roomCounts[r.name] = { empty: 0, occupied: 0 };
    });

    usageLogs.forEach(log => {
      const r = rooms.find(rm => rm.roomId === log.roomId);
      const roomName = r ? r.name : log.roomId;
      if (!roomCounts[roomName]) {
        roomCounts[roomName] = { empty: 0, occupied: 0 };
      }
      if (log.status === 'empty') roomCounts[roomName].empty += 1;
      else if (log.status === 'occupied') roomCounts[roomName].occupied += 1;
    });

    const labels = Object.keys(roomCounts).slice(0, 8); // Top 8 rooms
    const emptyData = labels.map(l => roomCounts[l].empty);
    const occupiedData = labels.map(l => roomCounts[l].occupied);

    return { labels, emptyData, occupiedData };
  }, [rooms, usageLogs]);

  // Initialize and update Chart.js instances
  useEffect(() => {
    // 1. Room Activity Bar Chart
    if (barChartRef.current) {
      if (barChartInstance.current) {
        barChartInstance.current.destroy();
      }

      const ctx = barChartRef.current.getContext('2d');
      barChartInstance.current = new ChartJS(ctx, {
        type: 'bar',
        data: {
          labels: roomActivityData.labels,
          datasets: [
            {
              label: 'Reported Empty (Free)',
              data: roomActivityData.emptyData,
              backgroundColor: 'rgba(16, 185, 129, 0.75)',
              borderColor: '#10b981',
              borderWidth: 1,
              borderRadius: 6
            },
            {
              label: 'Reported Occupied',
              data: roomActivityData.occupiedData,
              backgroundColor: 'rgba(244, 63, 94, 0.75)',
              borderColor: '#f43f5e',
              borderWidth: 1,
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } }
            },
            tooltip: {
              backgroundColor: '#0f172a',
              titleColor: '#f8fafc',
              bodyColor: '#94a3b8',
              borderColor: 'rgba(255,255,255,0.1)',
              borderWidth: 1
            }
          },
          scales: {
            x: {
              ticks: { color: '#64748b', font: { family: 'Inter', size: 11 } },
              grid: { color: 'rgba(255,255,255,0.04)' }
            },
            y: {
              beginAtZero: true,
              ticks: { color: '#64748b', stepSize: 1 },
              grid: { color: 'rgba(255,255,255,0.05)' }
            }
          }
        }
      });
    }

    // 2. Real-Time Occupancy Doughnut
    if (doughnutChartRef.current) {
      if (doughnutChartInstance.current) {
        doughnutChartInstance.current.destroy();
      }

      const ctx2 = doughnutChartRef.current.getContext('2d');
      doughnutChartInstance.current = new ChartJS(ctx2, {
        type: 'doughnut',
        data: {
          labels: ['Free Now', 'Occupied Now', 'Unconfirmed / Stale'],
          datasets: [
            {
              data: [metrics.freeCount, metrics.occupiedCount, metrics.unconfirmedCount],
              backgroundColor: [
                'rgba(16, 185, 129, 0.8)',
                'rgba(244, 63, 94, 0.8)',
                'rgba(245, 158, 11, 0.8)'
              ],
              borderColor: '#0f172a',
              borderWidth: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } }
            }
          },
          cutout: '70%'
        }
      });
    }

    return () => {
      if (barChartInstance.current) barChartInstance.current.destroy();
      if (doughnutChartInstance.current) doughnutChartInstance.current.destroy();
    };
  }, [roomActivityData, metrics]);

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Campus Analytics & Admin Center</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Real-time occupancy intelligence, space utilization metrics, and CSV timetable management.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid var(--free-green-border)', padding: '0.4rem 0.85rem', borderRadius: 'var(--radius-full)', color: 'var(--free-green)', fontSize: '0.8rem', fontWeight: 600 }}>
          <ShieldCheck size={16} />
          <span>Zero PII Policy: Analytics built from anonymous check-ins</span>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="admin-stats-grid">
        <div className="glass-panel stat-metric-card">
          <span className="stat-label">Total Campus Spaces</span>
          <span className="stat-value">{metrics.totalRooms}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Classrooms, labs & halls</span>
        </div>

        <div className="glass-panel stat-metric-card" style={{ borderColor: 'var(--free-green-border)' }}>
          <span className="stat-label" style={{ color: 'var(--free-green)' }}>Available Free Now</span>
          <span className="stat-value" style={{ color: 'var(--free-green)' }}>{metrics.freeCount}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {metrics.phantomFreeCount} Phantom Vacancies detected!
          </span>
        </div>

        <div className="glass-panel stat-metric-card" style={{ borderColor: 'var(--occupied-red-border)' }}>
          <span className="stat-label" style={{ color: 'var(--occupied-red)' }}>Currently Occupied</span>
          <span className="stat-value" style={{ color: 'var(--occupied-red)' }}>{metrics.occupiedCount}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
            {metrics.occupancyRate}% campus utilization
          </span>
        </div>

        <div className="glass-panel stat-metric-card">
          <span className="stat-label">Total Check-In Reports</span>
          <span className="stat-value" style={{ color: '#38bdf8' }}>{metrics.totalCheckins}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Crowd-sourced signals logged</span>
        </div>
      </div>

      {/* Chart.js Visualizations */}
      <div className="admin-charts-grid">
        {/* Bar Chart */}
        <div className="glass-panel chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Room Check-In Activity Breakdown</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Chart.js Live</span>
          </div>
          <div style={{ flex: 1, position: 'relative', minHeight: '250px' }}>
            <canvas ref={barChartRef}></canvas>
          </div>
        </div>

        {/* Doughnut Chart */}
        <div className="glass-panel chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>Real-Time Campus Space Share</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Live Snapshot</span>
          </div>
          <div style={{ flex: 1, position: 'relative', minHeight: '250px' }}>
            <canvas ref={doughnutChartRef}></canvas>
          </div>
        </div>
      </div>

      {/* CSV Ingestion Tool */}
      <CSVImporter />

      {/* Live Append-Only Audit Stream */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Live Crowd Check-in Stream</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Append-only audit log of recent crowd reports. No personal identifiers or IP records stored.
            </p>
          </div>
          <span className="brand-tag">Append-Only</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '280px', overflowY: 'auto' }}>
          {usageLogs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              No check-in logs recorded yet. Scan a door QR to create the first entry!
            </div>
          ) : (
            usageLogs.map((log) => {
              const r = rooms.find(rm => rm.roomId === log.roomId);
              return (
                <div 
                  key={log.id} 
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.65rem 1rem',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '0.825rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span className={`status-dot ${log.status === 'empty' ? 'free' : 'occupied'}`}></span>
                    <div>
                      <strong style={{ color: 'var(--text-main)' }}>{r ? r.name : log.roomId}</strong>
                      <span style={{ color: 'var(--text-dim)', marginLeft: '0.4rem', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.75rem' }}>
                        ({log.roomId})
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span className={`status-badge ${log.status === 'empty' ? 'free' : 'occupied'}`} style={{ fontSize: '0.7rem' }}>
                      Marked {log.status}
                    </span>
                    <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem', minWidth: '70px', textAlign: 'right' }}>
                      {formatTimeAgo(log.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
