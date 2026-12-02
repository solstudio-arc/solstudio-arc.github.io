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

function getInitialFilter() {
    const idFromHash = window.location.hash.slice(1);
    const isNoticeAnchor = idFromHash === noticeId || idFromHash.startsWith("notice-");
    return !isNoticeAnchor && /^[a-z0-9_-]+$/.test(idFromHash) ? idFromHash : "all";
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

function createPatchCard(app, note, detailUrl) {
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

    content.appendChild(createElement("h2", detailUrl ? "patch-list-app-name" : "", app.name));
    const title = createElement("h3", "", detailUrl ? "" : note.title);
    content.appendChild(title);

    if (detailUrl) {
        const link = createElement("a", "patch-detail-link", note.title);
        link.href = detailUrl;
        title.appendChild(link);
        if (isNotice) card.id = `notice-${note.date}`;
        card.appendChild(content);
        return card;
    }

    const bodyText = note.body_text?.trim();
    if (note.summary && (bodyText || isNotice || !specialNote)) {
        content.appendChild(createElement("p", "patch-summary", note.summary));
    }
    if (bodyText) {
        content.appendChild(createElement("p", "notice-text", bodyText));
    } else if (isNotice) {
        content.appendChild(createNoticeBody(note.changes));
    } else if (specialNote) {
        const body = createElement("div", "creator-note-body");
        const paragraphs = (note.summary || "")
            .split(/\n{2,}/)
            .map(paragraph => paragraph.trim())
            .filter(Boolean);
        body.replaceChildren(...paragraphs.map(paragraph => createElement("p", "", paragraph)));
        content.appendChild(body);

    } else {
        content.appendChild(createChangeList(note.changes));
    }

    if (typeof note.url === "string" && /^https?:\/\//i.test(note.url)) {
        const link = createElement("a", "creator-note-link", "원문 보기");
        link.href = note.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        content.appendChild(link);
    }

    card.id = isNotice ? (note.id ? `notice-db-${note.id}` : `notice-${note.date}`) : app.id;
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

    const cards = notes.map(({ app, note }) => {
        const params = new URLSearchParams({ post: note.id });
        if (activeId !== "all") params.set("from", activeId);
        return createPatchCard(app, note, `patch-notes.html?${params}`);
    });
    if (cards.length) {
        patchList.replaceChildren(...cards);
    } else {
        const message = activeId === "all"
            ? "아직 공개된 패치노트가 없습니다."
            : "이 앱에 공개된 패치노트가 아직 없습니다.";
        patchList.replaceChildren(createElement("p", "patch-load-message", message));
    }
}

async function getPatchNotesApi() {
    const response = await fetch("data/app-api.json", { cache: "no-store" });
    if (!response.ok) throw new Error("App API configuration unavailable.");
    const { url, publishableKey } = await response.json();
    if (!url || !publishableKey) throw new Error("App API is not configured.");
    return { endpoint: new URL("/rest/v1/public_patch_notes", url), publishableKey };
}

async function loadPatchNoteApps() {
    const { endpoint, publishableKey } = await getPatchNotesApi();
    endpoint.searchParams.set("select", "id,app_slug,app_name,app_icon,type,version,date,title");
    endpoint.searchParams.set("order", "id.asc");
    const apps = new Map();
    const pageSize = 100;
    for (let offset = 0; ; offset += pageSize) {
        endpoint.searchParams.set("limit", String(pageSize));
        endpoint.searchParams.set("offset", String(offset));
        const response = await fetch(endpoint, {
            headers: { apikey: publishableKey },
            signal: AbortSignal.timeout(4000)
        });
        if (!response.ok) throw new Error(`Patch notes API: ${response.status}`);
        const rows = await response.json();
        if (!Array.isArray(rows)) throw new Error("Unexpected patch notes response.");
        for (const note of rows) {
            if (!apps.has(note.app_slug)) {
                apps.set(note.app_slug, {
                    id: note.app_slug, name: note.app_name, icon: note.app_icon, notes: []
                });
            }
            apps.get(note.app_slug).notes.push(note);
        }
        if (rows.length < pageSize) break;
    }
    return [...apps.values()];
}

async function renderPatchDetail(params, postId) {
    const back = createElement("a", "patch-back-link", "목록으로 돌아가기");
    const from = params.get("from");
    back.href = from ? `patch-notes.html#${encodeURIComponent(from)}` : "patch-notes.html";
    patchFilters.replaceChildren(back);

    if (!/^\d+$/.test(postId)) throw new Error("Invalid post ID.");
    const { endpoint, publishableKey } = await getPatchNotesApi();
    endpoint.searchParams.set("id", `eq.${postId}`);
    endpoint.searchParams.set("limit", "1");
    const response = await fetch(endpoint, {
        headers: { apikey: publishableKey },
        signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) throw new Error(`Patch detail API: ${response.status}`);
    const [note] = await response.json();

    if (!note) {
        patchList.replaceChildren(createElement("p", "patch-load-message", "게시글을 찾을 수 없습니다."));
        return;
    }
    document.title = `${note.title} | SoL Studio`;
    const app = { id: note.app_slug, name: note.app_name, icon: note.app_icon };
    patchList.replaceChildren(createPatchCard(app, note));
}

async function initPatchNotes() {
    try {
        if (window.location.protocol === "file:") {
            throw new Error("Patch notes cannot be loaded from file://. Use a local web server.");
        }

        const params = new URLSearchParams(window.location.search);
        const postId = params.get("post") || window.location.hash.match(/^#notice-db-(\d+)$/)?.[1];
        if (postId) {
            await renderPatchDetail(params, postId);
            return;
        }
        const apps = await loadPatchNoteApps();
        const filterApps = apps.filter(app => app.id !== noticeId);
        let activeId = getInitialFilter();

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
        const anchor = window.location.hash.slice(1);
        if (anchor.startsWith("notice-")) document.getElementById(anchor)?.scrollIntoView();
    } catch (error) {
        console.error(error);
        const message = window.location.protocol === "file:"
            ? "패치노트는 로컬 서버로 열었을 때 표시됩니다."
            : "서버에서 게시글을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.";
        patchList.replaceChildren(createElement("p", "patch-load-message", message));
    }
}

initPatchNotes();
