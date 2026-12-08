
import {
  auth,
  db,
  ADMIN_UID,
  onAuthStateChanged,
  signOut
} from "./firebase.js";

import {
  ref,
  set
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const adminStatus = document.getElementById("admin-status");
const resetButton = document.getElementById("reset-game-button");
const resetMessage = document.getElementById("reset-message");
const logoutButton = document.getElementById("logout-button");

let adminVerified = false;

// QR 코드와 게임판 칸의 무작위 배정표
function createRandomQrMap() {
  const cells = Array.from(
    { length: 16 },
    (_, index) => index + 1
  );

  // 피셔-예이츠 셔플
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [cells[i], cells[j]] = [cells[j], cells[i]];
  }

  const mapping = {};

  for (let i = 1; i <= 16; i++) {
    mapping[i] = cells[i - 1];
  }

  return mapping;
}

// 새 게임 데이터 생성
function createNewGameData() {
  const cells = {};

  for (let i = 1; i <= 16; i++) {
    cells[i] = {
      team: "NONE",
      lockedUntil: 0
    };
  }

  return {
    cells,
    qrMap: createRandomQrMap()
  };
}

// 관리자 인증 상태 확인
onAuthStateChanged(auth, (user) => {
  if (!user || user.uid !== ADMIN_UID) {
    adminVerified = false;
    adminStatus.textContent = "관리자 인증이 필요합니다.";
    resetButton.disabled = true;

    window.location.replace("index.html");
    return;
  }

  adminVerified = true;
  adminStatus.textContent = "관리자 인증 완료";
  resetButton.disabled = false;
});

// 새 게임 시작
resetButton.addEventListener("click", async () => {
  if (!adminVerified || auth.currentUser?.uid !== ADMIN_UID) {
    resetMessage.textContent = "관리자 권한이 없습니다.";
    return;
  }

  const confirmed = window.confirm(
    "현재 게임을 초기화하고 새 게임을 시작할까요?\n\n" +
    "모든 점령 현황과 승리 기록이 삭제되고 QR 배정이 새로 이루어집니다."
  );

  if (!confirmed) return;

  resetButton.disabled = true;
  resetMessage.textContent = "새 게임을 준비하고 있습니다...";

  try {
    const newGameData = createNewGameData();

    await set(
      ref(db, "games/current"),
      newGameData
    );

    resetMessage.textContent =
      "새 게임이 시작되었습니다. QR 코드 배정도 변경되었습니다.";

  } catch (error) {
    console.error("게임 초기화 오류:", error);

    resetMessage.textContent =
      "초기화에 실패했습니다. Firebase 규칙을 확인해 주세요.";

  } finally {
    resetButton.disabled = false;
  }
});

// 로그아웃
logoutButton.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});
