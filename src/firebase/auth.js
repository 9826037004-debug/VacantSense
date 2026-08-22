import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { auth, isLiveFirebaseConfigured } from './config';

/**
 * Initializes Anonymous Authentication for the session.
 * Ensures no personal data (email, name, password) is ever requested or stored.
 */
export function initAnonymousAuth(onUserChange) {
  if (isLiveFirebaseConfigured && auth) {
    // Live Firebase Auth
    return onAuthStateChanged(auth, async (user) => {
      if (user) {
        onUserChange({ uid: user.uid, isAnonymous: true, isDemo: false });
      } else {
        try {
          const cred = await signInAnonymously(auth);
          onUserChange({ uid: cred.user.uid, isAnonymous: true, isDemo: false });
        } catch (err) {
          console.error("Anonymous auth sign-in error:", err);
          // Fallback to local session ID
          onUserChange({ uid: `anon-${Math.random().toString(36).substring(2, 9)}`, isAnonymous: true, isDemo: true });
        }
      }
    });
  } else {
    // Local / Demo Mode Session
    let localUid = localStorage.getItem('vacantsense_anon_uid');
    if (!localUid) {
      localUid = `anon-${Math.random().toString(36).substring(2, 10)}`;
      localStorage.setItem('vacantsense_anon_uid', localUid);
    }
    onUserChange({ uid: localUid, isAnonymous: true, isDemo: true });
    return () => {};
  }
}
