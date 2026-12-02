(() => {
    const header = document.querySelector("[data-site-navbar]");
    if (!header) return;

    const logo = document.createElement("a");
    logo.className = "nav-logo";
    logo.href = "index.html";
    logo.textContent = "SoL Studio";

    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "주 메뉴");
    const items = [
        ["About", "index.html"],
        ["Apps", "apps.html"],
        ["Roadmap", "roadmap.html"],
        ["PatchNotes", "patch-notes.html"],
        ["Channels", "channels.html"]
    ];
    for (const [label, href] of items) {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        if (!link.hash && link.pathname === window.location.pathname) {
            link.setAttribute("aria-current", "page");
        }
        nav.appendChild(link);
    }
    header.replaceChildren(logo, nav);

    const updateScrollState = () => header.classList.toggle("scrolled", window.scrollY > 10);
    window.addEventListener("scroll", updateScrollState, { passive: true });
    updateScrollState();
})();
