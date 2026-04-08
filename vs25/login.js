const starsContainer = document.getElementById("stars");
const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const rememberInput = document.getElementById("remember");
const togglePasswordButton = document.getElementById("togglePassword");
const emailError = document.getElementById("emailError");
const passwordError = document.getElementById("passwordError");
const statusMessage = document.getElementById("statusMessage");
const submitButton = document.getElementById("submitButton");
const appBaseUrl = "http://localhost:3000";
const flashErrorKey = "moonlitShelfFlashError";
const demoData = window.MoonlitShelfDemo;

function getApiUrl(path) {
  return `${appBaseUrl}${path}`;
}

function getPageUrl(fileName) {
  if (window.location.protocol === "file:") {
    return fileName;
  }

  return `/${fileName}`;
}

function buildStars(total = 90) {
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < total; i += 1) {
    const star = document.createElement("span");
    const size = Math.random() * 2.6 + 1;
    const delay = Math.random() * 5;
    const duration = Math.random() * 5 + 4;
    const drift = Math.random() * 18 + 16;

    star.className = "star";
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 70}%`;
    star.style.animationDelay = `${delay}s, ${delay / 2}s`;
    star.style.animationDuration = `${drift}s, ${duration}s`;
    star.style.opacity = (Math.random() * 0.55 + 0.25).toFixed(2);
    fragment.appendChild(star);
  }

  starsContainer.appendChild(fragment);
}

function validateEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function clearErrors() {
  emailError.textContent = "";
  passwordError.textContent = "";
  statusMessage.textContent = "";
  statusMessage.className = "status-message";
}

function setStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className =
    type === "error"
      ? "status-message error-state"
      : "status-message success";
}

function storeSession(payload, remember) {
  const storage = remember ? localStorage : sessionStorage;
  const otherStorage = remember ? sessionStorage : localStorage;

  otherStorage.removeItem("moonlitShelfSession");
  storage.setItem("moonlitShelfSession", JSON.stringify(payload));
}

function createDemoSession() {
  return {
    token: "demo-local-session",
    source: "demo",
    user: {
      ...demoData.user
    }
  };
}

function tryDemoLogin(email, password) {
  if (!demoData) {
    return null;
  }

  const matchesEmail =
    email.toLowerCase() === demoData.credentials.email.toLowerCase();
  const matchesPassword = password === demoData.credentials.password;

  if (!matchesEmail || !matchesPassword) {
    return null;
  }

  return createDemoSession();
}

function getExistingSession() {
  return (
    localStorage.getItem("moonlitShelfSession") ||
    sessionStorage.getItem("moonlitShelfSession")
  );
}

function showFlashError() {
  const flashError = sessionStorage.getItem(flashErrorKey);

  if (!flashError) {
    return;
  }

  sessionStorage.removeItem(flashErrorKey);
  setStatus(flashError, "error");
}

if (getExistingSession()) {
  window.location.href = getPageUrl("home.html");
}

showFlashError();

togglePasswordButton.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePasswordButton.textContent = isHidden ? "Hide" : "Show";
  togglePasswordButton.setAttribute(
    "aria-label",
    isHidden ? "Hide password" : "Show password"
  );
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearErrors();

  const email = emailInput.value.trim();
  const password = passwordInput.value.trim();
  let hasError = false;

  if (!validateEmail(email)) {
    emailError.textContent = "Please enter a valid email address.";
    hasError = true;
  }

  if (password.length < 8) {
    passwordError.textContent = "Password must be at least 8 characters.";
    hasError = true;
  }

  if (hasError) {
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Signing in...";

  try {
    const response = await fetch(getApiUrl("/api/login"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const payload = await response.json();

    if (!response.ok) {
      const demoSession =
        response.status === 503 ? tryDemoLogin(email, password) : null;

      if (demoSession) {
        storeSession(demoSession, rememberInput.checked);
        setStatus("Demo mode login successful. Opening your library...", "success");

        window.setTimeout(() => {
          window.location.href = getPageUrl("home.html");
        }, 700);
        return;
      }

      setStatus(payload.message || "Login failed. Please try again.", "error");
      return;
    }

    storeSession(payload, rememberInput.checked);
    setStatus("Login successful. Opening your library...", "success");

    window.setTimeout(() => {
      window.location.href = getPageUrl("home.html");
    }, 700);
  } catch (error) {
    const demoSession = tryDemoLogin(email, password);

    if (demoSession) {
      storeSession(demoSession, rememberInput.checked);
      setStatus("Demo mode login successful. Opening your library...", "success");

      window.setTimeout(() => {
        window.location.href = getPageUrl("home.html");
      }, 700);
      return;
    }

    setStatus(
      "Use the demo login shown above, or start the backend for Supabase mode.",
      "error"
    );
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Sign in";
  }
});

buildStars();
