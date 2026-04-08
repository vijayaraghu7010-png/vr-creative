document.addEventListener("DOMContentLoaded", () => {
    const sky = document.getElementById("sky");
    const landscape = document.getElementById("landscape");
    const numStars = 200;

    for (let i = 0; i < numStars; i += 1) {
        const star = document.createElement("div");
        star.className = "star";
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 80}%`;
        star.style.width = `${Math.random() * 2 + 0.5}px`;
        star.style.height = star.style.width;
        star.style.animation = `twinkle ${Math.random() * 4 + 1}s infinite alternate, move-stars ${Math.random() * 150 + 80}s linear ${Math.random() * -150}s infinite`;
        sky.appendChild(star);
    }

    setInterval(() => {
        const shootingStar = document.createElement("div");
        shootingStar.className = "shooting-star-anim";
        shootingStar.style.left = `${100 + Math.random() * 20}%`;
        shootingStar.style.top = `${Math.random() * 40}%`;
        const duration = Math.random() * 1.5 + 1;
        shootingStar.style.animation = `shoot ${duration}s ease-in forwards`;
        sky.appendChild(shootingStar);
        setTimeout(() => shootingStar.remove(), duration * 1000 + 100);
    }, 4500);

    function createLeaf() {
        const leaf = document.createElement("div");
        leaf.className = "leaf";
        leaf.style.left = `${Math.random() * 40}%`;
        leaf.style.top = `${50 + Math.random() * 20}%`;
        const duration = Math.random() * 5 + 4;
        leaf.style.animation = `blow ${duration}s linear forwards`;
        landscape.appendChild(leaf);
        setTimeout(() => leaf.remove(), duration * 1000 + 100);
    }

    setInterval(createLeaf, 1200);

    document.getElementById("userBtn").addEventListener("click", () => {
        document.getElementById("userBtn").textContent = "Connecting...";
        setTimeout(() => {
            window.location.href = "user_login.html";
        }, 800);
    });

    document.getElementById("adminBtn").addEventListener("click", () => {
        document.getElementById("adminBtn").textContent = "Verifying...";
        setTimeout(() => {
            window.location.href = "admin_login.html";
        }, 800);
    });
});
