import React, { useState } from 'react';
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle, Sparkles, RefreshCw } from 'lucide-react';
import { parseCSV, validateRoomsCSV, validateScheduleCSV } from '../utils/csvParser';
import { useFirebase } from '../context/FirebaseContext';

export function CSVImporter({ onImportSuccess }) {
  const { importRooms, importSchedule } = useFirebase();
  const [importType, setImportType] = useState('rooms'); // 'rooms' | 'schedule'
  const [isDragging, setIsDragging] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const sampleRoomsCSV = `roomId,name,building,floor,capacity,type
ENG-101,Turing Auditorium,Engineering Block,1,120,seminar hall
ENG-102,Ada Lovelace Lab,Engineering Block,1,45,lab
ENG-201,Von Neumann Hall,Engineering Block,2,60,classroom
ENG-202,Shannon Network Lab,Engineering Block,2,40,lab
SCI-101,Curie Lecture Hall,Science Complex,1,90,classroom
SCI-102,Ramanujan Math Lab,Science Complex,1,35,lab
SCI-201,Einstein Seminar Hall,Science Complex,2,150,seminar hall
SCI-202,Bose Physics Lab,Science Complex,2,50,lab
LIB-G01,Quiet Study Pod A,Central Library,0,25,classroom
LIB-G02,Collaborative Space 1,Central Library,0,30,classroom
LIB-101,Digital Innovation Hub,Central Library,1,40,lab
MGMT-101,Drucker Case Room,Management Block,1,75,classroom`;

  const sampleScheduleCSV = `roomId,dayOfWeek,startTime,endTime,bookedBy
ENG-101,Mon,09:00,10:30,CS101 Intro to Computing
ENG-101,Mon,11:00,12:30,CS302 Distributed Systems
ENG-101,Mon,14:00,16:00,Robotics Workshop
ENG-102,Mon,09:00,12:00,CS204 Database Lab
ENG-102,Mon,13:30,15:30,AI Systems Practicum
ENG-201,Mon,08:30,10:00,MATH201 Linear Algebra
ENG-201,Mon,10:15,11:45,EE101 Circuit Analysis
ENG-201,Mon,13:00,14:30,CS301 Algorithm Design
ENG-202,Mon,10:00,12:00,NET301 Computer Networks Lab
SCI-101,Mon,09:00,10:30,CHEM101 Organic Chemistry
SCI-101,Mon,11:00,12:30,BIO201 Cell Biology
SCI-102,Mon,10:00,12:00,STAT202 Probability & Stats
LIB-G01,Mon,10:00,12:00,Open Group Discussion
LIB-101,Mon,09:00,11:00,VR/AR Dev Cohort
MGMT-101,Mon,09:30,11:00,MGT201 Organizational Behavior`;

  const handleDownloadSample = () => {
    const content = importType === 'rooms' ? sampleRoomsCSV : sampleScheduleCSV;
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sample_${importType}.csv`;
    link.click();
  };

  const processCSVText = async (text) => {
    try {
      setLoading(true);
      setStatusMsg(null);
      const parsedData = parseCSV(text);

      if (parsedData.length === 0) {
        throw new Error("CSV file is empty or could not be parsed.");
      }

      if (importType === 'rooms') {
        if (!validateRoomsCSV(parsedData)) {
          throw new Error("Invalid Rooms CSV schema. Must include 'roomId', 'name', 'building'.");
        }
        const res = await importRooms(parsedData);
        setStatusMsg({ type: 'success', text: `Successfully seeded ${res.count || parsedData.length} campus rooms!` });
      } else {
        if (!validateScheduleCSV(parsedData)) {
          throw new Error("Invalid Schedule CSV schema. Must include 'roomId', 'startTime', 'endTime', 'bookedBy'.");
        }
        const res = await importSchedule(parsedData);
        setStatusMsg({ type: 'success', text: `Successfully seeded ${res.count || parsedData.length} timetable slots!` });
      }

      if (onImportSuccess) onImportSuccess();
    } catch (err) {
      console.error(err);
      setStatusMsg({ type: 'error', text: err.message || "Failed to process CSV." });
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      processCSVText(event.target.result);
    };
    reader.readAsText(file);
  };

  const handleQuickSeedAll = async () => {
    try {
      setLoading(true);
      setStatusMsg(null);
      const roomsData = parseCSV(sampleRoomsCSV);
      const scheduleData = parseCSV(sampleScheduleCSV);
      await importRooms(roomsData);
      await importSchedule(scheduleData);
      setStatusMsg({ type: 'success', text: "Successfully seeded full campus room catalogue & timetable schedule!" });
      if (onImportSuccess) onImportSuccess();
    } catch (err) {
      setStatusMsg({ type: 'error', text: "Failed to seed demo data: " + err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Data Ingestion & Timetable Seeder</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Import classroom metadata or weekly schedules in bulk via standard CSV.
          </p>
        </div>

        {/* Quick Demo Seed Button */}
        <button 
          className="nav-btn nav-btn-primary" 
          onClick={handleQuickSeedAll}
          disabled={loading}
          style={{ background: 'linear-gradient(135deg, #6366f1, #10b981)' }}
        >
          <Sparkles size={16} />
          <span>{loading ? 'Seeding...' : 'One-Click Seed Sample Campus'}</span>
        </button>
      </div>

      {/* Mode Selector */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button
          className={`nav-btn ${importType === 'rooms' ? 'active' : ''}`}
          onClick={() => setImportType('rooms')}
        >
          <FileSpreadsheet size={16} />
          <span>1. Seed Rooms Catalogue</span>
        </button>
        <button
          className={`nav-btn ${importType === 'schedule' ? 'active' : ''}`}
          onClick={() => setImportType('schedule')}
        >
          <FileSpreadsheet size={16} />
          <span>2. Seed Timetable Schedule</span>
        </button>
      </div>

      {/* Dropzone */}
      <label 
        className={`csv-dropzone ${isDragging ? 'drag-active' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (evt) => processCSVText(evt.target.result);
            reader.readAsText(file);
          }
        }}
      >
        <input 
          type="file" 
          accept=".csv" 
          onChange={handleFileUpload} 
          style={{ display: 'none' }} 
        />
        <Upload size={32} color="var(--accent-primary)" style={{ margin: '0 auto 0.5rem auto' }} />
        <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '0.2rem' }}>
          Drag & Drop your <span style={{ textTransform: 'capitalize' }}>{importType}</span> CSV file here or click to browse
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
          Supports .csv format with standard headers
        </div>
      </label>

      {/* Download Sample & Schema Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <button 
          className="action-btn-subtle" 
          onClick={handleDownloadSample}
          style={{ width: 'auto', padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
        >
          <Download size={14} />
          <span>Download Sample {importType === 'rooms' ? 'Rooms' : 'Schedule'} CSV</span>
        </button>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontFamily: 'JetBrains Mono, monospace' }}>
          Required: {importType === 'rooms' ? 'roomId, name, building, floor, capacity, type' : 'roomId, startTime, endTime, bookedBy'}
        </div>
      </div>

      {/* Status Output */}
      {statusMsg && (
        <div style={{
          marginTop: '1rem',
          padding: '0.75rem 1rem',
          borderRadius: 'var(--radius-md)',
          background: statusMsg.type === 'success' ? 'var(--free-green-bg)' : 'var(--occupied-red-bg)',
          border: `1px solid ${statusMsg.type === 'success' ? 'var(--free-green-border)' : 'var(--occupied-red-border)'}`,
          color: statusMsg.type === 'success' ? 'var(--free-green)' : 'var(--occupied-red)',
          fontSize: '0.85rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}>
          {statusMsg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{statusMsg.text}</span>
        </div>
      )}
    </div>
  );
}
