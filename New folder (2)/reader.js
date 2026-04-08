document.addEventListener("DOMContentLoaded", async () => {
    const bookId = new URLSearchParams(window.location.search).get("bookId");
    const elements = {
        backBtn: document.getElementById("backBtn"),
        bookTitle: document.getElementById("bookTitle"),
        bookAuthor: document.getElementById("bookAuthor"),
        bookCanvas: document.getElementById("bookCanvas"),
        adminTools: document.getElementById("adminTools"),
        imageModal: document.getElementById("imageModal"),
        imgUpload: document.getElementById("imgUpload"),
        imgUrl: document.getElementById("imgUrl"),
        imgFrame: document.getElementById("imgFrame"),
        imgSize: document.getElementById("imgSize"),
        cancelImg: document.getElementById("cancelImg"),
        confirmImg: document.getElementById("confirmImg"),
        progressBar: document.getElementById("readerProgressBar"),
        progressText: document.getElementById("progressText")
    };

    const state = {
        profile: null,
        book: null,
        isEditMode: false,
        saveTimer: null,
        latestProgress: 0
    };

    function escapeHtml(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function showMessage(message) {
        elements.bookCanvas.innerHTML = `<div class="text-block">${escapeHtml(message)}</div>`;
    }

    function createEditableBlockControls(wrapper) {
        if (wrapper.querySelector(".block-delete-btn")) {
            return;
        }

        const button = document.createElement("button");
        button.className = "block-delete-btn";
        button.type = "button";
        button.textContent = "Delete";
        button.addEventListener("click", () => wrapper.remove());
        wrapper.appendChild(button);
    }

    function renderBlocks() {
        const blocks = state.book.content_blocks || [];
        elements.bookCanvas.innerHTML = "";

        if (!blocks.length) {
            showMessage("This book has no content yet.");
            return;
        }

        blocks.forEach((block) => {
            let wrapper;

            if (block.block_type === "image") {
                wrapper = document.createElement("div");
                wrapper.className = `img-container ${(block.meta && block.meta.frame) || "frame-shadow"} ${(block.meta && block.meta.size) || "size-large"}`;
                wrapper.dataset.blockType = "image";
                wrapper.dataset.assetUrl = block.asset_url || "";
                wrapper.dataset.meta = JSON.stringify(block.meta || {});
                wrapper.innerHTML = `<img src="${block.asset_url}" alt="Book illustration">`;
            } else if (block.block_type === "heading") {
                wrapper = document.createElement("h2");
                wrapper.className = "text-block heading-block";
                wrapper.dataset.blockType = "heading";
                wrapper.textContent = block.content || "";
            } else {
                wrapper = document.createElement("div");
                wrapper.className = "text-block";
                wrapper.dataset.blockType = "text";
                wrapper.textContent = block.content || "";
            }

            wrapper.dataset.blockId = block.id || "";
            if (state.isEditMode && block.block_type !== "image") {
                wrapper.setAttribute("contenteditable", "true");
            } else {
                wrapper.setAttribute("contenteditable", "false");
            }

            if (state.isEditMode) {
                createEditableBlockControls(wrapper);
            }

            elements.bookCanvas.appendChild(wrapper);
        });
    }

    function updateProgressUI(progress) {
        state.latestProgress = progress;
        elements.progressBar.style.width = `${progress}%`;
        elements.progressText.textContent = `${Math.round(progress)}% complete`;
    }

    async function saveProgress(progress) {
        try {
            await window.BookBase.request(`/api/reading-progress/${bookId}`, {
                method: "PUT",
                body: JSON.stringify({ progress })
            });
        } catch (_error) {
            // Ignore transient progress save failures.
        }
    }

    function calculateProgress() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        if (scrollable <= 0) {
            return 100;
        }
        return Math.max(0, Math.min(100, (scrollTop / scrollable) * 100));
    }

    function scheduleProgressSave() {
        const progress = calculateProgress();
        updateProgressUI(progress);
        window.clearTimeout(state.saveTimer);
        state.saveTimer = window.setTimeout(() => saveProgress(progress), 800);
    }

    function toggleEditMode() {
        state.isEditMode = !state.isEditMode;
        renderBlocks();
        renderAdminTools();
    }

    function addTextBlock(type) {
        const block = {
            block_type: type,
            content: type === "heading" ? "New heading" : "New paragraph",
            sort_order: (state.book.content_blocks || []).length,
            meta: {}
        };
        state.book.content_blocks.push(block);
        state.isEditMode = true;
        renderBlocks();
        renderAdminTools();
    }

    async function addImageBlock() {
        let imageUrl = elements.imgUrl.value.trim();

        if (elements.imgUpload.files[0]) {
            const formData = new FormData();
            formData.append("image", elements.imgUpload.files[0]);
            const result = await window.BookBase.request("/api/uploads/image", {
                method: "POST",
                body: formData
            });
            imageUrl = result.data.url;
        }

        if (!imageUrl) {
            throw new Error("Provide an image file or URL.");
        }

        state.book.content_blocks.push({
            block_type: "image",
            asset_url: imageUrl,
            sort_order: state.book.content_blocks.length,
            meta: {
                frame: elements.imgFrame.value,
                size: elements.imgSize.value
            }
        });

        elements.imageModal.classList.remove("show");
        elements.imgUpload.value = "";
        elements.imgUrl.value = "";
        state.isEditMode = true;
        renderBlocks();
        renderAdminTools();
    }

    function collectBlocksFromDom() {
        return Array.from(elements.bookCanvas.children).map((node, index) => {
            if (node.dataset.blockType === "image") {
                return {
                    block_type: "image",
                    asset_url: node.dataset.assetUrl,
                    sort_order: index,
                    meta: JSON.parse(node.dataset.meta || "{}")
                };
            }

            const cloned = node.cloneNode(true);
            const deleteButton = cloned.querySelector(".block-delete-btn");
            if (deleteButton) {
                deleteButton.remove();
            }

            return {
                block_type: node.dataset.blockType || "text",
                content: cloned.textContent.trim(),
                sort_order: index,
                meta: {}
            };
        });
    }

    async function saveBookContent() {
        const payload = {
            title: state.book.title,
            author: state.book.author,
            description: state.book.description,
            cover_url: state.book.cover_url,
            file_url: state.book.file_url,
            categories: (state.book.categories || []).map((category) => category.name),
            content_blocks: collectBlocksFromDom()
        };

        const result = await window.BookBase.request(`/api/books/${bookId}`, {
            method: "PUT",
            body: JSON.stringify(payload)
        });

        state.book = result.data;
        state.isEditMode = false;
        renderBlocks();
        renderAdminTools();
    }

    function renderAdminTools() {
        if (!state.profile || state.profile.role !== "admin") {
            elements.adminTools.innerHTML = "";
            return;
        }

        elements.adminTools.innerHTML = `
            <button class="nav-btn" id="toggleEditBtn">${state.isEditMode ? "Disable Edit" : "Enable Edit"}</button>
            <button class="nav-btn" id="addHeadingBtn">Add Heading</button>
            <button class="nav-btn" id="addTextBtn">Add Text</button>
            <button class="nav-btn" id="addImageBtn">Add Image</button>
            <button class="nav-btn" id="saveContentBtn">Save</button>
        `;

        document.getElementById("toggleEditBtn").addEventListener("click", toggleEditMode);
        document.getElementById("addHeadingBtn").addEventListener("click", () => addTextBlock("heading"));
        document.getElementById("addTextBtn").addEventListener("click", () => addTextBlock("text"));
        document.getElementById("addImageBtn").addEventListener("click", () => {
            elements.imageModal.classList.add("show");
        });
        document.getElementById("saveContentBtn").addEventListener("click", async () => {
            try {
                await saveBookContent();
            } catch (error) {
                window.alert(error.message || "Unable to save changes.");
            }
        });
    }

    elements.backBtn.addEventListener("click", () => {
        window.location.href = "/home.html";
    });

    elements.cancelImg.addEventListener("click", () => {
        elements.imageModal.classList.remove("show");
    });
    elements.imageModal.addEventListener("click", (event) => {
        if (event.target === elements.imageModal) {
            elements.imageModal.classList.remove("show");
        }
    });
    elements.confirmImg.addEventListener("click", async () => {
        try {
            await addImageBlock();
        } catch (error) {
            window.alert(error.message || "Unable to add image.");
        }
    });

    window.addEventListener("scroll", scheduleProgressSave, { passive: true });

    if (!bookId) {
        showMessage("Missing book id.");
        return;
    }

    try {
        state.profile = await window.BookBase.requireProfile();
        if (!state.profile) {
            window.BookBase.redirectToPortal(window.BookBase.getPortal());
            return;
        }

        const [bookResult, progressResult] = await Promise.all([
            window.BookBase.request(`/api/books/${bookId}`),
            window.BookBase.request(`/api/reading-progress/${bookId}`).catch(() => ({ data: { progress: 0 } }))
        ]);

        state.book = bookResult.data;
        elements.bookTitle.textContent = state.book.title;
        elements.bookAuthor.textContent = `By ${state.book.author}`;
        renderBlocks();
        renderAdminTools();
        const progressValue = Number(progressResult.data.progress || 0);
        updateProgressUI(progressValue);
        if (progressValue > 0) {
            const scrollTarget = ((document.documentElement.scrollHeight - window.innerHeight) * progressValue) / 100;
            window.scrollTo({ top: scrollTarget, behavior: "auto" });
        }
    } catch (error) {
        showMessage(error.message || "Unable to load this book.");
    }
});
