document.addEventListener("DOMContentLoaded", async () => {
    const sky = document.getElementById("sky");
    const cloudContainer = document.getElementById("clouds");
    const form = document.getElementById("adminForm");
    const emailInput = document.getElementById("adminEmail");
    const passwordInput = document.getElementById("adminPass");
    const submitBtn = document.getElementById("submitBtn");
    const googleBtn = document.getElementById("googleBtn");
    const message = document.getElementById("message");

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.style.color = isError ? "#ff7b8b" : "#7effb2";
    }

    function setBusy(isBusy, label) {
        submitBtn.disabled = isBusy;
        googleBtn.disabled = isBusy;
        submitBtn.textContent = label || "Sign In";
    }

    for (let i = 0; i < 250; i += 1) {
        const star = document.createElement("div");
        star.className = "star";
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        star.style.width = `${Math.random() * 2 + 0.5}px`;
        star.style.height = star.style.width;
        if (Math.random() > 0.8) {
            star.style.backgroundColor = "#ffcfcf";
        }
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
        cloud.style.background = `rgba(255, 51, 102, ${Math.random() * 0.15 + 0.05})`;
        cloud.style.animation = `float ${Math.random() * 10 + 10}s infinite alternate ease-in-out`;
        cloudContainer.appendChild(cloud);
    }

    try {
        const profile = await window.BookBase.requireProfile();
        if (profile && profile.role === "admin") {
            window.BookBase.redirectToHome();
            return;
        }
    } catch (error) {
        showMessage(error.message, true);
    }

    googleBtn.addEventListener("click", () => {
        window.BookBase.startGoogleAuth("admin");
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        setBusy(true, "Verifying...");

        try {
            await window.BookBase.login({
                email: emailInput.value.trim(),
                password: passwordInput.value,
                portal: "admin"
            });

            showMessage("Admin access granted. Redirecting...");
            setTimeout(() => window.BookBase.redirectToHome(), 700);
        } catch (error) {
            showMessage(error.message || "Admin sign-in failed.", true);
        } finally {
            setBusy(false);
        }
    });
});
