import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase Web App configuration for the existing ANTOR RIFT project.
// These browser config values identify the project; Firestore Rules protect data.
const firebaseConfig = {
  apiKey: "AIzaSyAiugg8fDx1mbM0sc3ZPdt5AacgOOVuGsU",
  authDomain: "antor-rift-gaming-platform.firebaseapp.com",
  projectId: "antor-rift-gaming-platform",
  storageBucket: "antor-rift-gaming-platform.firebasestorage.app",
  messagingSenderId: "326073566144",
  appId: "1:326073566144:web:032ecdf11ea466f7cf3e25",
  measurementId: "G-NZDL3SQ32E"
};

const requiredConfigPresent = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

export const firebaseReady = requiredConfigPresent;
export const app = firebaseReady ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
