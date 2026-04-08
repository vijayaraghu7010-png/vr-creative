document.addEventListener("DOMContentLoaded", async () => {
    const state = {
        books: [],
        progress: [],
        profile: null,
        selectedCategory: "all",
        editingBookId: null,
        bookDetails: new Map()
    };

    const elements = {
        headerName: document.getElementById("headerName"),
        profileName: document.getElementById("profileName"),
        profileTier: document.getElementById("profileTier"),
        recommendedBooks: document.getElementById("recommendedBooks"),
        discoverBooks: document.getElementById("discoverBooks"),
        categoryTags: document.getElementById("categoryTags"),
        categoryGrid: document.getElementById("categoryGrid"),
        categoryBooks: document.getElementById("categoryBooks"),
        currentReadingList: document.getElementById("currentReadingList"),
        savedBooks: document.getElementById("savedBooks"),
        downloadList: document.getElementById("downloadList"),
        featuredBooks: document.getElementById("featuredBooks"),
        discoverCount: document.getElementById("discoverCount"),
        downloadCount: document.getElementById("downloadCount"),
        libraryStatus: document.getElementById("libraryStatus"),
        searchInput: document.getElementById("searchInput"),
        settingsModal: document.getElementById("settingsModal"),
        profileModal: document.getElementById("profileModal"),
        bookModal: document.getElementById("bookModal"),
        bookModalTitle: document.getElementById("bookModalTitle"),
        bookForm: document.getElementById("bookForm"),
        bookTitleInput: document.getElementById("bookTitleInput"),
        bookAuthorInput: document.getElementById("bookAuthorInput"),
        bookDescriptionInput: document.getElementById("bookDescriptionInput"),
        bookCategoriesInput: document.getElementById("bookCategoriesInput"),
        bookCoverInput: document.getElementById("bookCoverInput"),
        bookFileInput: document.getElementById("bookFileInput"),
        saveBookBtn: document.getElementById("saveBookBtn"),
        adminFab: document.getElementById("adminFab"),
        logoutBtn: document.getElementById("logoutBtn"),
        themeLight: document.getElementById("themeLight"),
        themeDark: document.getElementById("themeDark"),
        statBooks: document.getElementById("statBooks"),
        statProgress: document.getElementById("statProgress"),
        statDownloads: document.getElementById("statDownloads"),
        statCategories: document.getElementById("statCategories")
    };

    function showToast(message, isError = false) {
        const toast = document.createElement("div");
        toast.className = `toast-notification ${isError ? "error" : "success"}`;
        toast.textContent = message;
        document.body.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add("show"));
        setTimeout(() => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 250);
        }, 2600);
    }

    function setStatus(text) {
        elements.libraryStatus.textContent = text;
    }

    function escapeHtml(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function bookCategories(book) {
        return (book.categories || []).map((category) => category.name);
    }

    function uniqueCategories() {
        const names = new Set();
        state.books.forEach((book) => {
            bookCategories(book).forEach((name) => names.add(name));
        });
        return ["All", ...Array.from(names).sort((a, b) => a.localeCompare(b))];
    }

    function filteredBooks() {
        const search = elements.searchInput.value.trim().toLowerCase();
        return state.books.filter((book) => {
            const matchesCategory =
                state.selectedCategory === "all" ||
                bookCategories(book).some((name) => name.toLowerCase() === state.selectedCategory);
            const haystack = `${book.title} ${book.author} ${book.description}`.toLowerCase();
            const matchesSearch = !search || haystack.includes(search);
            return matchesCategory && matchesSearch;
        });
    }

    function bookCardTemplate(book, withAdminActions = false) {
        const categoryLabel = bookCategories(book).slice(0, 2).join(" • ") || "General";
        const cover = book.cover_url
            ? `style="background-image:url('${book.cover_url}'); background-size:cover; background-position:center;"`
            : "";

        return `
            <article class="book-card" data-book-id="${book.id}">
                <div class="css-cover ${book.cover_url ? "image-cover" : "dark-cover"}" ${cover}>
                    ${book.cover_url ? "" : `<div class="cover-title-large">${escapeHtml(book.title).replace(/\s+/g, "<br>")}</div>`}
                    <div class="cover-author">${escapeHtml(book.author)}</div>
                </div>
                <div class="book-info">
                    <h4>${escapeHtml(book.title)}</h4>
                    <p>${escapeHtml(book.author)}</p>
                    <small>${escapeHtml(categoryLabel)}</small>
                </div>
                <div class="book-actions-inline">
                    <button class="resume-btn" data-action="open" data-book-id="${book.id}">Open</button>
                    ${
                        withAdminActions
                            ? `<button class="resume-btn secondary" data-action="edit" data-book-id="${book.id}">Edit</button>
                               <button class="resume-btn danger" data-action="delete" data-book-id="${book.id}">Delete</button>`
                            : ""
                    }
                </div>
            </article>
        `;
    }

    function stateCard(message) {
        return `<div class="state-card">${escapeHtml(message)}</div>`;
    }

    function renderCategoryTags() {
        elements.categoryTags.innerHTML = uniqueCategories()
            .map((category) => {
                const slug = category.toLowerCase();
                const isActive = slug === state.selectedCategory;
                return `<button class="tag ${isActive ? "active" : ""}" data-category="${slug}">${escapeHtml(category)}</button>`;
            })
            .join("");
    }

    function renderDiscover() {
        const books = filteredBooks();
        const visibleBooks = books.slice(0, 8);
        elements.discoverCount.textContent = `${books.length} books`;
        elements.recommendedBooks.innerHTML = visibleBooks.length
            ? visibleBooks.slice(0, 4).map((book) => bookCardTemplate(book, state.profile.role === "admin")).join("")
            : stateCard("No books match your current search.");
        elements.discoverBooks.innerHTML = visibleBooks.length
            ? visibleBooks.map((book) => bookCardTemplate(book, state.profile.role === "admin")).join("")
            : "";
    }

    function renderCategoryView() {
        const categories = uniqueCategories().filter((item) => item !== "All");
        elements.categoryGrid.innerHTML = categories.length
            ? categories
                  .map((category) => {
                      const count = state.books.filter((book) => bookCategories(book).includes(category)).length;
                      return `<div class="cat-card bg-blue" data-category-card="${escapeHtml(category.toLowerCase())}">
                                  <span>${escapeHtml(category)}</span>
                                  <small>${count} books</small>
                              </div>`;
                  })
                  .join("")
            : stateCard("Create books with categories to populate this section.");

        elements.categoryBooks.innerHTML = filteredBooks().length
            ? filteredBooks().slice(0, 6).map((book) => bookCardTemplate(book, state.profile.role === "admin")).join("")
            : stateCard("No books available for the selected category.");
    }

    function renderLibrary() {
        const progressMap = new Map(state.progress.map((item) => [item.book_id, item]));
        const booksWithProgress = state.books
            .filter((book) => progressMap.has(book.id))
            .map((book) => ({ book, progress: progressMap.get(book.id) }))
            .sort((a, b) => (b.progress.progress || 0) - (a.progress.progress || 0));

        elements.currentReadingList.innerHTML = booksWithProgress.length
            ? booksWithProgress
                  .map(({ book, progress }) => {
                      const percent = Math.round(progress.progress || 0);
                      return `
                        <div class="reading-item">
                            <div class="css-cover dark-cover small">${escapeHtml(book.title).slice(0, 18)}</div>
                            <div class="reading-info">
                                <h4>${escapeHtml(book.title)}</h4>
                                <p class="author">${escapeHtml(book.author)}</p>
                                <div class="progress-bar"><div class="progress" style="width:${percent}%;"></div></div>
                                <p class="progress-text">${percent}% complete</p>
                            </div>
                            <button class="resume-btn" data-action="open" data-book-id="${book.id}">Resume</button>
                        </div>
                    `;
                  })
                  .join("")
            : stateCard("Start reading a book and your progress will show up here.");

        elements.savedBooks.innerHTML = state.books.length
            ? state.books.slice(0, 6).map((book) => bookCardTemplate(book, state.profile.role === "admin")).join("")
            : stateCard("No books available yet.");
    }

    function renderDownloads() {
        const downloadable = state.books.filter((book) => book.file_url);
        elements.downloadCount.textContent = `${downloadable.length} files`;
        elements.downloadList.innerHTML = downloadable.length
            ? downloadable
                  .map(
                      (book) => `
                    <div class="download-item">
                        <div class="css-cover dark-cover thumb">${escapeHtml(book.title).slice(0, 16)}</div>
                        <div class="d-info">
                            <h4>${escapeHtml(book.title)}</h4>
                            <p>${escapeHtml(book.author)}</p>
                        </div>
                        <div class="d-status">
                            <a class="resume-btn" href="${book.file_url}" target="_blank" rel="noopener noreferrer">Download</a>
                        </div>
                    </div>
                `
                  )
                  .join("")
            : stateCard("No downloadable files have been uploaded yet.");
    }

    function renderFeatured() {
        elements.featuredBooks.innerHTML = state.books.length
            ? state.books.slice(0, 6).map((book) => bookCardTemplate(book, state.profile.role === "admin")).join("")
            : stateCard("No featured books yet.");
    }

    function renderProfileStats() {
        const allCategories = uniqueCategories().filter((item) => item !== "All");
        const averageProgress = state.progress.length
            ? Math.round(state.progress.reduce((sum, item) => sum + Number(item.progress || 0), 0) / state.progress.length)
            : 0;

        elements.headerName.textContent = state.profile.email;
        elements.profileName.textContent = state.profile.email;
        elements.profileTier.textContent = state.profile.role === "admin" ? "Admin Librarian" : "Reader";
        elements.statBooks.textContent = String(state.books.length);
        elements.statProgress.textContent = `${averageProgress}%`;
        elements.statDownloads.textContent = String(state.books.filter((book) => book.file_url).length);
        elements.statCategories.textContent = String(allCategories.length);
    }

    function renderAll() {
        renderCategoryTags();
        renderDiscover();
        renderCategoryView();
        renderLibrary();
        renderDownloads();
        renderFeatured();
        renderProfileStats();
    }

    async function fetchBookDetail(bookId) {
        if (!state.bookDetails.has(bookId)) {
            const result = await window.BookBase.request(`/api/books/${bookId}`);
            state.bookDetails.set(bookId, result.data);
        }
        return state.bookDetails.get(bookId);
    }

    function openBookModal(book) {
        state.editingBookId = book ? book.id : null;
        elements.bookModalTitle.textContent = book ? "Edit Book" : "Add Book";
        elements.bookTitleInput.value = book ? book.title : "";
        elements.bookAuthorInput.value = book ? book.author : "";
        elements.bookDescriptionInput.value = book ? book.description : "";
        elements.bookCategoriesInput.value = book ? bookCategories(book).join(", ") : "";
        elements.bookCoverInput.value = "";
        elements.bookFileInput.value = "";
        elements.bookModal.classList.add("show");
    }

    function closeBookModal() {
        elements.bookModal.classList.remove("show");
        elements.bookForm.reset();
        state.editingBookId = null;
    }

    async function refreshData() {
        setStatus("Loading");
        const [booksResult, progressResult] = await Promise.all([
            window.BookBase.request("/api/books?page=1&pageSize=50"),
            window.BookBase.request("/api/reading-progress").catch(() => ({ data: [] }))
        ]);

        state.books = booksResult.data || [];
        state.progress = progressResult.data || [];
        renderAll();
        setStatus("Synced");
    }

    function setTheme(isDark) {
        document.body.classList.toggle("dark-mode", isDark);
        elements.themeDark.classList.toggle("active", isDark);
        elements.themeLight.classList.toggle("active", !isDark);
        localStorage.setItem("theme", isDark ? "dark" : "light");
    }

    function bindNavigation() {
        const navLinks = document.querySelectorAll(".nav-links a");
        const views = document.querySelectorAll(".view");
        const sidebar = document.getElementById("sidebar");
        const overlay = document.getElementById("mobileOverlay");

        navLinks.forEach((link) => {
            link.addEventListener("click", (event) => {
                event.preventDefault();
                const target = link.getAttribute("data-target");
                navLinks.forEach((item) => item.classList.remove("active"));
                link.classList.add("active");
                views.forEach((view) => view.classList.remove("active"));
                document.getElementById(target).classList.add("active");
                sidebar.classList.remove("open");
                overlay.classList.remove("show");
            });
        });

        document.getElementById("menuToggle").addEventListener("click", () => {
            sidebar.classList.add("open");
            overlay.classList.add("show");
        });

        overlay.addEventListener("click", () => {
            sidebar.classList.remove("open");
            overlay.classList.remove("show");
        });
    }

    document.body.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-action]");
        if (button) {
            const { action, bookId } = button.dataset;
            if (action === "open") {
                window.location.href = `/reader.html?bookId=${encodeURIComponent(bookId)}`;
                return;
            }

            if (action === "edit") {
                const book = state.books.find((item) => item.id === bookId);
                if (book) {
                    openBookModal(book);
                }
                return;
            }

            if (action === "delete") {
                if (!window.confirm("Delete this book permanently?")) {
                    return;
                }

                try {
                    await window.BookBase.request(`/api/books/${bookId}`, { method: "DELETE" });
                    showToast("Book deleted.");
                    state.bookDetails.delete(bookId);
                    await refreshData();
                } catch (error) {
                    showToast(error.message, true);
                }
                return;
            }
        }

        const tag = event.target.closest("[data-category]");
        if (tag) {
            state.selectedCategory = tag.dataset.category;
            renderAll();
            return;
        }

        const categoryCard = event.target.closest("[data-category-card]");
        if (categoryCard) {
            state.selectedCategory = categoryCard.dataset.categoryCard;
            renderAll();
            document.querySelector('.nav-links a[data-target="view-discover"]').click();
        }
    });

    elements.searchInput.addEventListener("input", () => {
        renderAll();
    });

    elements.bookForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        elements.saveBookBtn.disabled = true;
        elements.saveBookBtn.textContent = "Saving...";

        try {
            const categories = elements.bookCategoriesInput.value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean);

            let contentBlocks = [];
            if (state.editingBookId) {
                const detail = await fetchBookDetail(state.editingBookId);
                contentBlocks = detail.content_blocks || [];
            } else {
                contentBlocks = [
                    {
                        block_type: "heading",
                        content: elements.bookTitleInput.value.trim(),
                        sort_order: 0,
                        meta: {}
                    },
                    {
                        block_type: "text",
                        content: elements.bookDescriptionInput.value.trim(),
                        sort_order: 1,
                        meta: {}
                    }
                ];
            }

            const formData = new FormData();
            formData.append("title", elements.bookTitleInput.value.trim());
            formData.append("author", elements.bookAuthorInput.value.trim());
            formData.append("description", elements.bookDescriptionInput.value.trim());
            formData.append("categories", JSON.stringify(categories));
            formData.append("content_blocks", JSON.stringify(contentBlocks));

            if (elements.bookCoverInput.files[0]) {
                formData.append("cover", elements.bookCoverInput.files[0]);
            }

            if (elements.bookFileInput.files[0]) {
                formData.append("file", elements.bookFileInput.files[0]);
            }

            if (state.editingBookId) {
                await window.BookBase.request(`/api/books/${state.editingBookId}`, {
                    method: "PUT",
                    body: formData
                });
                showToast("Book updated.");
            } else {
                await window.BookBase.request("/api/books", {
                    method: "POST",
                    body: formData
                });
                showToast("Book created.");
            }

            closeBookModal();
            await refreshData();
        } catch (error) {
            showToast(error.message || "Unable to save book.", true);
        } finally {
            elements.saveBookBtn.disabled = false;
            elements.saveBookBtn.textContent = "Save Book";
        }
    });

    document.getElementById("cancelBookBtn").addEventListener("click", closeBookModal);
    document.getElementById("closeBookModal").addEventListener("click", closeBookModal);
    elements.bookModal.addEventListener("click", (event) => {
        if (event.target === elements.bookModal) {
            closeBookModal();
        }
    });

    document.getElementById("settingsBtn").addEventListener("click", (event) => {
        event.preventDefault();
        elements.settingsModal.classList.add("show");
    });
    document.getElementById("closeSettings").addEventListener("click", () => elements.settingsModal.classList.remove("show"));
    elements.settingsModal.addEventListener("click", (event) => {
        if (event.target === elements.settingsModal) {
            elements.settingsModal.classList.remove("show");
        }
    });

    document.getElementById("userProfileBtn").addEventListener("click", () => {
        elements.profileModal.classList.add("show");
    });
    document.getElementById("closeProfile").addEventListener("click", () => elements.profileModal.classList.remove("show"));
    elements.profileModal.addEventListener("click", (event) => {
        if (event.target === elements.profileModal) {
            elements.profileModal.classList.remove("show");
        }
    });

    elements.themeLight.addEventListener("click", () => setTheme(false));
    elements.themeDark.addEventListener("click", () => setTheme(true));

    elements.logoutBtn.addEventListener("click", async (event) => {
        event.preventDefault();
        await window.BookBase.logout();
        window.location.href = "/login.html";
    });

    document.getElementById("supportBtn").addEventListener("click", (event) => {
        event.preventDefault();
        showToast("Support inbox coming soon.");
    });

    elements.adminFab.addEventListener("click", () => openBookModal(null));

    bindNavigation();
    setTheme(localStorage.getItem("theme") === "dark");

    try {
        state.profile = await window.BookBase.requireProfile();
        if (!state.profile) {
            window.BookBase.redirectToPortal(window.BookBase.getPortal());
            return;
        }

        elements.adminFab.style.display = state.profile.role === "admin" ? "inline-flex" : "none";
        await refreshData();
    } catch (error) {
        showToast(error.message || "Unable to load your dashboard.", true);
        setStatus("Error");
    }
});
