async function loadHomeNotice() {
    try {
        return await fetchHomeNotice();
    } catch (error) {
        console.warn("Homepage notice API unavailable; using bundled data.", error);
    }
    const response = await fetch("data/patch-notes.json", { cache: "no-store" });
    if (!response.ok) return null;
    const { apps } = await response.json();
    const notices = apps.find(app => app.id === "notice")?.notes || [];
    return notices
        .filter(note => note.type?.toLowerCase() === "notice" && note.draft !== true && note.showOnHome === true)
        .sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
}

async function showHomeNotice() {
    const dialog = document.querySelector("#home-notice");
    try {
        const notice = await loadHomeNotice();
        if (!notice) return;

        const today = new Date().toDateString();
        const storageKey = `home-notice:${notice.date}:${notice.title}`;
        try {
            if (localStorage.getItem(storageKey) === today) return;
        } catch {
            // The notice still works when browser storage is unavailable.
        }

        dialog.querySelector("#home-notice-title").textContent = notice.title;
        const preview = dialog.querySelector("#home-notice-preview");
        const paragraphs = notice.body_text?.trim()
            ? notice.body_text.trim().split(/\r?\n\s*\r?\n/)
            : (notice.changes || [])
                .map(change => typeof change === "string" ? change : change.text)
                .filter(Boolean);
        const previewParagraphCount = 3;
        const excerpt = paragraphs.slice(0, previewParagraphCount).join("\n\n");
        const limit = 200;
        preview.textContent = excerpt.length > limit
            ? excerpt.slice(0, limit).trimEnd() + "…"
            : excerpt + (paragraphs.length > previewParagraphCount ? "…" : "");
        preview.hidden = !excerpt;
        if (excerpt) dialog.setAttribute("aria-describedby", preview.id);
        dialog.querySelector("#home-notice-link").hash = notice.id
            ? `notice-db-${notice.id}`
            : encodeURIComponent(`notice-${notice.date}`);
        dialog.addEventListener("close", () => {
            if (dialog.returnValue !== "today") return;
            try {
                localStorage.setItem(storageKey, today);
            } catch {
                // Closing the dialog remains available without storage.
            }
        });
        dialog.showModal();
    } catch (error) {
        console.error("Failed to load homepage notice.", error);
    }
}

showHomeNotice();
