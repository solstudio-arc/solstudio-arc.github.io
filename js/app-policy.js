async function hasAccountDeletionGuide(id) {
    try {
        return Boolean(await loadAccountDeletionGuide(id));
    } catch {
        return false;
    }
}

async function loadAppPolicy() {
    const params = new URLSearchParams(window.location.search);
    const template = document.querySelector("#app-policy-template");
    if (!template) {
        window.location.replace(`privacy.html${window.location.search}`);
        return;
    }
    if (!params.has("id")) return;

    const id = params.get("id").replaceAll("_", "-");
    const page = document.querySelector("main");
    page.classList.remove("policy-page-wide");
    page.replaceChildren(template.content.cloneNode(true));
    const documents = document.querySelector("#app-policy-documents");

    try {
        const [[app], hasDeletionGuide] = await Promise.all([
            loadPrivacyPolicies(id),
            hasAccountDeletionGuide(id)
        ]);
        if (!app) {
            documents.textContent = "등록된 앱 정책을 찾을 수 없습니다.";
            return;
        }

        document.title = `${app.name} 앱 정책 | SoL Studio`;
        const icon = document.querySelector("#app-policy-icon");
        icon.src = app.icon;
        icon.alt = app.iconAlt || `${app.name} 앱 아이콘`;
        document.querySelector("#app-policy-name").textContent = app.name;
        document.querySelector("#app-policy-app").hidden = false;

        const links = [
            ["개인정보처리방침", `privacy_app.html?id=${encodeURIComponent(app.id)}`],
            ["결제 및 환불 안내", app.refundUrl],
            ["이용약관", app.termsUrl],
            ["계정 삭제 안내", hasDeletionGuide ? `account_delete.html?id=${encodeURIComponent(app.id)}` : null]
        ];
        let number = 0;
        documents.replaceChildren(...links.flatMap(([name, href]) => {
            if (!href) return [];
            const url = new URL(href, window.location.href);
            if (url.protocol !== "https:" && url.protocol !== "http:") return [];
            const section = document.createElement("section");
            section.className = "policy-section";
            const marker = document.createElement("span");
            marker.className = "section-number";
            marker.setAttribute("aria-hidden", "true");
            marker.textContent = String(++number).padStart(2, "0");
            const content = document.createElement("div");
            content.className = "section-content";
            const heading = document.createElement("h2");
            const link = document.createElement("a");
            link.className = "policy-document-link";
            link.href = url.href;
            link.textContent = name;
            heading.append(link);
            content.append(heading);
            section.append(marker, content);
            return [section];
        }));
    } catch (error) {
        console.error(error);
        documents.textContent = "앱 정책을 불러오지 못했습니다.";
    }
}

loadAppPolicy();
