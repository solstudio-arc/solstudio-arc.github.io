const page = document.querySelector("[data-account-delete-id]");
const params = new URLSearchParams(window.location.search);
const appId = (params.get("id") || page?.dataset.accountDeleteId || "").replaceAll("_", "-");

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

function renderAccountDelete(app) {
    document.title = `계정 삭제 안내 - ${app.name}`;

    const icon = document.querySelector("#account-delete-icon");
    icon.src = app.icon;
    icon.alt = app.iconAlt || `${app.name} 앱 아이콘`;

    document.querySelector("#account-delete-name").textContent = app.name;
    document.querySelector("#account-delete-kicker").hidden = false;
    const summary = document.querySelector("#account-delete-summary");
    summary.textContent = app.summary || "";
    summary.hidden = !app.summary;

    const card = document.querySelector("#account-delete-card");
    const renderedSections = renderPolicyMarkdown(app.contents ?? app.body);

    if (app.updatedAt && renderedSections.length) {
        const lastContent = renderedSections[renderedSections.length - 1].querySelector(".section-content");
        lastContent.appendChild(createElement("p", "", `최종 수정일: ${app.updatedAt}`));
    }

    card.replaceChildren(...renderedSections);
}

async function initAccountDelete() {
    try {
        if (!appId) {
            throw new Error("Missing account delete app id.");
        }

        if (window.location.protocol === "file:") {
            throw new Error("Account delete data cannot be loaded from file://. Use a local web server.");
        }

        const app = await loadAccountDeletionGuide(appId);
        if (!app) {
            throw new Error(`Unknown account delete app id: ${appId}`);
        }

        renderAccountDelete(app);
    } catch (error) {
        console.error(error);
        document.querySelector("#account-delete-card").replaceChildren(
            createElement("p", "patch-load-message", "계정 삭제 안내를 불러오지 못했습니다.")
        );
    }
}

initAccountDelete();
