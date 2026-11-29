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
    // 8. MINIMALIST PROCESSING OVERLAY & INLINE SPINNERS
    // ==========================================
    const loadingOverlay = document.getElementById("globalLoadingOverlay");
    const loadingTitle = document.getElementById("loadingTitle");
    const loadingSubtitle = document.getElementById("loadingSubtitle");

    window.showMakeitDocLoader = function (title, subtitle) {
        if (!loadingOverlay) return;
        if (loadingTitle && title) loadingTitle.textContent = title;
        if (loadingSubtitle && subtitle) loadingSubtitle.textContent = subtitle;
        loadingOverlay.classList.add("is-active");
    };

    window.hideMakeitDocLoader = function () {
        if (!loadingOverlay) return;
        loadingOverlay.classList.remove("is-active");
    };

    if (loadingOverlay) {
        loadingOverlay.addEventListener("click", (e) => {
            if (e.target === loadingOverlay) {
                window.hideMakeitDocLoader();
            }
        });
    }

    // Auto-hook tool form submissions
    const forms = document.querySelectorAll("form");
    forms.forEach(form => {
        if (form.id === "notesForm") return;

        form.addEventListener("submit", function () {
            const submitBtn = this.querySelector("button[type='submit'], input[type='submit']");
            if (submitBtn) {
                if (!submitBtn.querySelector(".btn-spinner")) {
                    const sp = document.createElement("span");
                    sp.className = "btn-spinner";
                    sp.setAttribute("aria-hidden", "true");
                    submitBtn.prepend(sp);
                }
                // Delay disabling slightly so browser form dispatching is not interrupted on mobile
                setTimeout(() => {
                    if (submitBtn) submitBtn.disabled = true;
                }, 50);
            }

            let actionText = "Processing Document...";
            const h1 = document.querySelector("h1");
            if (h1) {
                actionText = `${h1.textContent.trim()} in progress...`;
            }

            window.showMakeitDocLoader(
                actionText,
                "MakeitDoc is securely processing your document."
            );

            // Safety timeout to reset buttons if download initiates without full reload
            setTimeout(() => {
                window.hideMakeitDocLoader();
                if (submitBtn) {
                    submitBtn.disabled = false;
                    const sp = submitBtn.querySelector(".btn-spinner");
                    if (sp) sp.remove();
                }
            }, 6000);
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
