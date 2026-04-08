document.addEventListener("DOMContentLoaded", async () => {
    const sky = document.getElementById("sky");
    const cloudContainer = document.getElementById("clouds");
    const form = document.getElementById("userForm");
    const displayNameGroup = document.getElementById("displayNameGroup");
    const displayNameInput = document.getElementById("displayName");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const submitBtn = document.getElementById("submitBtn");
    const googleBtn = document.getElementById("googleBtn");
    const toggleModeBtn = document.getElementById("toggleModeBtn");
    const message = document.getElementById("message");
    const formTitle = document.getElementById("formTitle");

    let mode = "login";

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.style.color = isError ? "#ff7b8b" : "#7effb2";
    }

    function setBusy(isBusy, label) {
        submitBtn.disabled = isBusy;
        googleBtn.disabled = isBusy;
        toggleModeBtn.disabled = isBusy;
        submitBtn.textContent = label || (mode === "login" ? "Sign In" : "Create Account");
    }

    function applyMode() {
        const isSignup = mode === "signup";
        formTitle.textContent = isSignup ? "Create Your Account" : "User Sign In";
        submitBtn.textContent = isSignup ? "Create Account" : "Sign In";
        displayNameGroup.style.display = isSignup ? "block" : "none";
        displayNameInput.required = isSignup;
        passwordInput.autocomplete = isSignup ? "new-password" : "current-password";
        toggleModeBtn.textContent = isSignup ? "Already have an account? Sign in" : "Need an account? Create one";
        message.textContent = "";
    }

    for (let i = 0; i < 250; i += 1) {
        const star = document.createElement("div");
        star.className = "star";
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        star.style.width = `${Math.random() * 2 + 0.5}px`;
        star.style.height = star.style.width;
        star.style.animation = `twinkle ${Math.random() * 3 + 1}s infinite alternate, drift ${Math.random() * 200 + 100}s linear infinite`;
        sky.appendChild(star);
    }

    for (let i = 0; i < 8; i += 1) {
        const cloud = document.createElement("div");
        cloud.className = "cloud";
        cloud.style.left = `${Math.random() * 100}%`;
        cloud.style.top = `${Math.random() * 40}%`;
        cloud.style.width = `${Math.random() * 300 + 200}px`;
        cloud.style.height = `${Math.random() * 100 + 50}px`;
        cloud.style.background = `rgba(157, 78, 221, ${Math.random() * 0.15 + 0.05})`;
        cloud.style.animation = `float ${Math.random() * 10 + 10}s infinite alternate ease-in-out`;
        cloudContainer.appendChild(cloud);
    }

    applyMode();

    try {
        const profile = await window.BookBase.requireProfile();
        if (profile) {
            window.BookBase.redirectToHome();
            return;
        }
    } catch (error) {
        showMessage(error.message, true);
    }

    toggleModeBtn.addEventListener("click", () => {
        mode = mode === "login" ? "signup" : "login";
        applyMode();
    });

    googleBtn.addEventListener("click", () => {
        window.BookBase.startGoogleAuth("user");
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        setBusy(true, mode === "login" ? "Signing In..." : "Creating Account...");

        try {
            if (mode === "login") {
                await window.BookBase.login({
                    email: emailInput.value.trim(),
                    password: passwordInput.value,
                    portal: "user"
                });
                showMessage("Login successful. Redirecting...");
                setTimeout(() => window.BookBase.redirectToHome(), 700);
            } else {
                const result = await window.BookBase.signup({
                    email: emailInput.value.trim(),
                    password: passwordInput.value,
                    displayName: displayNameInput.value.trim()
                });

                if (result.session) {
                    showMessage("Account created. Redirecting...");
                    setTimeout(() => window.BookBase.redirectToHome(), 700);
                } else {
                    showMessage("Account created. Check your email to verify your address.");
                    mode = "login";
                    applyMode();
                    form.reset();
                }
            }
        } catch (error) {
            showMessage(error.message || "Authentication failed.", true);
        } finally {
            setBusy(false);
        }
    });
});
