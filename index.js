
import {
  signInAsAdmin
} from "./firebase.js";

const openButton = document.getElementById("admin-open-button");
const cancelButton = document.getElementById("admin-cancel-button");
const panel = document.getElementById("admin-login-panel");
const form = document.getElementById("admin-login-form");
const passwordInput = document.getElementById("admin-password");
const message = document.getElementById("admin-login-message");
const loginButton = document.getElementById("admin-login-button");

openButton.addEventListener("click", () => {
  panel.classList.remove("hidden");
  openButton.classList.add("hidden");
  passwordInput.focus();
});

cancelButton.addEventListener("click", () => {
  panel.classList.add("hidden");
  openButton.classList.remove("hidden");
  passwordInput.value = "";
  message.textContent = "";
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const password = passwordInput.value;

  if (!password) return;

  loginButton.disabled = true;
  message.textContent = "관리자 인증 중...";

  try {
    await signInAsAdmin(password);

    message.textContent = "인증되었습니다.";

    window.location.href = "admin.html";

  } catch (error) {
    console.error("관리자 로그인 오류:", error);

    message.textContent =
      "로그인에 실패했습니다. 비밀번호를 확인해 주세요.";

    passwordInput.value = "";
    passwordInput.focus();

  } finally {
    loginButton.disabled = false;
  }
});
