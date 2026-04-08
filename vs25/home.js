const loginStorageKey = "moonlitShelfSession";
const searchInput = document.getElementById("searchInput");
const recommendedShelf = document.getElementById("recommendedShelf");
const trendingShelf = document.getElementById("trendingShelf");
const categoryRow = document.getElementById("categoryRow");
const logoutButton = document.getElementById("logoutButton");
const userName = document.getElementById("userName");
const userRole = document.getElementById("userRole");
const userAvatar = document.getElementById("userAvatar");

const featureGenre = document.getElementById("featureGenre");
const featureTitle = document.getElementById("featureTitle");
const featureAuthor = document.getElementById("featureAuthor");
const featureStars = document.getElementById("featureStars");
const featureScore = document.getElementById("featureScore");
const featurePages = document.getElementById("featurePages");
const featureReaders = document.getElementById("featureReaders");
const featureReviews = document.getElementById("featureReviews");
const featureDescription = document.getElementById("featureDescription");
const featureCover = document.getElementById("featureCover");
const flashErrorKey = "moonlitShelfFlashError";
const appBaseUrl = "http://localhost:3000";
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

let allBooks = [];
let activeCategory = "All";
let activeBookId = null;

function getSession() {
  const raw =
    localStorage.getItem(loginStorageKey) ||
    sessionStorage.getItem(loginStorageKey);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    return null;
  }
}

function clearSession() {
  localStorage.removeItem(loginStorageKey);
  sessionStorage.removeItem(loginStorageKey);
}

function authHeaders() {
  const session = getSession();

  if (!session?.token) {
    return {};
  }

  return {
    Authorization: `Bearer ${session.token}`
  };
}

function isDemoSession(session) {
  return Boolean(session?.source === "demo" || session?.token === "demo-local-session");
}

function createStars(rating) {
  const fullStars = Math.round(rating);
  return "*".repeat(fullStars) + "-".repeat(Math.max(0, 5 - fullStars));
}

function getBookSurface(book) {
  return `linear-gradient(160deg, ${book.coverColors[0]}, ${book.coverColors[1]})`;
}

function updateFeature(book) {
  activeBookId = book.id;
  featureGenre.textContent = book.genre;
  featureTitle.textContent = book.title;
  featureAuthor.textContent = book.author;
  featureStars.textContent = createStars(book.rating);
  featureScore.textContent = book.rating.toFixed(1);
  featurePages.textContent = book.pages;
  featureReaders.textContent = book.readers.toLocaleString();
  featureReviews.textContent = book.reviews.toLocaleString();
  featureDescription.textContent = book.description;
  featureCover.style.background = getBookSurface(book);
  featureCover.innerHTML = `
    <div class="book-cover-inner">
      <span class="cover-genre">${book.genre}</span>
      <div>
        <div class="cover-title">${book.title}</div>
        <div class="cover-accent"></div>
      </div>
    </div>
  `;

  document.querySelectorAll(".book-card").forEach((card) => {
    card.classList.toggle("is-active", Number(card.dataset.bookId) === book.id);
  });
}

function attachCardMotion(card) {
  const maxTilt = 8;

  card.addEventListener("pointermove", (event) => {
    const bounds = card.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const rotateY = ((x / bounds.width) * 2 - 1) * maxTilt;
    const rotateX = ((y / bounds.height) * -2 + 1) * maxTilt;

    card.style.setProperty("--tilt-x", `${rotateX}deg`);
    card.style.setProperty("--tilt-y", `${rotateY}deg`);
    card.style.setProperty("--glow-x", `${(x / bounds.width) * 100}%`);
    card.style.setProperty("--glow-y", `${(y / bounds.height) * 100}%`);
  });

  card.addEventListener("pointerleave", () => {
    card.style.setProperty("--tilt-x", "0deg");
    card.style.setProperty("--tilt-y", "0deg");
  });

  card.addEventListener("pointerdown", () => {
    card.classList.add("is-pressed");
  });

  card.addEventListener("pointerup", () => {
    card.classList.remove("is-pressed");
  });

  card.addEventListener("pointercancel", () => {
    card.classList.remove("is-pressed");
  });
}

function createBookCard(book) {
  const card = document.createElement("article");
  card.className = "book-card";
  card.dataset.bookId = book.id;
  card.innerHTML = `
    <button type="button" aria-label="Open ${book.title}">
      <div class="book-cover" style="background: ${getBookSurface(book)};">
        <div class="book-cover-inner">
          <span class="cover-genre">${book.genre}</span>
          <div>
            <div class="cover-title">${book.shortTitle}</div>
            <div class="cover-accent"></div>
          </div>
        </div>
      </div>
      <div class="book-info">
        <strong>${book.title}</strong>
        <span>${book.author}</span>
      </div>
    </button>
  `;

  card.addEventListener("click", () => updateFeature(book));
  attachCardMotion(card);
  return card;
}

function renderCategories(books) {
  const categories = ["All", ...new Set(books.map((book) => book.genre))];
  categoryRow.innerHTML = "";

  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = category === activeCategory ? "chip active" : "chip";
    button.textContent = category;
    button.addEventListener("click", () => {
      activeCategory = category;
      renderShelves();
    });
    categoryRow.appendChild(button);
  });
}

function filteredBooks() {
  const query = searchInput.value.trim().toLowerCase();

  return allBooks.filter((book) => {
    const matchesCategory =
      activeCategory === "All" || book.genre === activeCategory;
    const matchesSearch =
      !query ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query) ||
      book.genre.toLowerCase().includes(query);

    return matchesCategory && matchesSearch;
  });
}

function renderShelves() {
  const books = filteredBooks();
  recommendedShelf.innerHTML = "";
  trendingShelf.innerHTML = "";

  const recommended = books.filter((book) => book.section === "recommended");
  const trending = books.filter((book) => book.section === "trending");

  recommended.forEach((book) => recommendedShelf.appendChild(createBookCard(book)));
  trending.forEach((book) => trendingShelf.appendChild(createBookCard(book)));

  const featureBook =
    books.find((book) => book.id === activeBookId) || books[0] || allBooks[0];

  if (featureBook) {
    updateFeature(featureBook);
  }
}

async function fetchProfile() {
  const response = await fetch(getApiUrl("/api/me"), {
    headers: {
      ...authHeaders()
    }
  });

  if (!response.ok) {
    let message = "Unauthorized";

    try {
      const payload = await response.json();
      message = payload.message || message;
    } catch (error) {
      // Ignore JSON parse issues and keep the default message.
    }

    throw new Error(message);
  }

  return response.json();
}

async function fetchBooks() {
  const response = await fetch(getApiUrl("/api/books"), {
    headers: {
      ...authHeaders()
    }
  });

  if (!response.ok) {
    let message = "Unable to load books";

    try {
      const payload = await response.json();
      message = payload.message || message;
    } catch (error) {
      // Ignore JSON parse issues and keep the default message.
    }

    throw new Error(message);
  }

  return response.json();
}

async function initialize() {
  const session = getSession();

  if (!session?.token) {
    window.location.href = getPageUrl("login.html");
    return;
  }

  if (isDemoSession(session) && demoData) {
    userName.textContent = demoData.user.name;
    userRole.textContent = demoData.user.role;
    userAvatar.textContent = demoData.user.name.charAt(0).toUpperCase();

    allBooks = demoData.books;
    renderCategories(allBooks);
    renderShelves();
    return;
  }

  try {
    const [profile, booksPayload] = await Promise.all([
      fetchProfile(),
      fetchBooks()
    ]);

    userName.textContent = profile.name;
    userRole.textContent = profile.role;
    userAvatar.textContent = profile.name.charAt(0).toUpperCase();

    allBooks = booksPayload.books;
    renderCategories(allBooks);
    renderShelves();
  } catch (error) {
    sessionStorage.setItem(
      flashErrorKey,
      error.message || "Unable to open the home page. Please sign in again."
    );
    clearSession();
    window.location.href = getPageUrl("login.html");
  }
}

searchInput.addEventListener("input", () => {
  renderShelves();
});

logoutButton.addEventListener("click", async () => {
  try {
    await fetch(getApiUrl("/api/logout"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders()
      }
    });
  } catch (error) {
    // Ignore logout network errors and clear the local session anyway.
  } finally {
    clearSession();
    window.location.href = getPageUrl("login.html");
  }
});

initialize();
