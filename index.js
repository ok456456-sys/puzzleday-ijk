
const openButton = document.getElementById("admin-open-button");
const cancelButton = document.getElementById("admin-cancel-button");
const panel = document.getElementById("admin-login-panel");
const form = document.getElementById("admin-login-form");
const passwordInput = document.getElementById("admin-password");
const message = document.getElementById("admin-login-message");
const loginButton = document.getElementById("admin-login-button");

// 관리자 버튼과 로그인 창이 정상적으로 연결되었는지 확인
console.log("관리자 로그인 요소 확인:", {
  openButton,
  cancelButton,
  panel,
  form
});

// 처음 화면 설정
panel.classList.add("hidden");
openButton.classList.remove("hidden");

// 관리자 모드 버튼
openButton.addEventListener("click", () => {
  console.log("관리자 모드 버튼 클릭");

  panel.classList.remove("hidden");
  openButton.classList.add("hidden");

  passwordInput.focus();
});

// 취소 버튼
cancelButton.addEventListener("click", () => {
  panel.classList.add("hidden");
  openButton.classList.remove("hidden");

  passwordInput.value = "";
  message.textContent = "";
});

// 로그인
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const password = passwordInput.value;

  if (!password) return;

  loginButton.disabled = true;
  message.textContent = "관리자 인증 중...";

  try {
    const { signInAsAdmin } = await import("./firebase.js");

    await signInAsAdmin(password);

    window.location.href = "admin.html";

  } catch (error) {
    console.error("관리자 로그인 오류:", error);

    message.textContent =
  "인증 오류: " + (error.code || error.message);

    passwordInput.value = "";
    passwordInput.focus();

  } finally {
    loginButton.disabled = false;
  }
});
