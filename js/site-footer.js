(() => {
    const footer = document.querySelector("[data-site-footer]");
    if (!footer) return;

    const links = [
        ["사이트맵", "sitemap.html"],
        ["자주 묻는 질문", "qan.html"],
        ["앱 정책", "privacy.html"]
    ];
    links.forEach(([label, href], index) => {
        if (index > 0) {
            const separator = document.createElement("span");
            separator.className = "footer-separator";
            separator.setAttribute("aria-hidden", "true");
            separator.textContent = "|";
            footer.appendChild(separator);
        }
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        if (link.pathname === window.location.pathname) {
            link.setAttribute("aria-current", "page");
        }
        footer.appendChild(link);
    });

    const copyright = document.createElement("p");
    copyright.textContent = "© 2026 SoL Studio. All rights reserved.";
    footer.appendChild(copyright);
})();
