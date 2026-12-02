async function initPrivacyList() {
    const list = document.querySelector("#privacy-app-list");
    if (!list) return;

    try {
        const apps = await loadPrivacyPolicies();
        const links = apps.map(app => {
            const link = document.createElement("a");
            link.className = "app-policy-link";
            link.href = `privacy.html?id=${encodeURIComponent(app.id)}`;

            const icon = document.createElement("img");
            icon.src = app.icon;
            icon.alt = app.iconAlt || `${app.name} 앱 아이콘`;

            const content = document.createElement("span");
            const name = document.createElement("strong");
            name.textContent = app.name;
            content.append(name, document.createTextNode((app.chips || []).join(", ")));
            link.append(icon, content);
            return link;
        });

        if (links.length) {
            list.replaceChildren(...links);
        } else {
            list.textContent = "등록된 앱별 정책이 없습니다.";
        }
    } catch (error) {
        console.error(error);
        list.textContent = "앱별 정책을 불러오지 못했습니다.";
    }
}

initPrivacyList();
