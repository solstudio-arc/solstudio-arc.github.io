async function showHomeNotice() {
    const dialog = document.querySelector("#home-notice");
    try {
        const response = await fetch("data/patch-notes.json", { cache: "no-store" });
        if (!response.ok) return;

        const { apps } = await response.json();
        const notices = apps.find(app => app.id === "notice")?.notes || [];
        const notice = notices
            .filter(note => note.type?.toLowerCase() === "notice" && note.draft !== true && note.showOnHome === true)
            .sort((a, b) => b.date.localeCompare(a.date))[0];
        if (!notice) return;

        const today = new Date().toDateString();
        const storageKey = `home-notice:${notice.date}:${notice.title}`;
        try {
            if (localStorage.getItem(storageKey) === today) return;
        } catch {
            // The notice still works when browser storage is unavailable.
        }

        dialog.querySelector("#home-notice-title").textContent = notice.title;
        dialog.querySelector("#home-notice-summary").textContent = notice.summary || "";
        const preview = dialog.querySelector("#home-notice-preview");
        const paragraphs = (notice.changes || [])
            .map(change => typeof change === "string" ? change : change.text)
            .filter(Boolean);
        const excerpt = paragraphs.slice(0, 2).join("\n\n");
        const limit = 160;
        preview.textContent = excerpt.length > limit
            ? excerpt.slice(0, limit).trimEnd() + "…"
            : excerpt + (paragraphs.length > 2 ? "…" : "");
        preview.hidden = !excerpt;
        dialog.querySelector("#home-notice-link").hash = encodeURIComponent(`notice-${notice.date}`);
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
