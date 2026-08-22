import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

// User's Firebase Configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBcB1XnYyREio7obOilCfPjteylP3_4t-k",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "room-61639.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "room-61639",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "room-61639.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "616481951672",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:616481951672:web:544ae1141bb65d1516094d",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-JET14HL7V5"
};

// Check if valid Firebase credentials are provided
export const isLiveFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.apiKey !== "your-api-key"
);

let app = null;
let db = null;
let auth = null;

if (isLiveFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    db = getFirestore(app);
    auth = getAuth(app);
    console.log("🔥 VacantSense initialized with Live Firebase project: room-61639");
  } catch (error) {
    console.warn("⚠️ Error initializing Firebase client SDK, falling back to local store:", error);
  }
} else {
  console.log("⚡ VacantSense running in Demo / Local Reactive Backend Mode");
}

export { app, db, auth };
