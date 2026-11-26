const patchList = document.querySelector("#patch-list");
const patchFilters = document.querySelector("#patch-filters");
const noticeId = "notice";

function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) {
        element.className = className;
    }
    if (text) {
        element.textContent = text;
    }
    return element;
}

function getChangeText(change) {
    return typeof change === "string" ? change : change.text;
}

function getChangeChildren(change) {
    return typeof change === "string" ? [] : change.children || [];
}

function getPublishedNotes(app) {
    return (app.notes || []).filter(note =>
        note.draft !== true && (getNoteType(note) === "notice") === (app.id === noticeId)
    );
}

function getNoteType(note) {
    return (note.type || "").toLowerCase();
}

function getSpecialNoteMeta(note) {
    const noteType = getNoteType(note);

    if (noteType === "creator") {
        return {
            chip: "Creator Note",
            className: "creator-note-card"
        };
    }

    if (noteType === "prototype") {
        return {
            chip: "Prototype",
            className: "prototype-note-card"
        };
    }

    return null;
}

function createChangeList(changes, depth = 0) {
    const list = createElement("ul", depth > 0 ? "patch-change-list nested" : "patch-change-list");
    list.replaceChildren(...(changes || []).map(change => {
        const item = createElement("li", "");
        item.appendChild(createElement("span", "patch-change-text", getChangeText(change)));

        const children = getChangeChildren(change);
        if (children.length) {
            item.appendChild(createChangeList(children, depth + 1));
        }

        return item;
    }));
    return list;
}

function getInitialFilter(apps) {
    const idFromHash = window.location.hash.replace("#", "");
    return apps.some(app => app.id === idFromHash) ? idFromHash : "all";
}

function renderFilters(apps, activeId, onSelect) {
    const filters = [
        { id: "all", name: "전체" },
        ...apps.map(app => ({ id: app.id, name: app.name }))
    ];

    patchFilters.replaceChildren(...filters.map(filter => {
        const button = createElement("button", "patch-filter", filter.name);
        button.type = "button";
        button.classList.toggle("active", filter.id === activeId);
        button.addEventListener("click", () => onSelect(filter.id));
        return button;
    }));
}

function createPatchCard(app, note) {
    const isNotice = getNoteType(note) === "notice";
    const specialNote = getSpecialNoteMeta(note);
    const card = createElement("article", specialNote ? `patch-card ${specialNote.className}` : "patch-card");

    if (isNotice) {
        const spacer = createElement("div", "");
        spacer.setAttribute("aria-hidden", "true");
        card.appendChild(spacer);
    } else if (app.icon) {
        const icon = document.createElement("img");
        icon.className = "patch-icon";
        icon.src = app.icon;
        icon.alt = `${app.name} 앱 아이콘`;
        card.appendChild(icon);
    } else {
        const icon = createElement("div", "patch-icon patch-icon-placeholder", app.name.charAt(0));
        icon.setAttribute("aria-hidden", "true");
        card.appendChild(icon);
    }

    const content = createElement("div", "patch-content");

    const meta = createElement("div", "patch-meta");
    const badge = isNotice ? "Notice" : specialNote?.chip || note.version;
    meta.appendChild(createElement("span", "patch-chip", badge));
    meta.appendChild(createElement("span", "patch-chip", note.date));
    content.appendChild(meta);

    content.appendChild(createElement("h2", "", app.name));
    content.appendChild(createElement("h3", "", note.title));

    if (isNotice) {
        content.appendChild(createElement("p", "notice-text", note.summary));
        content.appendChild(createNoticeBody(note.changes));
    } else if (specialNote) {
        const body = createElement("div", "creator-note-body");
        const paragraphs = (note.summary || "")
            .split(/\n{2,}/)
            .map(paragraph => paragraph.trim())
            .filter(Boolean);
        body.replaceChildren(...paragraphs.map(paragraph => createElement("p", "", paragraph)));
        content.appendChild(body);

        if (note.url) {
            const link = document.createElement("a");
            link.className = "creator-note-link";
            link.href = note.url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "원문 보기";
            content.appendChild(link);
        }
    } else {
        content.appendChild(createElement("p", "", note.summary));
        content.appendChild(createChangeList(note.changes));
    }

    card.id = isNotice ? `notice-${note.date}` : app.id;
    card.appendChild(content);
    return card;
}

function createNoticeBody(changes) {
    const body = createElement("div", "creator-note-body");
    for (const change of changes || []) {
        body.appendChild(createElement("p", "notice-text", getChangeText(change)));
        const children = getChangeChildren(change);
        if (children.length) {
            const group = createNoticeBody(children);
            group.classList.add("notice-group");
            body.appendChild(group);
        }
    }
    return body;
}

function getNoteTimestamp(note) {
    const normalizedDate = note.date
        .replace(" 예정", "")
        .replace(/\./g, "-");
    const timestamp = Date.parse(normalizedDate);
    return Number.isNaN(timestamp) ? 0 : timestamp;
}

function renderPatchNotes(apps, activeId) {
    const visibleApps = activeId === "all"
        ? apps
        : apps.filter(app => app.id === activeId);

    const notes = visibleApps
        .flatMap(app => getPublishedNotes(app).map(note => ({ app, note })))
        .sort((a, b) => getNoteTimestamp(b.note) - getNoteTimestamp(a.note));

    const cards = notes.map(({ app, note }) => createPatchCard(app, note));
    if (cards.length) {
        patchList.replaceChildren(...cards);
    } else {
        patchList.replaceChildren(createElement("p", "patch-load-message", "아직 공개된 패치노트가 없습니다."));
    }
}

async function initPatchNotes() {
    try {
        if (window.location.protocol === "file:") {
            throw new Error("Patch notes cannot be loaded from file://. Use a local web server.");
        }

        const response = await fetch("data/patch-notes.json", { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`Failed to load patch-notes.json: ${response.status}`);
        }

        const data = await response.json();
        const apps = data.apps || [];
        const filterApps = apps.filter(app => app.id !== noticeId);
        let activeId = getInitialFilter(filterApps);

        const selectFilter = id => {
            activeId = id;
            if (id === "all") {
                history.replaceState(null, "", "patch-notes.html");
            } else {
                history.replaceState(null, "", `#${id}`);
            }
            renderFilters(filterApps, activeId, selectFilter);
            renderPatchNotes(apps, activeId);
        };

        renderFilters(filterApps, activeId, selectFilter);
        renderPatchNotes(apps, activeId);
        const noticeAnchor = window.location.hash.slice(1);
        if (noticeAnchor.startsWith("notice-")) {
            document.getElementById(noticeAnchor)?.scrollIntoView();
        }
    } catch (error) {
        console.error(error);
        const message = window.location.protocol === "file:"
            ? "패치노트는 로컬 서버로 열었을 때 표시됩니다."
            : "패치노트를 불러오지 못했습니다.";
        patchList.replaceChildren(createElement("p", "patch-load-message", message));
    }
}

initPatchNotes();
