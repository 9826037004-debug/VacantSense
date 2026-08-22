# 🚀 VacantSense — Real-Time Campus Room Availability

> **Hackathon Submission**: A crowd-verified real-time availability layer for campus spaces, eliminating "phantom bookings" and helping students find study spaces instantly.
>
> 🌐 **Live Demo Domain (GitHub Pages)**: [https://9826037004-debug.github.io/VacantSense/](https://9826037004-debug.github.io/VacantSense/)
> 📂 **GitHub Repository**: [https://github.com/9826037004-debug/VacantSense](https://github.com/9826037004-debug/VacantSense)
> 🔥 **Firebase Project**: `room-61639`

---

## 💡 The Problem It Solves

Students and faculty constantly struggle to find free classrooms, labs, and seminar halls on campus.
- **The Phantom Booking Dilemma**: The official timetable shows a room booked for a 2-hour lecture, but the professor cancelled class or finished 45 minutes early — leaving a prime room empty while students sit on hallway floors.
- **The Unofficial Claim Dilemma**: The timetable lists a room as free, but a student project team has occupied it for an ad-hoc group session.

**VacantSense** bridges the gap between static timetable schedules and physical ground truth by combining **official schedule timetables** with **instant, 1-tap crowd verification via door QR codes**.

---

## 🔒 Privacy-First Architecture (100% Anonymous)

VacantSense was engineered specifically with a **Zero-PII (Personally Identifiable Information)** approach:
1. **Anonymous Auth Only**: Users authenticate using Firebase Anonymous Auth. No email addresses, passwords, phone numbers, or student IDs are ever requested or stored.
2. **Zero Attribution in Logs**: Status reports and usage analytics attach **no UID, IP address, or user device fingerprint**. 
3. **No App Installation**: Scanning a physical door QR code opens a lightweight browser page directly in Safari/Chrome without installing an app or granting intrusive permissions.

---

## 🏗️ Tech Stack (100% Free-Tier & Open Source)

- **Frontend**: React 18 + Vite, Vanilla CSS design system (dark glassmorphism, responsive grid, micro-animations)
- **Backend / Database**: Google Firebase Cloud Firestore (Spark Free Plan)
- **Authentication**: Firebase Anonymous Authentication
- **QR Engine**: `qrcode` (door sticker generation) + `html5-qrcode` (in-browser camera scanner)
- **Analytics & Admin**: Chart.js for real-time space utilization and idle hour trends
- **Serverless Automation**: Firebase Cloud Functions (auto-expiry of statuses older than 20 minutes)
- **Hosting & CI/CD**: Firebase Hosting deployed via GitHub Actions on push to `main`

---

## 📊 Data Model (Firestore)

```
rooms/{roomId}
  ├── name: string ("Turing Auditorium")
  ├── building: string ("Engineering Block")
  ├── floor: number (1)
  ├── capacity: number (120)
  └── type: string ("classroom" | "lab" | "seminar hall")

roomStatus/{roomId}
  ├── status: string ("empty" | "occupied" | "unknown")
  ├── lastUpdatedAt: timestamp
  ├── reportCount: number
  └── confidence: string ("high" | "unconfirmed")

schedule/{roomId}/slots/{slotId}
  ├── startTime: string ("09:00")
  ├── endTime: string ("10:30")
  ├── dayOfWeek: string ("Mon")
  └── bookedBy: string ("CS101 Intro to Computing" - course code only)

usageLogs/{logId}  [Append-Only Analytics Stream]
  ├── roomId: string ("ENG-101")
  ├── status: string ("empty" | "occupied")
  └── timestamp: timestamp
```

---

## ⚡ Real-Time Confidence Fusion Algorithm

VacantSense fuses official schedule data with live crowd signals:

| Official Schedule | Live Crowd Report (<20 min) | Computed Badge | Confidence | User Experience |
| :--- | :--- | :--- | :--- | :--- |
| **Free** | **Marked Empty** | `Verified Free` | 95% | Confirmed empty by recent check-in |
| **Free** | **Marked Occupied** | `Ad-hoc Occupied` | 90% | Study group occupying unscheduled room |
| **Free** | **No Recent Report** | `Likely Free` | 75% | Timetable says free, unconfirmed |
| **Booked** | **Marked Empty** | `Phantom Free` | 85% | **Class cancelled / room free for use!** |
| **Booked** | **Marked Occupied** | `In Session` | 95% | Official class in progress |
| **Booked** | **No Recent Report** | `Booked` | 80% | Scheduled class, unverified |

---

## 🚀 Quick Start / Local Development

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-org/vacantsense.git
cd vacantsense
npm install
```

### 2. Start Local Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

> [!TIP]
> **Zero-Config Demo Mode**: If Firebase `.env` variables are not yet configured, VacantSense automatically boots into its built-in **Local Reactive Backend Store**. You can test live check-ins, floor maps, timetable seeding, and Chart.js analytics right out of the box!

### 3. (Optional) Connect to your Live Firebase Project
1. Create a project at [Firebase Console](https://console.firebase.google.com/).
2. Enable **Firestore Database** and **Anonymous Authentication** in the Firebase Console.
3. Copy `.env.example` to `.env` and fill in your credentials:
```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-app
VITE_FIREBASE_STORAGE_BUCKET=your-app.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
```
4. Deploy Firestore security rules:
```bash
npx -y firebase-tools@latest deploy --only firestore:rules
```

---

## 📱 QR Code Check-In Flow Walkthrough

1. **For Administrators / Facility Managers**:
   - Go to **Admin & Analytics** tab -> Click **One-Click Seed Sample Campus** (or drag & drop your own CSV).
   - Click **Door QR** on any room card -> Click **Print Badge** or **Download QR** to print physical door stickers.
2. **For Students Entering a Room**:
   - Point your phone camera or click **Scan QR** -> Instantly opens `/room/ENG-101`.
   - Tap either **"Mark Empty"** or **"Mark Occupied"**.
   - Immediate feedback + confetti celebration — real-time campus map is updated in under 200ms.

---

## 🚢 CI/CD & Production Deployment

A preconfigured GitHub Actions workflow (`.github/workflows/firebase-hosting-merge.yml`) automatically builds and deploys to Firebase Hosting on every push to `main`.

To deploy manually via CLI:
```bash
npm run build
npx -y firebase-tools@latest deploy --only hosting
```

---

## 👥 Hackathon Team Presentation Cheat Sheet

- **Why not IoT hardware sensors?** PIR/infrared sensors cost $50-$150 per room plus battery maintenance and wiring. VacantSense achieves high-accuracy sensing for **$0 cost** by leveraging crowd participation and QR codes already familiar to students.
- **How is stale data prevented?** Reports automatically degrade after 20 minutes to "unconfirmed/schedule-only", ensuring students aren't misled by morning reports during afternoon hours.
- **Why Anonymous Auth?** Zero barrier to entry. Students won't check in if forced to download an app or sign in with Google/passwords. 1 tap = 1 crowd report.
