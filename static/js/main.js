/**
 * MakeitDoc — Editorial Utility Studio
 * Client-side Controller:
 * 1. Theme (Light/Dark Persistence)
 * 2. Mobile Drawer Navigation
 * 3. Overview Search & Category Filtering
 * 4. Minimalist Processing Overlay
 * 5. Trust Proof Tooltip / Popover
 * 6. Universal Smart Drag & Drop Zone (Type Detection & Action Routing)
 * 7. Recent Tools & Popular Tools Tracker (localStorage)
 * 8. Staged File Bridge (seamless auto-load into target tool)
 */

document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // 1. THEME MANAGEMENT (LIGHT & DARK MODES)
    // ==========================================
    const themeToggle = document.getElementById("themeToggle");
    const themeLabel = document.getElementById("themeLabel");
    const themeColorMeta = document.getElementById("themeColorMeta");

    function applyTheme(theme) {
        document.documentElement.dataset.theme = theme;
        const isDark = theme === "dark";

        if (themeLabel) {
            themeLabel.textContent = isDark ? "Light" : "Dark";
        }
        if (themeToggle) {
            themeToggle.setAttribute(
                "aria-label",
                isDark ? "Switch to light mode" : "Switch to dark mode"
            );
        }
        if (themeColorMeta) {
            themeColorMeta.setAttribute(
                "content",
                isDark ? "#141A16" : "#F7F8F4"
            );
        }
    }

    let preferredTheme = "light";
    try {
        const stored = localStorage.getItem("makeitdoc-theme") || localStorage.getItem("toolnest-theme");
        if (stored === "light" || stored === "dark") {
            preferredTheme = stored;
        } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
            preferredTheme = "dark";
        }
    } catch (e) {
        // Storage restricted
    }

    applyTheme(preferredTheme);

    if (themeToggle) {
        themeToggle.addEventListener("click", () => {
            const current = document.documentElement.dataset.theme;
            const nextTheme = current === "dark" ? "light" : "dark";
            applyTheme(nextTheme);
            try {
                localStorage.setItem("makeitdoc-theme", nextTheme);
                localStorage.setItem("toolnest-theme", nextTheme);
            } catch (e) {}
        });
    }

    // ==========================================
    // 2. MOBILE DRAWER NAVIGATION
    // ==========================================
    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    const tabNavTools = document.getElementById("tabNavTools");
    const sidebarBackdrop = document.getElementById("sidebarBackdrop");

    function openSidebar() {
        if (!sidebar) return;
        sidebar.classList.add("is-open");
        if (sidebarBackdrop) sidebarBackdrop.classList.add("is-active");
        if (menuToggle) menuToggle.setAttribute("aria-expanded", "true");
        if (tabNavTools) tabNavTools.classList.add("active");
        document.body.style.overflow = "hidden";
    }

    function closeSidebar() {
        if (!sidebar) return;
        sidebar.classList.remove("is-open");
        if (sidebarBackdrop) sidebarBackdrop.classList.remove("is-active");
        if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
        if (tabNavTools) tabNavTools.classList.remove("active");
        document.body.style.overflow = "";
    }

    if (menuToggle) {
        menuToggle.addEventListener("click", () => {
            const isOpen = sidebar && sidebar.classList.contains("is-open");
            if (isOpen) closeSidebar();
            else openSidebar();
        });
    }

    if (tabNavTools) {
        tabNavTools.addEventListener("click", (e) => {
            e.preventDefault();
            const isOpen = sidebar && sidebar.classList.contains("is-open");
            if (isOpen) closeSidebar();
            else openSidebar();
        });
    }

    if (sidebarBackdrop) {
        sidebarBackdrop.addEventListener("click", closeSidebar);
    }

    if (sidebar) {
        sidebar.querySelectorAll(".nav-link").forEach(link => {
            link.addEventListener("click", () => {
                if (window.innerWidth <= 880) closeSidebar();
            });
        });
    }

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && sidebar && sidebar.classList.contains("is-open")) {
            closeSidebar();
        }
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 880 && sidebar && sidebar.classList.contains("is-open")) {
            closeSidebar();
        }
    });

    // ==========================================
    // 3. OVERVIEW SEARCH & CATEGORY FILTER TABS
    // ==========================================
    const searchInput = document.getElementById("toolSearch");
    const searchClearBtn = document.getElementById("searchClearBtn");
    const searchStatus = document.getElementById("searchStatus");
    const emptySearch = document.getElementById("emptySearch");
    const resetSearchBtn = document.getElementById("resetSearchBtn");
    const categoryTabs = document.querySelectorAll(".category-tab");
    const toolCards = [...document.querySelectorAll(".tool-card")];
    const toolSections = [...document.querySelectorAll(".tool-section")];

    let currentCategory = "all";

    function filterOverviewTools() {
        const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
        let visibleCount = 0;

        if (searchClearBtn) {
            searchClearBtn.style.display = query ? "block" : "none";
        }

        toolCards.forEach(card => {
            const cardCat = card.dataset.category || "";
            const matchesCat = currentCategory === "all" || cardCat === currentCategory;

            const searchableContent = (
                (card.innerText || "") + " " + (card.dataset.tool || "")
            ).toLowerCase();
            const matchesQuery = !query || searchableContent.includes(query);

            const isVisible = matchesCat && matchesQuery;
            card.hidden = !isVisible;
            if (isVisible) visibleCount++;
        });

        toolSections.forEach(section => {
            const sectionCat = section.dataset.category || "";
            const cardsInSection = section.querySelectorAll(".tool-card");
            const hasVisibleCard = [...cardsInSection].some(c => !c.hidden);
            const matchesCategory = currentCategory === "all" || sectionCat === currentCategory;
            section.hidden = !hasVisibleCard || !matchesCategory;
        });

        if (emptySearch) {
            emptySearch.hidden = visibleCount !== 0;
        }

        if (searchStatus) {
            if (query || currentCategory !== "all") {
                searchStatus.textContent = `${visibleCount} tool${visibleCount === 1 ? "" : "s"} found`;
            } else {
                searchStatus.textContent = "";
            }
        }
    }

    if (searchInput) {
        searchInput.addEventListener("input", filterOverviewTools);

        window.addEventListener("keydown", (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                searchInput.focus();
                searchInput.select();
            } else if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
                e.preventDefault();
                searchInput.focus();
            }
        });
    }

    if (searchClearBtn) {
        searchClearBtn.addEventListener("click", () => {
            if (searchInput) {
                searchInput.value = "";
                filterOverviewTools();
                searchInput.focus();
            }
        });
    }

    if (resetSearchBtn) {
        resetSearchBtn.addEventListener("click", () => {
            if (searchInput) searchInput.value = "";
            currentCategory = "all";
            categoryTabs.forEach(tab => tab.classList.toggle("active", tab.dataset.filter === "all"));
            filterOverviewTools();
            if (searchInput) searchInput.focus();
        });
    }

    categoryTabs.forEach(tab => {
        tab.addEventListener("click", function () {
            categoryTabs.forEach(t => {
                t.classList.remove("active");
                t.setAttribute("aria-selected", "false");
            });
            this.classList.add("active");
            this.setAttribute("aria-selected", "true");
            currentCategory = this.dataset.filter || "all";
            filterOverviewTools();
        });
    });

    // ==========================================
    // 4. TRUST PROOF TOOLTIP / POPOVER
    // ==========================================
    const trustBadgeTrigger = document.getElementById("trustBadgeTrigger");
    const trustTooltip = document.getElementById("trustTooltip");

    if (trustBadgeTrigger && trustTooltip) {
        // Click to toggle on mobile / touchscreen
        trustBadgeTrigger.addEventListener("click", (e) => {
            if (e.target.closest(".trust-popover")) return;
            const isOpen = trustTooltip.classList.contains("is-open");
            if (isOpen) {
                trustTooltip.classList.remove("is-open");
                trustBadgeTrigger.setAttribute("aria-expanded", "false");
            } else {
                trustTooltip.classList.add("is-open");
                trustBadgeTrigger.setAttribute("aria-expanded", "true");
            }
        });

        // Close on escape
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && trustTooltip.classList.contains("is-open")) {
                trustTooltip.classList.remove("is-open");
                trustBadgeTrigger.setAttribute("aria-expanded", "false");
            }
        });

        // Close on clicking outside
        document.addEventListener("click", (e) => {
            if (!trustBadgeTrigger.contains(e.target)) {
                trustTooltip.classList.remove("is-open");
                trustBadgeTrigger.setAttribute("aria-expanded", "false");
            }
        });
    }

    // ==========================================
    // 5. STAGED FILE STORAGE (IndexedDB BRIDGE)
    // Allows files dropped on the homepage to be seamlessly
    // forwarded and pre-populated into the destination tool page.
    // ==========================================
    const StagedStorage = {
        DB_NAME: "makeitdoc_staging_db",
        STORE_NAME: "staged_files",

        open() {
            return new Promise((resolve, reject) => {
                if (!window.indexedDB) {
                    reject(new Error("IndexedDB not supported"));
                    return;
                }
                const req = indexedDB.open(this.DB_NAME, 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(this.STORE_NAME)) {
                        db.createObjectStore(this.STORE_NAME, { keyPath: "id" });
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
        },

        async saveFile(file) {
            try {
                const db = await this.open();
                return new Promise((resolve, reject) => {
                    const tx = db.transaction(this.STORE_NAME, "readwrite");
                    const store = tx.objectStore(this.STORE_NAME);
                    store.put({
                        id: "active_staged_file",
                        file: file,
                        name: file.name,
                        type: file.type,
                        timestamp: Date.now()
                    });
                    tx.oncomplete = () => resolve(true);
                    tx.onerror = () => reject(tx.error);
                });
            } catch (err) {
                // Fallback to storing filename in sessionStorage
                try {
                    sessionStorage.setItem("makeitdoc_staged_name", file.name);
                } catch (e) {}
                return false;
            }
        },

        async retrieveFile() {
            try {
                const db = await this.open();
                return new Promise((resolve, reject) => {
                    const tx = db.transaction(this.STORE_NAME, "readwrite");
                    const store = tx.objectStore(this.STORE_NAME);
                    const req = store.get("active_staged_file");
                    req.onsuccess = () => {
                        const data = req.result;
                        if (data && Date.now() - data.timestamp < 120000) { // Valid for 2 mins
                            store.delete("active_staged_file");
                            resolve(data.file);
                        } else {
                            resolve(null);
                        }
                    };
                    req.onerror = () => reject(req.error);
                });
            } catch (err) {
                return null;
            }
        }
    };

    // Auto-populate target tool dropzone if a file was staged from the homepage
    (async function checkAndApplyStagedFile() {
        const file = await StagedStorage.retrieveFile();
        if (!file) return;

        // Find file input on current tool page
        const fileInput = document.querySelector('input[type="file"]:not(#universalFileInput)');
        if (!fileInput) return;

        try {
            const dt = new DataTransfer();
            dt.items.add(file);
            fileInput.files = dt.files;
            fileInput.dispatchEvent(new Event("change", { bubbles: true }));

            // Show confirmation toast
            const toast = document.createElement("div");
            toast.className = "staged-toast-pill";
            toast.innerHTML = `
                <span class="toast-check">✓</span>
                <span>Loaded <strong>${escapeHtml(file.name)}</strong> from homepage dropzone</span>
            `;
            document.body.appendChild(toast);
            setTimeout(() => toast.classList.add("is-visible"), 50);
            setTimeout(() => {
                toast.classList.remove("is-visible");
                setTimeout(() => toast.remove(), 250);
            }, 4000);
        } catch (e) {
            // Older browser without DataTransfer constructor
        }
    })();

    // ==========================================
    // 6. UNIVERSAL SMART DRAG & DROP ZONE
    // Detects file type on drop/upload & displays smart tool suggestions
    // ==========================================
    const smartDropzone = document.getElementById("smartDropzone");
    const universalFileInput = document.getElementById("universalFileInput");
    const browseTriggerBtn = document.getElementById("browseTriggerBtn");
    const dropzoneIdle = document.getElementById("dropzoneIdle");
    const dropzoneDetected = document.getElementById("dropzoneDetected");
    const detectedFileBadge = document.getElementById("detectedFileBadge");
    const detectedFileName = document.getElementById("detectedFileName");
    const detectedFileSize = document.getElementById("detectedFileSize");
    const clearDroppedFileBtn = document.getElementById("clearDroppedFileBtn");
    const suggestionsGrid = document.getElementById("suggestionsGrid");

    let currentDroppedFile = null;

    const TOOL_DEFINITIONS = {
        pdf: [
            {
                slug: "compress-pdf",
                name: "Compress PDF",
                desc: "Reduce file size while preserving text clarity",
                url: "/tools/compress-pdf/",
                iconClass: "icon-pdf-olive",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="m14 10 7-7"/><path d="m10 14-7 7"/></svg>`
            },
            {
                slug: "pdf-to-word",
                name: "PDF to Word",
                desc: "Extract text into an editable Word (.docx) document",
                url: "/tools/pdf-to-word/",
                iconClass: "chip-blue",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h14a2 2 0 0 0 2-2V7.5L14.5 2H6a2 2 0 0 0-2 2v4"/><polyline points="14 2 14 8 20 8"/><path d="M2 17h7"/><path d="m6 13 4 4-4 4"/></svg>`
            },
            {
                slug: "merge-pdf",
                name: "Merge PDF",
                desc: "Combine with other PDF documents into one file",
                url: "/tools/merge-pdf/",
                iconClass: "icon-pdf-emerald",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h10a2 2 0 0 1 2 2v2"/><path d="M8 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z"/><path d="M12 12v6"/><path d="m9 15 3 3 3-3"/></svg>`
            },
            {
                slug: "split-pdf",
                name: "Split PDF",
                desc: "Extract specific page ranges or burst into a zip",
                url: "/tools/split-pdf/",
                iconClass: "icon-pdf-teal",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="2" y1="13" x2="22" y2="13" stroke-dasharray="2 2"/></svg>`
            },
            {
                slug: "rotate-pdf",
                name: "Rotate PDF",
                desc: "Correct upside-down or sideways pages (90° / 180°)",
                url: "/tools/rotate-pdf/",
                iconClass: "icon-pdf-emerald",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21.5 2v6h-6"/><path d="M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>`
            },
            {
                slug: "protect-pdf",
                name: "Protect PDF",
                desc: "Encrypt with AES-256 military-grade password protection",
                url: "/tools/protect-pdf/",
                iconClass: "icon-pdf-slate",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="11" x="4" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1.5"/></svg>`
            }
        ],
        word: [
            {
                slug: "word-to-pdf",
                name: "Word to PDF",
                desc: "Convert Microsoft Word (.docx) to a clean, fixed-layout PDF",
                url: "/tools/word-to-pdf/",
                iconClass: "chip-blue",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>`
            }
        ],
        image: [
            {
                slug: "image-to-pdf",
                name: "Image to PDF",
                desc: "Convert and compile photos into a standardized PDF",
                url: "/tools/image-to-pdf/",
                iconClass: "chip-blue",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="13" height="13" x="3" y="3" rx="2"/><circle cx="7.5" cy="7.5" r="1.2"/><path d="M14 8h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-2"/></svg>`
            },
            {
                slug: "image-editor",
                name: "Image Editor",
                desc: "Crop, resize, rotate, enhance lighting, and add text",
                url: "/tools/image-editor/",
                iconClass: "chip-amber",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/><circle cx="12" cy="12" r="2"/></svg>`
            },
            {
                slug: "collage-maker",
                name: "Collage Maker",
                desc: "Compose photos into customizable grid collages",
                url: "/tools/collage-maker/",
                iconClass: "chip-amber",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 11h18"/><path d="M11 11v10"/></svg>`
            }
        ]
    };

    function formatBytes(bytes) {
        if (!bytes || bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
    }

    function escapeHtml(str) {
        return (str || "").replace(/[&<>"']/g, (m) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[m]));
    }

    function detectFileType(file) {
        const name = (file.name || "").toLowerCase();
        const type = (file.type || "").toLowerCase();

        if (name.endsWith(".pdf") || type === "application/pdf") {
            return "pdf";
        }
        if (name.endsWith(".docx") || name.endsWith(".doc") || type.includes("word") || type.includes("officedocument.wordprocessingml")) {
            return "word";
        }
        if (name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png") || name.endsWith(".webp") || type.startsWith("image/")) {
            return "image";
        }
        return "unknown";
    }

    function handleSelectedFile(file) {
        if (!file) return;
        currentDroppedFile = file;

        const category = detectFileType(file);

        if (dropzoneIdle) dropzoneIdle.hidden = true;
        if (dropzoneDetected) dropzoneDetected.hidden = false;

        if (detectedFileName) detectedFileName.textContent = file.name;
        if (detectedFileSize) detectedFileSize.textContent = formatBytes(file.size);

        if (detectedFileBadge) {
            detectedFileBadge.className = "detected-format-badge";
            if (category === "pdf") {
                detectedFileBadge.textContent = "PDF";
            } else if (category === "word") {
                detectedFileBadge.textContent = "DOCX";
                detectedFileBadge.classList.add("badge-word");
            } else if (category === "image") {
                detectedFileBadge.textContent = "IMAGE";
                detectedFileBadge.classList.add("badge-img");
            } else {
                detectedFileBadge.textContent = "FILE";
            }
        }

        renderSuggestions(category, file);
    }

    function renderSuggestions(category, file) {
        if (!suggestionsGrid) return;
        suggestionsGrid.innerHTML = "";

        const tools = TOOL_DEFINITIONS[category] || [
            {
                slug: "word-to-pdf",
                name: "Word to PDF",
                desc: "Convert document to fixed-layout PDF",
                url: "/tools/word-to-pdf/",
                iconClass: "chip-blue",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/></svg>`
            },
            {
                slug: "compress-pdf",
                name: "Compress PDF",
                desc: "Optimize file size for sharing",
                url: "/tools/compress-pdf/",
                iconClass: "icon-pdf-olive",
                iconSvg: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14h6v6"/><path d="M20 10h-6V4"/></svg>`
            }
        ];

        tools.forEach(tool => {
            const chip = document.createElement("a");
            chip.href = tool.url;
            chip.className = "suggestion-chip";
            chip.setAttribute("role", "button");
            chip.innerHTML = `
                <div class="chip-left">
                    <div class="chip-icon-box ${tool.iconClass}">
                        ${tool.iconSvg}
                    </div>
                    <div class="chip-texts">
                        <span class="chip-title">${escapeHtml(tool.name)}</span>
                        <span class="chip-desc">${escapeHtml(tool.desc)}</span>
                    </div>
                </div>
                <span class="chip-arrow" aria-hidden="true">→</span>
            `;

            chip.addEventListener("click", async (e) => {
                e.preventDefault();
                // Record to recently used
                trackToolVisit(tool.slug, tool.name, tool.url);
                // Stage file for target page
                if (currentDroppedFile) {
                    await StagedStorage.saveFile(currentDroppedFile);
                }
                window.location.href = tool.url;
            });

            suggestionsGrid.appendChild(chip);
        });
    }

    function resetSmartDropzone() {
        currentDroppedFile = null;
        if (universalFileInput) universalFileInput.value = "";
        if (dropzoneDetected) dropzoneDetected.hidden = true;
        if (dropzoneIdle) dropzoneIdle.hidden = false;
        if (suggestionsGrid) suggestionsGrid.innerHTML = "";
    }

    if (smartDropzone && universalFileInput) {
        // Drag over / leave effects
        ["dragenter", "dragover"].forEach(eventName => {
            smartDropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                smartDropzone.classList.add("is-dragover");
            }, false);
        });

        ["dragleave", "dragend"].forEach(eventName => {
            smartDropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                smartDropzone.classList.remove("is-dragover");
            }, false);
        });

        smartDropzone.addEventListener("drop", (e) => {
            e.preventDefault();
            e.stopPropagation();
            smartDropzone.classList.remove("is-dragover");

            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleSelectedFile(e.dataTransfer.files[0]);
            }
        }, false);

        universalFileInput.addEventListener("change", function () {
            if (this.files && this.files.length > 0) {
                handleSelectedFile(this.files[0]);
            }
        });

        if (browseTriggerBtn) {
            browseTriggerBtn.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                universalFileInput.click();
            });
        }

        if (clearDroppedFileBtn) {
            clearDroppedFileBtn.addEventListener("click", (e) => {
                e.preventDefault();
                resetSmartDropzone();
            });
        }
    }

    // ==========================================
    // 7. RECENT & POPULAR TOOLS TRACKER
    // Saves visited tools in localStorage; renders on homepage.
    // ==========================================
    const quickToolsTitle = document.getElementById("quickToolsTitle");
    const quickToolsPills = document.getElementById("quickToolsPills");
    const quickToolsClearBtn = document.getElementById("quickToolsClearBtn");

    const POPULAR_TOOLS = [
        { slug: "word-to-pdf", name: "Word to PDF", url: "/tools/word-to-pdf/", category: "conversion" },
        { slug: "compress-pdf", name: "Compress PDF", url: "/tools/compress-pdf/", category: "pdf" },
        { slug: "image-to-pdf", name: "Image to PDF", url: "/tools/image-to-pdf/", category: "conversion" },
        { slug: "quick-notes", name: "Quick Notes", url: "/tools/notes/", category: "creative" }
    ];

    function trackToolVisit(slug, name, url) {
        if (!slug || !name || !url) return;
        try {
            let recent = JSON.parse(localStorage.getItem("makeitdoc_recent_tools") || "[]");
            // Remove if already exists
            recent = recent.filter(item => item.slug !== slug);
            // Prepend to top
            recent.unshift({ slug, name, url, time: Date.now() });
            // Keep top 4
            recent = recent.slice(0, 4);
            localStorage.setItem("makeitdoc_recent_tools", JSON.stringify(recent));
        } catch (e) {}
    }

    // Hook clicks on all tool cards across dashboard and sidebar
    document.querySelectorAll(".tool-card, .sidebar-nav .nav-link").forEach(link => {
        link.addEventListener("click", function () {
            const slug = this.dataset.slug || (this.href ? this.href.split("/").filter(Boolean).pop() : "");
            const name = this.dataset.name || (this.querySelector(".tool-title") ? this.querySelector(".tool-title").textContent.trim() : "");
            if (slug && name && this.href) {
                trackToolVisit(slug, name, this.href);
            }
        });
    });

    // If current page is a specific tool page, track it automatically
    (function trackCurrentToolPage() {
        const path = window.location.pathname;
        if (path.includes("/tools/")) {
            const h1 = document.querySelector("h1");
            const slug = path.split("/").filter(Boolean).pop();
            const name = h1 ? h1.textContent.trim() : slug;
            if (slug && name) {
                trackToolVisit(slug, name, path);
            }
        }
    })();

    function renderQuickToolsStrip() {
        if (!quickToolsPills) return;

        let recent = [];
        try {
            recent = JSON.parse(localStorage.getItem("makeitdoc_recent_tools") || "[]");
        } catch (e) {}

        const hasRecent = Array.isArray(recent) && recent.length > 0;
        const displayList = hasRecent ? recent : POPULAR_TOOLS;

        if (quickToolsTitle) {
            quickToolsTitle.textContent = hasRecent ? "RECENTLY USED" : "POPULAR TOOLS";
        }

        if (quickToolsClearBtn) {
            quickToolsClearBtn.hidden = !hasRecent;
        }

        quickToolsPills.innerHTML = "";

        displayList.forEach(item => {
            const a = document.createElement("a");
            a.href = item.url;
            a.className = "quick-pill";
            a.innerHTML = `
                <span class="quick-pill-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                    </svg>
                </span>
                <span>${escapeHtml(item.name)}</span>
            `;
            a.addEventListener("click", () => {
                trackToolVisit(item.slug, item.name, item.url);
            });
            quickToolsPills.appendChild(a);
        });
    }

    if (quickToolsClearBtn) {
        quickToolsClearBtn.addEventListener("click", () => {
            try {
                localStorage.removeItem("makeitdoc_recent_tools");
            } catch (e) {}
            renderQuickToolsStrip();
        });
    }

    renderQuickToolsStrip();

    // ==========================================
    // 8. WORLD-CLASS STEPPER, PROGRESS LOADER & SUCCESS PIPELINE
    // ==========================================
    const loadingOverlay = document.getElementById("globalLoadingOverlay");
    const loadingTitle = document.getElementById("loadingTitle");
    const loadingSubtitle = document.getElementById("loadingSubtitle");
    const loadingProgressBar = document.getElementById("loadingProgressBar");
    const loadingProgressPercent = document.getElementById("loadingProgressPercent");
    const loadingProgressStatus = document.getElementById("loadingProgressStatus");
    const loadingStageText = document.getElementById("loadingStageText");
    const loadingCancelBtn = document.getElementById("loadingCancelBtn");

    let activeProgressTimer = null;
    let activeAbortController = null;

    // --- 8A. TOOL STEPPER (Upload -> Configure -> Process -> Download) ---
    function initToolStepper() {
        const toolWrap = document.querySelector(".tool-page-wrap, .image-pdf-page, .word-tool");
        if (!toolWrap) return;
        if (document.getElementById("toolStepper")) return;

        const stepper = document.createElement("nav");
        stepper.className = "tool-stepper";
        stepper.id = "toolStepper";
        stepper.setAttribute("aria-label", "Process steps");
        stepper.innerHTML = `
            <div class="step-item active" data-step="1">
                <div class="step-badge">
                    <span class="step-num">1</span>
                    <span class="step-check" aria-hidden="true">✓</span>
                </div>
                <span class="step-label">Upload</span>
            </div>
            <div class="step-line" data-line="1"></div>
            <div class="step-item" data-step="2">
                <div class="step-badge">
                    <span class="step-num">2</span>
                    <span class="step-check" aria-hidden="true">✓</span>
                </div>
                <span class="step-label">Configure</span>
            </div>
            <div class="step-line" data-line="2"></div>
            <div class="step-item" data-step="3">
                <div class="step-badge">
                    <span class="step-num">3</span>
                    <span class="step-check" aria-hidden="true">✓</span>
                </div>
                <span class="step-label">Process</span>
            </div>
            <div class="step-line" data-line="3"></div>
            <div class="step-item" data-step="4">
                <div class="step-badge">
                    <span class="step-num">4</span>
                    <span class="step-check" aria-hidden="true">✓</span>
                </div>
                <span class="step-label">Download</span>
            </div>
        `;

        const header = toolWrap.querySelector(".tool-page-header");
        if (header && header.nextSibling) {
            toolWrap.insertBefore(stepper, header.nextSibling);
        } else {
            toolWrap.prepend(stepper);
        }
    }

    window.setMakeitDocStep = function (currentStep) {
        const stepper = document.getElementById("toolStepper");
        if (!stepper) return;

        for (let i = 1; i <= 4; i++) {
            const item = stepper.querySelector(`[data-step="${i}"]`);
            const line = stepper.querySelector(`[data-line="${i}"]`);

            if (item) {
                item.classList.remove("active", "completed");
                if (i < currentStep) {
                    item.classList.add("completed");
                } else if (i === currentStep) {
                    item.classList.add("active");
                }
            }
            if (line) {
                line.classList.toggle("completed", i < currentStep);
            }
        }
    };

    initToolStepper();

    // Listen to file inputs across tool pages to automatically advance Step 1 -> Step 2
    const toolFileInputs = document.querySelectorAll("input[type='file']");
    toolFileInputs.forEach(input => {
        input.addEventListener("change", function () {
            if (this.files && this.files.length > 0) {
                window.setMakeitDocStep(2);
            } else {
                window.setMakeitDocStep(1);
            }
        });
    });

    // --- 8B. WORLD-CLASS LASER SCANNER & REAL PROGRESS LOADER ---
    window.showMakeitDocLoader = function (title, subtitle, onCancel) {
        if (!loadingOverlay) return;

        if (loadingTitle && title) loadingTitle.textContent = title;
        if (loadingSubtitle && subtitle) loadingSubtitle.textContent = subtitle;

        let currentProgress = 8;
        if (loadingProgressBar) loadingProgressBar.style.width = "8%";
        if (loadingProgressPercent) loadingProgressPercent.textContent = "8%";
        if (loadingStageText) loadingStageText.textContent = "Uploading document stream...";
        if (loadingProgressStatus) loadingProgressStatus.textContent = "Encrypted session";

        if (activeProgressTimer) clearInterval(activeProgressTimer);

        const stages = [
            { threshold: 28, text: "Uploading document stream...", status: "Transferring" },
            { threshold: 55, text: "Analyzing document layout & fonts...", status: "Processing" },
            { threshold: 82, text: "Applying transformations & stream compression...", status: "Optimizing" },
            { threshold: 96, text: "Finalizing and packaging document...", status: "Packaging" }
        ];

        // Smooth progress animation that keeps running continuously until completion!
        activeProgressTimer = setInterval(() => {
            if (currentProgress < 95) {
                const step = currentProgress < 30 ? 3 : (currentProgress < 75 ? 2 : 1);
                currentProgress += step;
                if (loadingProgressBar) loadingProgressBar.style.width = `${currentProgress}%`;
                if (loadingProgressPercent) loadingProgressPercent.textContent = `${currentProgress}%`;

                const matchedStage = stages.find(s => currentProgress <= s.threshold) || stages[stages.length - 1];
                if (loadingStageText) loadingStageText.textContent = matchedStage.text;
                if (loadingProgressStatus) loadingProgressStatus.textContent = matchedStage.status;
            }
        }, 160);

        if (loadingCancelBtn) {
            loadingCancelBtn.onclick = function () {
                if (onCancel) onCancel();
                window.hideMakeitDocLoader();
                window.setMakeitDocStep(2);
            };
        }

        loadingOverlay.classList.add("is-active");
    };

    window.completeMakeitDocLoader = function () {
        if (activeProgressTimer) {
            clearInterval(activeProgressTimer);
            activeProgressTimer = null;
        }

        if (loadingProgressBar) loadingProgressBar.style.width = "100%";
        if (loadingProgressPercent) loadingProgressPercent.textContent = "100%";
        if (loadingStageText) loadingStageText.textContent = "Complete! Ready to download";
        if (loadingProgressStatus) loadingProgressStatus.textContent = "Done";

        setTimeout(() => {
            window.hideMakeitDocLoader();
        }, 360);
    };

    window.hideMakeitDocLoader = function () {
        if (activeProgressTimer) {
            clearInterval(activeProgressTimer);
            activeProgressTimer = null;
        }
        if (loadingOverlay) loadingOverlay.classList.remove("is-active");
    };

    // --- 8C. PDF THUMBNAIL GENERATOR (Page 1 Canvas Preview) ---
    window.renderPdfThumbnail = async function (file, canvasElement, targetWidth = 80) {
        if (!window.pdfjsLib || !canvasElement) return null;
        try {
            const buffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
            const page = await pdf.getPage(1);
            const viewport = page.getViewport({ scale: 1 });
            const scale = targetWidth / viewport.width;
            const scaledViewport = page.getViewport({ scale });

            canvasElement.width = scaledViewport.width;
            canvasElement.height = scaledViewport.height;

            const ctx = canvasElement.getContext("2d");
            await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise;
            canvasElement.style.display = "block";
            return pdf.numPages;
        } catch (err) {
            return null;
        }
    };

    // --- 8D. ASYNCHRONOUS FORM SUBMISSION & SUCCESS STATE PIPELINE ---
    function formatFileSize(bytes) {
        if (!bytes || bytes <= 0) return "0 KB";
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
        return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    function renderToolSuccessPanel(form, blob, filename, originalTotalSize, isCompress = false) {
        const mainPanel = form.closest(".tool-main-panel");
        if (!mainPanel) return;

        // Hide the form during success view
        form.style.display = "none";

        // Remove any prior success panels
        const existingPanel = mainPanel.querySelector(".tool-success-panel");
        if (existingPanel) existingPanel.remove();

        const successPanel = document.createElement("div");
        successPanel.className = "tool-success-panel";

        const blobUrl = URL.createObjectURL(blob);
        const newSize = blob.size;
        let savingsPercent = 0;
        if (originalTotalSize > 0 && newSize < originalTotalSize) {
            savingsPercent = Math.round((1 - (newSize / originalTotalSize)) * 100);
        }

        let metricsHtml = "";
        if (isCompress && savingsPercent > 0) {
            metricsHtml = `
                <div class="before-after-metrics">
                    <div class="metric-col">
                        <span class="metric-label">ORIGINAL SIZE</span>
                        <strong class="metric-val">${formatFileSize(originalTotalSize)}</strong>
                    </div>
                    <div class="metric-arrow">→</div>
                    <div class="metric-col highlight">
                        <span class="metric-label">NEW SIZE</span>
                        <strong class="metric-val">${formatFileSize(newSize)}</strong>
                    </div>
                    <div class="metric-savings-badge">-${savingsPercent}% SAVED</div>
                </div>
            `;
        } else {
            metricsHtml = `
                <div class="before-after-metrics">
                    <div class="metric-col">
                        <span class="metric-label">PROCESSED FILE</span>
                        <strong class="metric-val">${escapeHtml(filename)}</strong>
                    </div>
                    <div class="metric-col highlight">
                        <span class="metric-label">FILE SIZE</span>
                        <strong class="metric-val">${formatFileSize(newSize)}</strong>
                    </div>
                </div>
            `;
        }

        successPanel.innerHTML = `
            <div class="success-check-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            </div>
            <h2>Processing Complete!</h2>
            <p class="success-desc">Your document was processed successfully with zero server retention.</p>

            ${metricsHtml}

            <div class="success-action-buttons">
                <a href="${blobUrl}" download="${escapeHtml(filename)}" class="btn-download-primary" id="successDownloadBtn">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span>Download File Again</span>
                </a>
                <button type="button" class="btn-reset-secondary" id="successResetBtn">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                    </svg>
                    <span>Process Another File</span>
                </button>
            </div>

            <div class="workflow-send-strip">
                <span class="workflow-label">SEND TO ANOTHER TOOL:</span>
                <button type="button" class="workflow-chip" data-target-url="/tools/compress-pdf/">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 14h6v6"/><path d="M20 10h-6V4"/></svg>
                    <span>Compress PDF</span>
                </button>
                <button type="button" class="workflow-chip" data-target-url="/tools/merge-pdf/">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/></svg>
                    <span>Merge with another</span>
                </button>
                <button type="button" class="workflow-chip" data-target-url="/tools/protect-pdf/">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    <span>Protect with Password</span>
                </button>
                <button type="button" class="workflow-chip" data-target-url="/tools/split-pdf/">
                    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><line x1="16" y1="3" x2="16" y2="21"/><line x1="8" y1="3" x2="8" y2="21"/></svg>
                    <span>Split Pages</span>
                </button>
            </div>
        `;

        mainPanel.insertBefore(successPanel, mainPanel.firstChild);

        // Bind Reset Button
        const resetBtn = successPanel.querySelector("#successResetBtn");
        if (resetBtn) {
            resetBtn.addEventListener("click", () => {
                successPanel.remove();
                form.reset();
                form.style.display = "";
                window.setMakeitDocStep(1);

                // Reset file names and buttons
                const fileNameDisplay = form.querySelector(".word-file-name, #fileName");
                if (fileNameDisplay) fileNameDisplay.textContent = "No file selected";
                const submitBtn = form.querySelector("button[type='submit'], input[type='submit']");
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = submitBtn.dataset.originalText || submitBtn.textContent;
                }
                const fileItems = document.getElementById("fileItems");
                if (fileItems) fileItems.innerHTML = "";
                const fileList = document.getElementById("fileList");
                if (fileList) fileList.classList.remove("visible");
            });
        }

        // Bind Workflow Send to Another Tool Chips
        const workflowChips = successPanel.querySelectorAll(".workflow-chip");
        workflowChips.forEach(chip => {
            chip.addEventListener("click", async () => {
                const targetUrl = chip.dataset.targetUrl;
                if (!targetUrl) return;

                // Bridge this generated file into sessionStorage
                try {
                    const reader = new FileReader();
                    reader.onload = function () {
                        try {
                            sessionStorage.setItem("makeitdoc_staged_file", reader.result);
                            sessionStorage.setItem("makeitdoc_staged_name", filename);
                            window.location.href = targetUrl;
                        } catch (e) {
                            window.location.href = targetUrl;
                        }
                    };
                    reader.readAsDataURL(blob);
                } catch (e) {
                    window.location.href = targetUrl;
                }
            });
        });
    }

    // Intercept tool form submissions for seamless AJAX execution
    const allToolForms = document.querySelectorAll("form");
    allToolForms.forEach(form => {
        if (form.id === "notesForm" || form.id === "searchForm" || form.getAttribute("action")?.includes("admin")) return;

        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            const submitBtn = this.querySelector("button[type='submit'], input[type='submit']");
            if (submitBtn) {
                submitBtn.dataset.originalText = submitBtn.textContent;
                submitBtn.disabled = true;
            }

            // Calculate initial file sizes for before/after comparison
            let originalTotalSize = 0;
            const fileInputs = form.querySelectorAll("input[type='file']");
            fileInputs.forEach(fi => {
                if (fi.files) {
                    Array.from(fi.files).forEach(f => { originalTotalSize += f.size; });
                }
            });

            // Set stepper to Step 3: Process
            window.setMakeitDocStep(3);

            let actionTitle = "Processing Document...";
            const h1 = document.querySelector("h1");
            if (h1) actionTitle = `${h1.textContent.trim()} in progress...`;

            activeAbortController = new AbortController();

            window.showMakeitDocLoader(
                actionTitle,
                "MakeitDoc is securely processing your file entirely in memory.",
                () => {
                    if (activeAbortController) activeAbortController.abort();
                    if (submitBtn) submitBtn.disabled = false;
                }
            );

            try {
                const formData = new FormData(form);
                const response = await fetch(form.action || window.location.href, {
                    method: "POST",
                    body: formData,
                    signal: activeAbortController.signal,
                });

                const contentType = response.headers.get("content-type") || "";

                if (response.ok && (
                    contentType.includes("application/pdf") ||
                    contentType.includes("application/zip") ||
                    contentType.includes("application/vnd.openxmlformats") ||
                    contentType.includes("application/octet-stream")
                )) {
                    // Extract filename from Content-Disposition header
                    let filename = "MakeitDoc-document.pdf";
                    const disposition = response.headers.get("content-disposition");
                    if (disposition && disposition.includes("filename=")) {
                        const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
                        if (match && match[1]) filename = decodeURIComponent(match[1].trim());
                    }

                    const blob = await response.blob();

                    // Advance Stepper to Step 4: Download
                    window.setMakeitDocStep(4);
                    window.completeMakeitDocLoader();

                    // Auto-trigger browser download
                    const dlUrl = URL.createObjectURL(blob);
                    const tempLink = document.createElement("a");
                    tempLink.href = dlUrl;
                    tempLink.download = filename;
                    document.body.appendChild(tempLink);
                    tempLink.click();
                    setTimeout(() => tempLink.remove(), 1000);

                    // Check if current page is compress PDF
                    const isCompress = window.location.pathname.includes("compress-pdf");

                    // Render prominent Success Panel with Before/After metrics
                    renderToolSuccessPanel(form, blob, filename, originalTotalSize, isCompress);

                } else {
                    // Response is HTML (e.g. form error or validation failure)
                    const htmlText = await response.text();
                    window.hideMakeitDocLoader();
                    window.setMakeitDocStep(2);

                    if (submitBtn) submitBtn.disabled = false;

                    // Extract error message from response
                    const parser = new DOMParser();
                    const doc = parser.parseFromString(htmlText, "text/html");
                    const errorEl = doc.querySelector(".word-error, #clientError, [role='alert']");
                    const errorMsg = errorEl ? errorEl.textContent.trim().replace(/^!/, '').trim() : "Unable to process document. Please check your file and settings.";

                    const clientError = document.getElementById("clientError") || form.querySelector(".word-error");
                    if (clientError) {
                        clientError.innerHTML = `<span class="error-symbol">!</span><span>${escapeHtml(errorMsg)}</span>`;
                        clientError.style.display = "flex";
                        clientError.scrollIntoView({ behavior: "smooth", block: "center" });
                    }
                }

            } catch (err) {
                if (err.name === "AbortError") {
                    window.hideMakeitDocLoader();
                    window.setMakeitDocStep(2);
                } else {
                    window.hideMakeitDocLoader();
                    window.setMakeitDocStep(2);
                    const clientError = document.getElementById("clientError") || form.querySelector(".word-error");
                    if (clientError) {
                        clientError.innerHTML = `<span class="error-symbol">!</span><span>Network error while processing file. Please check your internet connection and try again.</span>`;
                        clientError.style.display = "flex";
                    }
                }
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    });

    // ==========================================
    // 9. MOBILE SEARCH MODAL & TOUCH TRIGGER
    // ==========================================
    const searchTouchTrigger = document.getElementById("searchTouchTrigger");
    if (searchTouchTrigger && searchInput) {
        searchTouchTrigger.addEventListener("click", () => {
            searchInput.focus();
            searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    }

    const tabNavSearch = document.getElementById("tabNavSearch");
    const mobileSearchModal = document.getElementById("mobileSearchModal");
    const mobileSearchBackdrop = document.getElementById("mobileSearchBackdrop");
    const mobileSearchInput = document.getElementById("mobileSearchInput");
    const mobileSearchCancel = document.getElementById("mobileSearchCancel");
    const mobileSearchClear = document.getElementById("mobileSearchClear");
    const mobileSearchResults = document.getElementById("mobileSearchResults");

    const ALL_STUDIO_TOOLS = [
        { name: "Merge PDF", slug: "merge-pdf", desc: "Combine multiple PDF documents in custom order", url: "/tools/merge-pdf/", category: "PDF Suite" },
        { name: "Compress PDF", slug: "compress-pdf", desc: "Reduce PDF file size while preserving text clarity", url: "/tools/compress-pdf/", category: "PDF Suite" },
        { name: "Split PDF", slug: "split-pdf", desc: "Extract specific page ranges or burst into a zip", url: "/tools/split-pdf/", category: "PDF Suite" },
        { name: "Rotate PDF", slug: "rotate-pdf", desc: "Permanently rotate pages 90° or 180° clockwise", url: "/tools/rotate-pdf/", category: "PDF Suite" },
        { name: "Protect PDF", slug: "protect-pdf", desc: "Encrypt PDF with AES-256 password protection", url: "/tools/protect-pdf/", category: "PDF Suite" },
        { name: "Word to PDF", slug: "word-to-pdf", desc: "Convert Word (.docx) to standardized PDF", url: "/tools/word-to-pdf/", category: "Conversions" },
        { name: "PDF to Word", slug: "pdf-to-word", desc: "Extract PDF pages into editable Word document", url: "/tools/pdf-to-word/", category: "Conversions" },
        { name: "Image to PDF", slug: "image-to-pdf", desc: "Combine photos or camera scans into a PDF", url: "/tools/image-to-pdf/", category: "Conversions" },
        { name: "Quick Notes", slug: "quick-notes", desc: "Scratchpad whiteboard with canvas sketches & export", url: "/tools/notes/", category: "Creative Studio" },
        { name: "Image Editor", slug: "image-editor", desc: "Crop, resize, rotate, filter, and annotate images", url: "/tools/image-editor/", category: "Creative Studio" },
        { name: "Collage Maker", slug: "collage-maker", desc: "Compose photos into customizable grid collages", url: "/tools/collage-maker/", category: "Creative Studio" }
    ];

    function openMobileSearch() {
        if (!mobileSearchModal) return;
        mobileSearchModal.classList.add("is-active");
        document.body.style.overflow = "hidden";
        renderMobileSearchResults(mobileSearchInput ? mobileSearchInput.value : "");
        if (mobileSearchInput) {
            setTimeout(() => mobileSearchInput.focus(), 100);
        }
    }

    function closeMobileSearch() {
        if (!mobileSearchModal) return;
        mobileSearchModal.classList.remove("is-active");
        document.body.style.overflow = "";
    }

    function renderMobileSearchResults(query) {
        if (!mobileSearchResults) return;
        const q = (query || "").trim().toLowerCase();
        const matched = q
            ? ALL_STUDIO_TOOLS.filter(t => t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || t.category.toLowerCase().includes(q))
            : ALL_STUDIO_TOOLS;

        if (matched.length === 0) {
            mobileSearchResults.innerHTML = `
                <div class="mobile-search-empty">
                    <p>No tools found matching "${escapeHtml(query)}".</p>
                </div>
            `;
            return;
        }

        mobileSearchResults.innerHTML = matched.map(tool => `
            <a href="${tool.url}" class="mobile-search-item">
                <div class="search-item-info">
                    <span class="search-item-name">${escapeHtml(tool.name)}</span>
                    <span class="search-item-desc">${escapeHtml(tool.desc)}</span>
                </div>
                <span class="search-item-badge">${escapeHtml(tool.category)}</span>
            </a>
        `).join("");
    }

    if (tabNavSearch) {
        tabNavSearch.addEventListener("click", () => {
            if (searchInput && window.location.pathname === "/") {
                searchInput.focus();
                searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
            } else {
                openMobileSearch();
            }
        });
    }

    if (mobileSearchInput) {
        mobileSearchInput.addEventListener("input", (e) => {
            renderMobileSearchResults(e.target.value);
        });
    }

    if (mobileSearchClear && mobileSearchInput) {
        mobileSearchClear.addEventListener("click", () => {
            mobileSearchInput.value = "";
            renderMobileSearchResults("");
            mobileSearchInput.focus();
        });
    }

    if (mobileSearchCancel) {
        mobileSearchCancel.addEventListener("click", closeMobileSearch);
    }

    if (mobileSearchBackdrop) {
        mobileSearchBackdrop.addEventListener("click", closeMobileSearch);
    }

    // ==========================================
    // 10. PWA SERVICE WORKER REGISTRATION
    // ==========================================
    if ("serviceWorker" in navigator) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("/sw.js")
                .then((registration) => {
                    // Registered successfully
                })
                .catch((error) => {
                    console.warn("ServiceWorker registration failed:", error);
                });
        });
    }

});
