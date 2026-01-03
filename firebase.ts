import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getMessaging, getToken } from "firebase/messaging";

const firebaseConfig = {
  apiKey: "AIzaSyDe15DBZvaI2awhAIcpYVx9JIi_YHzNL-s",
  authDomain: "the-pillar-f5488.firebaseapp.com",
  projectId: "the-pillar-f5488",
  storageBucket: "the-pillar-f5488.firebasestorage.app",
  messagingSenderId: "23589848298",
  appId: "1:23589848298:web:425af3ea136007052e0393"
};

export const VAPID_KEY = "BNobGgxY0G0e39d8LHMXA0sBKcAtJwNjVc4dVhDSr1TryOUGyKyEmLP-B-Lnr5Bw4_hSEtaGrSvYIXjSnIv1_wE";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const auth = getAuth(app);
export const messaging = typeof window !== 'undefined' ? getMessaging(app) : null;

export const requestForToken = async () => {
  if (messaging) {
    try {
      const currentToken = await getToken(messaging, { vapidKey: VAPID_KEY });
      if (currentToken) {
        console.log('FCM Token:', currentToken);
        return currentToken;
      } else {
        console.log('No registration token available. Request permission to generate one.');
      }
    } catch (err) {
      console.log('An error occurred while retrieving token. ', err);
    }
  }
  return null;
};

export default app;