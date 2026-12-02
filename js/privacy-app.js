const params = new URLSearchParams(window.location.search);
const appId = (params.get("id") || "").replaceAll("_", "-");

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

function renderError(message) {
    document.querySelector("#privacy-app-summary").textContent = message;
    document.querySelector("#privacy-app-card").replaceChildren(
        createElement("p", "patch-load-message", message)
    );
}

function renderPrivacyApp(app) {
    document.title = `${app.title || "개인정보처리방침"} - ${app.name}`;

    const kicker = document.querySelector("#privacy-app-kicker");
    const icon = document.querySelector("#privacy-app-icon");
    icon.src = app.icon;
    icon.alt = app.iconAlt || `${app.name} 앱 아이콘`;

    document.querySelector("#privacy-app-name").textContent = app.name;
    kicker.hidden = false;

    document.querySelector("#privacy-app-title").textContent = app.title || "개인정보처리방침";

    const summary = document.querySelector("#privacy-app-summary");
    summary.textContent = app.summary || "";
    summary.hidden = !app.summary;

    const meta = document.querySelector("#privacy-app-meta");
    const metaItems = app.chips || [];
    meta.replaceChildren(...metaItems.map(item => createElement("span", "meta-chip", item)));
    meta.hidden = !metaItems.length;

    const card = document.querySelector("#privacy-app-card");
    card.replaceChildren(...renderPolicyMarkdown(app.contents ?? app.body));
    if (app.updatedAt) {
        card.append(...renderPolicyText(`# 시행일\n본 개인정보처리방침은 ${app.updatedAt}부터 시행됩니다.`));
    }
}

async function initPrivacyApp() {
    try {
        if (!appId) {
            throw new Error("Missing privacy app id.");
        }

        if (window.location.protocol === "file:") {
            throw new Error("Privacy app data cannot be loaded from file://. Use a local web server.");
        }

        const [app] = await loadPrivacyPolicies(appId);
        if (!app) {
            throw new Error(`Unknown privacy app id: ${appId}`);
        }

        renderPrivacyApp(app);
    } catch (error) {
        console.error(error);
        renderError("개인정보처리방침을 불러오지 못했습니다.");
    }
}

initPrivacyApp();
