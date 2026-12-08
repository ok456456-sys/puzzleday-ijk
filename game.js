
import { db, ensureAnonymousAuth } from "./firebase.js";

import {
  ref,
  get,
  onValue,
  runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

// 화면 요소
const board = document.getElementById("game-board");
const connectionStatus = document.getElementById("connection-status");
const qrInfo = document.getElementById("qr-info");
const redCount = document.getElementById("red-count");
const blueCount = document.getElementById("blue-count");
const gameMessage = document.getElementById("game-message");
const activeCellInfo = document.getElementById("active-cell-info");

// 현재 QR 코드에 연결된 게임판 칸
let activeCellNumber = null;
// 게임 데이터 경로
const cellsRef = ref(db, "games/current/cells");
// URL에서 QR 코드 번호 읽기
const urlParams = new URLSearchParams(window.location.search);
const qrNumber = Number(urlParams.get("qr"));

// 유효한 QR 번호인지 확인
const validQrNumber =
  Number.isInteger(qrNumber) &&
  qrNumber >= 1 &&
  qrNumber <= 16;
// 16개 칸을 화면에 생성
function createBoard() {
  board.innerHTML = "";

  for (let i = 1; i <= 16; i++) {
    const cell = document.createElement("div");

    cell.className = "cell";
    if (i === activeCellNumber) {
  cell.classList.add("active");
}
    cell.id = `cell-${i}`;
    cell.textContent = i;

    board.appendChild(cell);
  }
}

// 데이터베이스에 없는 칸을 초기화
async function initializeCells() {
  const tasks = [];

  for (let i = 1; i <= 16; i++) {
    const cellRef = ref(db, `games/current/cells/${i}`);

    tasks.push(
  runTransaction(cellRef, (currentData) => {
    if (currentData === null) {
      return {
        team: "NONE",
        lockedUntil: 0
      };
    }

    return;
  }).catch((error) => {
    console.error(`칸 ${i} 초기화 실패:`, error);
    throw error;
  })
);
  }

  await Promise.all(tasks);
}
// QR 코드와 게임판 칸을 무작위로 연결
async function initializeQrMap() {
  const qrMapRef = ref(db, "games/current/qrMap");

  await runTransaction(qrMapRef, (currentData) => {
    // 이미 배정표가 있으면 기존 배정 유지
    if (currentData !== null) {
      return;
    }

    // 1~16 숫자 배열 생성
    const cells = Array.from(
      { length: 16 },
      (_, i) => i + 1
    );

    // 피셔-예이츠 셔플로 무작위 섞기
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    // QR 번호와 게임판 칸 번호 연결
    const mapping = {};

    for (let i = 1; i <= 16; i++) {
      mapping[i] = cells[i - 1];
    }

    return mapping;
  });
}
// 데이터베이스의 점령 현황을 화면에 반영
function updateBoard(data) {
  let red = 0;
  let blue = 0;

  for (let i = 1; i <= 16; i++) {
    const cell = document.getElementById(`cell-${i}`);
    const cellData = data?.[i];

    cell.className = "cell";

    if (cellData?.team === "RED") {
      cell.classList.add("red");
      red++;
    } else if (cellData?.team === "BLUE") {
      cell.classList.add("blue");
      blue++;
    }
  }

  redCount.textContent = `RED: ${red}칸`;
  blueCount.textContent = `BLUE: ${blue}칸`;
}

// 게임 시작
async function startGame() {
  try {
    connectionStatus.textContent = "Firebase 인증 중...";

    await ensureAnonymousAuth();

    connectionStatus.textContent = "데이터베이스 초기화 중...";

await initializeCells();

// QR 코드와 게임판 칸의 무작위 배정표 생성
await initializeQrMap();

// Firebase에서 QR 배정표 읽기
const qrMapRef = ref(db, "games/current/qrMap");
const qrMapSnapshot = await get(qrMapRef);
const qrMap = qrMapSnapshot.val();

// QR 번호 확인
if (!validQrNumber || !qrMap || !qrMap[qrNumber]) {
  throw new Error("올바르지 않은 QR 코드입니다.");
}

// QR 번호에 연결된 게임판 칸 확인
activeCellNumber = qrMap[qrNumber];

activeCellInfo.textContent =
  `현재 QR 코드가 연결된 칸: ${activeCellNumber}번`;

qrInfo.textContent =
  `QR 코드 ${qrNumber}번으로 접속했습니다.`;

connectionStatus.textContent = "Firebase 연결 완료";
    qrInfo.textContent = "게임판 데이터가 실시간으로 연결되었습니다.";
    gameMessage.textContent = "현재는 연결 확인 단계입니다.";

    // 게임판의 실시간 변경 감지
    onValue(cellsRef, (snapshot) => {
      updateBoard(snapshot.val());
    });

  } catch (error) {
    console.error(error);

    connectionStatus.textContent = "연결 오류";
    gameMessage.textContent =
      "Firebase 연결에 실패했습니다. 설정과 데이터베이스 규칙을 확인해 주세요.";
  }
}

// 실행
createBoard();
startGame();
