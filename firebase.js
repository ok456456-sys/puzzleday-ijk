
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  signInAnonymously
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getDatabase
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

// Firebase 프로젝트 설정
const firebaseConfig = {
  apiKey: "AIzaSyClpW-SCTEhTKvRfcuTUN1UlTmgQbgsGmc",
  authDomain: "ijkpuzzle.firebaseapp.com",
  databaseURL: "https://ijkpuzzle-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ijkpuzzle",
  storageBucket: "ijkpuzzle.firebasestorage.app",
  messagingSenderId: "456233418597",
  appId: "1:456233418597:web:76e46597cc9175e292ab8c"
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);

// 인증 및 데이터베이스 연결
export const auth = getAuth(app);
export const db = getDatabase(app);

// 익명 인증
export async function ensureAnonymousAuth() {
  if (auth.currentUser) {
    return auth.currentUser;
  }

  const result = await signInAnonymously(auth);
  return result.user;
}
