
const openButton = document.getElementById("admin-open-button");
const cancelButton = document.getElementById("admin-cancel-button");
const panel = document.getElementById("admin-login-panel");
const form = document.getElementById("admin-login-form");
const passwordInput = document.getElementById("admin-password");
const message = document.getElementById("admin-login-message");
const loginButton = document.getElementById("admin-login-button");

// 필수 HTML 요소 확인
if (
  !openButton ||
  !cancelButton ||
  !panel ||
  !form ||
  !passwordInput ||
  !message ||
  !loginButton
) {
  console.error("관리자 로그인 HTML 요소를 찾을 수 없습니다.");
} else {

  // 처음에는 로그인 창 숨기기
  panel.style.display = "none";

  // 관리자 모드 버튼
  openButton.addEventListener("click", () => {
    panel.style.display = "block";
    openButton.style.display = "none";
    passwordInput.focus();
  });

  // 취소 버튼
  cancelButton.addEventListener("click", () => {
    panel.style.display = "none";
    openButton.style.display = "block";
    passwordInput.value = "";
    message.textContent = "";
  });

  // 로그인
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const password = passwordInput.value.trim();

    if (!password) return;

    loginButton.disabled = true;
    message.textContent = "관리자 인증 중...";

    try {
      // 로그인할 때만 Firebase 모듈 불러오기
      const { signInAsAdmin } = await import("./firebase.js");

      await signInAsAdmin(password);

      message.textContent = "인증되었습니다.";
      window.location.href = "admin.html";

    } catch (error) {
      console.error("관리자 로그인 오류:", error);

      message.textContent =
        "로그인에 실패했습니다. 비밀번호와 Firebase 설정을 확인해 주세요.";

      passwordInput.value = "";
      passwordInput.focus();

    } finally {
      loginButton.disabled = false;
    }
  });
}
