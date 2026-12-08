import { db, ensureAnonymousAuth } from "./firebase.js";

import {
  ref,
  get,
  onValue,
  runTransaction
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

// =========================
// 화면 요소
// =========================

const board = document.getElementById("game-board");
const connectionStatus = document.getElementById("connection-status");
const qrInfo = document.getElementById("qr-info");
const activeCellInfo = document.getElementById("active-cell-info");
const redCount = document.getElementById("red-count");
const blueCount = document.getElementById("blue-count");
const gameMessage = document.getElementById("game-message");
const timer = document.getElementById("timer");
const winnerMessage = document.getElementById("winner-message");

const redButton = document.getElementById("red-button");
const blueButton = document.getElementById("blue-button");

// =========================
// 게임 기본 설정
// =========================

const GAME_PATH = "games/current";

const cellsRef = ref(db, `${GAME_PATH}/cells`);
const winnerRef = ref(db, `${GAME_PATH}/winner`);

const LOCK_DURATION = 20000;

const urlParams = new URLSearchParams(window.location.search);
const qrNumber = Number(urlParams.get("qr"));

// view=1이면 관전 전용 모드
const viewMode = urlParams.get("view") === "1";

const validQrNumber =
  Number.isInteger(qrNumber) &&
  qrNumber >= 1 &&
  qrNumber <= 16;

let activeCellNumber = null;
let latestCellsData = {};
let connected = false;
let currentWinner = null;
let isChangingCell = false;

// =========================
// 승리 조건
// =========================

const WIN_LINES = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],

  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
  [4, 8, 12, 16],

  [1, 6, 11, 16],
  [4, 7, 10, 13]
];

// =========================
// 게임판 생성
// =========================

function createBoard() {
  board.innerHTML = "";

  for (let i = 1; i <= 16; i++) {
    const cell = document.createElement("div");

    cell.className = "cell";
    cell.id = `cell-${i}`;
    cell.textContent = i;

    board.appendChild(cell);
  }
}

// =========================
// 게임판 초기 데이터 확인
// =========================

async function initializeCells() {
  const tasks = [];

  for (let i = 1; i <= 16; i++) {
    const cellRef = ref(db, `${GAME_PATH}/cells/${i}`);

    tasks.push(
      runTransaction(cellRef, (currentData) => {
        if (currentData === null) {
          return {
            team: "NONE",
            lockedUntil: 0
          };
        }

        return;
      })
    );
  }

  await Promise.all(tasks);
}

// =========================
// QR 배정표 초기 데이터 확인
// =========================

async function initializeQrMap() {
  const qrMapRef = ref(db, `${GAME_PATH}/qrMap`);

  await runTransaction(qrMapRef, (currentData) => {
    if (currentData !== null) {
      return;
    }

    const cells = Array.from(
      { length: 16 },
      (_, i) => i + 1
    );

    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    const mapping = {};

    for (let i = 1; i <= 16; i++) {
      mapping[i] = cells[i - 1];
    }

    return mapping;
  });
}

// =========================
// 승리 판정
// =========================

function checkWinner(data) {
  for (const line of WIN_LINES) {
    const firstTeam = data?.[line[0]]?.team;

    if (firstTeam !== "RED" && firstTeam !== "BLUE") {
      continue;
    }

    const isWinningLine = line.every(
      (cellNumber) => data?.[cellNumber]?.team === firstTeam
    );

    if (isWinningLine) {
      return firstTeam;
    }
  }

  return null;
}

// =========================
// 승리 상태 Firebase 기록
// 관전 모드에서는 기록하지 않음
// =========================

async function publishWinner(team) {
  if (viewMode || !team || currentWinner) return;

  try {
    await runTransaction(winnerRef, (currentData) => {
      if (currentData !== null) {
        return;
      }

      return team;
    });
  } catch (error) {
    console.error("승리 상태 기록 오류:", error);
  }
}

// =========================
// 게임판 및 점령 현황 갱신
// =========================

function updateBoard(data) {
  latestCellsData = data || {};

  let red = 0;
  let blue = 0;

  for (let i = 1; i <= 16; i++) {
    const cell = document.getElementById(`cell-${i}`);
    const cellData = latestCellsData[i];

    cell.className = "cell";

    // 관전 모드에는 활성화되는 칸이 없음
    if (!viewMode && i === activeCellNumber) {
      cell.classList.add("active");
    }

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

  // 관전자는 승리 상태를 기록하지 않음
  if (!viewMode) {
    const detectedWinner = checkWinner(latestCellsData);

    if (detectedWinner && !currentWinner) {
      publishWinner(detectedWinner);
    }
  }

  updateControls();
}

// =========================
// 승리 상태 실시간 감시
// =========================

function watchWinner() {
  onValue(
    winnerRef,
    (snapshot) => {
      currentWinner = snapshot.val();

      if (currentWinner === "RED" || currentWinner === "BLUE") {
        winnerMessage.textContent = `${currentWinner} 팀 승리!`;
        gameMessage.textContent = "게임이 종료되었습니다.";
        timer.classList.add("hidden");
      } else {
        currentWinner = null;
        winnerMessage.textContent = "";
      }

      updateControls();
    },
    (error) => {
      console.error("승리 상태 수신 오류:", error);
    }
  );
}

// =========================
// 버튼 및 잠금 타이머 갱신
// =========================

function updateControls() {

  // 관전 모드에서는 점령 버튼과 타이머를 사용하지 않음
  if (viewMode) {
    redButton.disabled = true;
    blueButton.disabled = true;

    timer.classList.add("hidden");

    if (connected && !currentWinner) {
      gameMessage.textContent =
        "관전 모드입니다. 게임 현황만 볼 수 있습니다.";
    }

    return;
  }

  const cellData = latestCellsData[activeCellNumber];
  const lockedUntil = Number(cellData?.lockedUntil || 0);
  const remaining = Math.max(0, lockedUntil - Date.now());
  const isLocked = remaining > 0;

  const detectedWinner = checkWinner(latestCellsData);
  const gameEnded = Boolean(currentWinner || detectedWinner);

  const disabled =
    !connected ||
    !activeCellNumber ||
    isLocked ||
    gameEnded ||
    isChangingCell;

  redButton.disabled = disabled;
  blueButton.disabled = disabled;

  if (gameEnded) {
    timer.classList.add("hidden");
    return;
  }

  if (isLocked) {
    timer.classList.remove("hidden");

    timer.textContent =
      `변경 가능까지 ${Math.ceil(remaining / 1000)}초`;

    gameMessage.textContent = "이 칸은 잠시 잠겨 있습니다.";

  } else {
    timer.classList.add("hidden");

    if (connected && activeCellNumber) {
      gameMessage.textContent = "점령할 팀을 선택하세요.";
    }
  }
}

// =========================
// 팀 선택 및 칸 점령
// =========================

async function claimCell(team) {

  // 관전 모드에서는 점령 요청을 실행하지 않음
  if (viewMode) return;

  if (!connected || !activeCellNumber || currentWinner) {
    return;
  }

  if (checkWinner(latestCellsData)) {
    return;
  }

  if (isChangingCell) {
    return;
  }

  isChangingCell = true;
  updateControls();

  const cellRef = ref(
    db,
    `${GAME_PATH}/cells/${activeCellNumber}`
  );

  try {
    const result = await runTransaction(
      cellRef,
      (currentData) => {
        if (currentData === null) {
          return {
            team: "NONE",
            lockedUntil: 0
          };
        }

        const now = Date.now();
        const lockedUntil = Number(currentData.lockedUntil || 0);

        if (lockedUntil > now) {
          return;
        }

        return {
          team,
          lockedUntil: now + LOCK_DURATION
        };
      }
    );

    if (result.committed) {
      gameMessage.textContent =
        `${team} 팀이 ${activeCellNumber}번 칸을 점령했습니다.`;

    } else {
      gameMessage.textContent =
        "이미 다른 참가자가 이 칸을 변경했거나 잠겨 있습니다.";
    }

  } catch (error) {
    console.error("칸 점령 오류:", error);

    gameMessage.textContent =
      "점령에 실패했습니다. 연결 상태와 Firebase 규칙을 확인해 주세요.";

  } finally {
    isChangingCell = false;
    updateControls();
  }
}

// =========================
// 실시간 게임판 감시 시작
// =========================

function startWatchingBoard() {
  onValue(
    cellsRef,
    (snapshot) => {
      connected = true;

      connectionStatus.textContent = "Firebase 연결 완료";

      updateBoard(snapshot.val());
    },

    (error) => {
      console.error("게임판 수신 오류:", error);

      connected = false;

      connectionStatus.textContent = "데이터 수신 오류";

      updateControls();
    }
  );

  watchWinner();
}

// =========================
// 게임 시작
// =========================

async function startGame() {
  try {
    connectionStatus.textContent = "Firebase 인증 중...";

    await ensureAnonymousAuth();

    // -------------------------
    // 관전 모드
    // -------------------------

    if (viewMode) {

      qrInfo.textContent = "관전 전용 모드";

      activeCellInfo.textContent =
        "게임판 전체 현황을 실시간으로 표시합니다.";

      redButton.classList.add("hidden");
      blueButton.classList.add("hidden");
      timer.classList.add("hidden");

      connectionStatus.textContent = "게임 현황 불러오는 중...";

      // 기존 데이터를 읽기만 하고 초기화하지 않음
      startWatchingBoard();

      return;
    }

    // -------------------------
    // 일반 QR 참가 모드
    // -------------------------

    connectionStatus.textContent = "게임 데이터 확인 중...";

    await initializeCells();
    await initializeQrMap();

    const qrMapRef = ref(db, `${GAME_PATH}/qrMap`);

    const qrMapSnapshot = await get(qrMapRef);
    const qrMap = qrMapSnapshot.val();

    if (!validQrNumber || !qrMap || !qrMap[qrNumber]) {
      throw new Error("올바르지 않은 QR 코드입니다.");
    }

    activeCellNumber = qrMap[qrNumber];

    activeCellInfo.textContent =
      `현재 QR 코드가 연결된 칸: ${activeCellNumber}번`;

    qrInfo.textContent =
      `QR 코드 ${qrNumber}번으로 접속했습니다.`;

    startWatchingBoard();

  } catch (error) {
    console.error(error);

    connected = false;

    connectionStatus.textContent = "연결 오류";

    if (!viewMode && !validQrNumber) {

      qrInfo.textContent = "올바르지 않은 QR 코드입니다.";

      gameMessage.textContent =
        "QR 코드 주소를 확인해 주세요.";

    } else {

      gameMessage.textContent =
        "게임 연결에 실패했습니다. Firebase 설정과 규칙을 확인해 주세요.";
    }

    updateControls();
  }
}

// =========================
// 버튼 이벤트
// =========================

redButton.addEventListener("click", () => {
  claimCell("RED");
});

blueButton.addEventListener("click", () => {
  claimCell("BLUE");
});

// 잠금 시간 표시
setInterval(updateControls, 250);

// =========================
// 실행
// =========================

createBoard();
startGame();
