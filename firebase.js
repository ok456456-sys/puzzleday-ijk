
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getDatabase
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

// 기존에 사용하던 Firebase 설정값을 그대로 유지
const firebaseConfig = {
  apiKey: "AIzaSyClpW-SCTEhTKvRfcuTUN1UlTmgQbgsGmc",
  authDomain: "ijkpuzzle.firebaseapp.com",
  databaseURL: "https://ijkpuzzle-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ijkpuzzle",
  storageBucket: "ijkpuzzle.firebasestorage.app",
  messagingSenderId: "456233418597",
  appId: "1:456233418597:web:76e46597cc9175e292ab8c",
  measurementId: "G-X1BKHX2RF7"
  // 현재 firebase.js에 있는 설정값을 이 부분에 그대로 둡니다.
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);

// 관리자 계정
export const ADMIN_EMAIL = "qr-admin@example.com";
export const ADMIN_UID = "wS6BYEBPpWPyxE0AMwSRRNDQT9B2";

// 익명 인증
export async function ensureAnonymousAuth() {
  if (auth.currentUser) {
    return auth.currentUser;
  }

  const result = await signInAnonymously(auth);
  return result.user;
}

// 관리자 인증
export async function signInAsAdmin(password) {
  const result = await signInWithEmailAndPassword(
    auth,
    ADMIN_EMAIL,
    password
  );

  if (result.user.uid !== ADMIN_UID) {
    await signOut(auth);
    throw new Error("관리자 권한이 확인되지 않았습니다.");
  }

  return result.user;
}

// 관리자 권한 확인
export function isAdmin(user) {
  return Boolean(user && user.uid === ADMIN_UID);
}

// 인증 상태 감시
export { onAuthStateChanged, signOut };
