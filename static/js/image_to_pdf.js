
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("imagePdfForm");
    if (!form) return;

    const input = document.getElementById("imageInput");
    const dropZone = document.getElementById("uploadZone");
    const grid = document.getElementById("imageGrid");
    const emptyState = document.getElementById("emptyImages");
    const countLabel = document.getElementById("imageCount");
    const convertButton = document.getElementById("convertButton");
    const buttonText = document.getElementById("convertButtonText");
    const status = document.getElementById("conversionStatus");

    const MAX_FILES = 20;
    const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB per image (supports high-res mobile cameras)
    const MAX_TOTAL_SIZE = 80 * 1024 * 1024; // 80 MB total
    const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/mpo"];

    let selectedFiles = [];
    let previewUrls = [];
    let draggedImageIndex = null;
    let undoToastTimer = null;

    function showImageUndoToast(name, onUndo) {
        let toast = document.getElementById("imageUndoToast");
        if (!toast) {
            toast = document.createElement("div");
            toast.className = "undo-toast";
            toast.id = "imageUndoToast";
            document.body.appendChild(toast);
        }
        const safeName = document.createElement("div");
        safeName.textContent = name;
        toast.innerHTML = `
            <span>Removed "<strong>${safeName.innerHTML}</strong>"</span>
            <button type="button" class="btn-undo-action" id="imageUndoActionBtn">Undo ↺</button>
        `;
        toast.classList.add("is-visible");

        if (undoToastTimer) clearTimeout(undoToastTimer);

        const undoBtn = toast.querySelector("#imageUndoActionBtn");
        if (undoBtn) {
            undoBtn.onclick = function () {
                onUndo();
                toast.classList.remove("is-visible");
            };
        }

        undoToastTimer = setTimeout(() => {
            toast.classList.remove("is-visible");
        }, 5000);
    }

    function setStatus(message, isError = false) {
        status.textContent = message;
        status.classList.toggle("status-error", isError);
    }

    function releasePreviews() {
        previewUrls.forEach((url) => URL.revokeObjectURL(url));
        previewUrls = [];
    }

    function validateFiles(files) {
        if (files.length > MAX_FILES) {
            return `Choose no more than ${MAX_FILES} images.`;
        }

        let totalSize = 0;

        for (const file of files) {
            const isImage = file.type.startsWith("image/") || ALLOWED_TYPES.includes(file.type) || /\.(jpe?g|png|webp|heic|heif|mpo)$/i.test(file.name);
            if (!isImage) {
                return `${file.name}: select a JPG, PNG, WEBP, or HEIC image.`;
            }

            if (file.size === 0) {
                return `${file.name} is empty.`;
            }

            if (file.size > MAX_FILE_SIZE) {
                return `${file.name} exceeds the 20 MB limit.`;
            }

            totalSize += file.size;
        }

        if (totalSize > MAX_TOTAL_SIZE) {
            return "Your images must total 80 MB or less.";
        }

        return "";
    }

    function syncInputFiles() {
        try {
            const transfer = new DataTransfer();
            selectedFiles.forEach((file) => transfer.items.add(file));
            input.files = transfer.files;
        } catch (err) {
            console.warn("DataTransfer sync fallback:", err);
        }
    }

    function renderImages() {
        releasePreviews();
        grid.replaceChildren();

        selectedFiles.forEach((file, index) => {
            const url = URL.createObjectURL(file);
            previewUrls.push(url);

            const card = document.createElement("article");
            card.className = "image-preview-card";
            card.draggable = true;
            card.dataset.index = index;

            // Large Touch Drag Handle
            const dragHandle = document.createElement("div");
            dragHandle.className = "drag-handle-touch";
            dragHandle.title = "Drag to reorder";
            dragHandle.setAttribute("aria-label", "Drag to reorder");
            dragHandle.textContent = "⋮⋮";

            const image = document.createElement("img");
            image.src = url;
            image.alt = `Preview of ${file.name}`;

            const details = document.createElement("div");
            details.className = "image-preview-details";

            const name = document.createElement("span");
            name.className = "image-preview-name";
            name.textContent = file.name;
            name.title = file.name;

            const size = document.createElement("span");
            size.className = "image-preview-size";
            size.textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB`;

            details.append(name, size);

            const controls = document.createElement("div");
            controls.className = "image-preview-controls";

            const moveUp = document.createElement("button");
            moveUp.type = "button";
            moveUp.textContent = "↑";
            moveUp.title = "Move image up";
            moveUp.setAttribute("aria-label", `Move ${file.name} up`);
            moveUp.disabled = index === 0;
            moveUp.addEventListener("click", () => moveImage(index, -1));

            const moveDown = document.createElement("button");
            moveDown.type = "button";
            moveDown.textContent = "↓";
            moveDown.title = "Move image down";
            moveDown.setAttribute("aria-label", `Move ${file.name} down`);
            moveDown.disabled = index === selectedFiles.length - 1;
            moveDown.addEventListener("click", () => moveImage(index, 1));

            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "×";
            remove.title = "Remove image";
            remove.setAttribute("aria-label", `Remove ${file.name}`);
            remove.classList.add("remove-image-button");
            remove.addEventListener("click", () => removeImage(index));

            controls.append(moveUp, moveDown, remove);
            card.append(dragHandle, image, details, controls);

            // Drag and drop reordering
            card.addEventListener("dragstart", () => {
                draggedImageIndex = index;
                card.classList.add("dragging");
            });

            card.addEventListener("dragover", (e) => {
                e.preventDefault();
                card.classList.add("drag-over");
            });

            card.addEventListener("dragleave", () => {
                card.classList.remove("drag-over");
            });

            card.addEventListener("drop", (e) => {
                e.preventDefault();
                card.classList.remove("drag-over");
                if (draggedImageIndex === null || draggedImageIndex === index) return;
                const moved = selectedFiles.splice(draggedImageIndex, 1)[0];
                selectedFiles.splice(index, 0, moved);
                renderImages();
                setStatus("Image sequence reordered.");
            });

            card.addEventListener("dragend", () => {
                draggedImageIndex = null;
                renderImages();
            });

            grid.append(card);
        });

        const count = selectedFiles.length;
        countLabel.textContent = `${count} ${count === 1 ? "image" : "images"}`;
        emptyState.hidden = count !== 0;
        grid.hidden = count === 0;
        convertButton.disabled = count === 0;

        if (window.setMakeitDocStep) {
            window.setMakeitDocStep(count > 0 ? 2 : 1);
        }

        syncInputFiles();
    }

    function addFiles(files) {
        const combined = [...selectedFiles, ...files];

        if (combined.length > MAX_FILES) {
            setStatus(`You can select up to ${MAX_FILES} images.`, true);
            return;
        }

        const error = validateFiles(combined);

        if (error) {
            setStatus(error, true);
            return;
        }

        selectedFiles = combined;
        renderImages();
        setStatus(`${selectedFiles.length} image(s) ready for conversion.`);
    }

    function removeImage(index) {
        const removed = selectedFiles[index];
        selectedFiles.splice(index, 1);
        renderImages();
        setStatus("Image removed.");
        if (removed) {
            showImageUndoToast(removed.name, () => {
                selectedFiles.splice(index, 0, removed);
                renderImages();
                setStatus("Image restored.");
            });
        }
    }

    function moveImage(index, direction) {
        const newIndex = index + direction;

        if (newIndex < 0 || newIndex >= selectedFiles.length) return;

        [selectedFiles[index], selectedFiles[newIndex]] =
            [selectedFiles[newIndex], selectedFiles[index]];

        renderImages();
        setStatus("Image order updated.");
    }

    input.addEventListener("click", () => {
        input.value = "";
    });

    input.addEventListener("change", () => {
        if (input.files && input.files.length > 0) {
            addFiles([...input.files]);
        }
    });

    const cameraInput = document.getElementById("cameraInput");
    if (cameraInput) {
        cameraInput.addEventListener("click", () => {
            cameraInput.value = "";
        });

        cameraInput.addEventListener("change", () => {
            if (cameraInput.files && cameraInput.files.length > 0) {
                addFiles([...cameraInput.files]);
                cameraInput.value = "";
            }
        });
    }

    ["dragenter", "dragover"].forEach((eventName) => {
        dropZone.addEventListener(eventName, (event) => {
            event.preventDefault();
            dropZone.classList.add("is-dragging");
        });
    });

    ["dragleave", "drop"].forEach((eventName) => {
        dropZone.addEventListener(eventName, (event) => {
            event.preventDefault();
            dropZone.classList.remove("is-dragging");
        });
    });

    dropZone.addEventListener("drop", (event) => {
        addFiles([...event.dataTransfer.files]);
    });

    form.addEventListener("submit", (event) => {
        syncInputFiles();

        const error = validateFiles(selectedFiles);

        if (selectedFiles.length === 0 || error) {
            event.preventDefault();
            setStatus(error || "Select at least one image.", true);
            return;
        }

        setTimeout(() => {
            convertButton.disabled = true;
            buttonText.textContent = "Generating PDF...";
        }, 50);
        setStatus("Uploading images and generating your PDF...");
    });

    window.addEventListener("pagehide", releasePreviews);

    renderImages();
});
