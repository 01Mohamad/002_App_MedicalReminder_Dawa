import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// عبّي هاي القيم من Firebase Console → Project settings → Your apps → SDK config
// (أو خليها بملف .env متل ما موضّح بـ README)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// بيسجّل دخول مجهول تلقائياً (كل جهاز إله uid ثابت) وبيرجع Promise فيها uid.
// محفوظة بمتغيّر وحدة (module-level) عشان استدعاءات متكررة — متل تكرار
// useEffect بوضع React.StrictMode بالتطوير — ما تعمل أكتر من تسجيل دخول
// مجهول وحد وتسبب سباق بين حسابين مختلفين.
let signInPromise = null;
export function ensureSignedIn() {
  if (!signInPromise) {
    signInPromise = new Promise((resolve, reject) => {
      const unsub = onAuthStateChanged(
        auth,
        (user) => {
          if (user) {
            unsub();
            resolve(user.uid);
          } else {
            signInAnonymously(auth).catch(reject);
          }
        },
        reject
      );
    });
  }
  return signInPromise;
}
