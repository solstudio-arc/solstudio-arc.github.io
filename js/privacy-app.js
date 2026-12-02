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

function renderPolicyHtml(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const allowed = new Set("section span div h2 h3 h4 p ul ol li a table caption thead tbody tfoot tr th td strong em b i br".split(" "));
    const classes = new Set(["policy-section", "section-content", "section-number", "permission-table", "contact-link"]);
    function copy(parent, node) {
        if (node.nodeType === Node.TEXT_NODE) {
            parent.append(document.createTextNode(node.textContent));
            return;
        }
        if (node.namespaceURI !== "http://www.w3.org/1999/xhtml" || !allowed.has(node.localName)) return;
        const child = document.createElement(node.localName);
        child.className = [...node.classList].filter(name => classes.has(name)).join(" ");
        if (node.localName === "a" && node.hasAttribute("href")) {
            try {
                const url = new URL(node.getAttribute("href"), window.location.href);
                if (["http:", "https:", "mailto:"].includes(url.protocol)) child.href = url.href;
            } catch {
                // Keep the text of malformed links.
            }
        }
        if (["td", "th"].includes(node.localName)) {
            for (const attribute of ["data-label", "colspan", "rowspan", "scope"]) {
                if (node.hasAttribute(attribute)) child.setAttribute(attribute, node.getAttribute(attribute));
            }
        }
        for (const item of node.childNodes) copy(child, item);
        parent.append(child);
    }
    const fragment = document.createDocumentFragment();
    for (const node of template.content.childNodes) copy(fragment, node);
    return fragment;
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
    const usesText = app.body_format ? app.body_format === "text" : typeof app.body === "string";
    if (usesText) {
        card.replaceChildren(...renderPolicyText(app.body, { preserveNumbers: true }));
        if (app.updatedAt) {
            card.append(...renderPolicyText(`# 시행일\n본 개인정보처리방침은 ${app.updatedAt}부터 시행됩니다.`));
        }
        return;
    }
    card.replaceChildren(renderPolicyHtml(app.bodyHtml || app.body || ""));

    if (app.updatedAt) {
        card.append(...renderPolicyText(`# 시행일\n본 개인정보처리방침은 ${app.updatedAt}부터 시행됩니다.`));
    }
    for (const section of card.querySelectorAll(":scope > .policy-section")) {
        section.classList.add("policy-document-section");
        section.querySelector(":scope > .section-number")?.remove();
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
