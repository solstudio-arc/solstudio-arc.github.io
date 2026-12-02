const renderPolicyMarkdown = (() => {
    const markdown = window.markdownit?.({ html: false, breaks: true, linkify: true });
    if (markdown) {
        markdown.disable("image");
        markdown.validateLink = href => {
            try {
                return ["https:", "http:", "mailto:"].includes(new URL(href, window.location.href).protocol);
            } catch {
                return false;
            }
        };
    }

    return contents => {
        if (!markdown) return renderPolicyText(contents, { preserveNumbers: true });

        const template = document.createElement("template");
        template.innerHTML = markdown.render(contents || "");
        const sections = [];
        let content;
        for (const node of [...template.content.children]) {
            if (!content || node.tagName === "H1") {
                const section = document.createElement("section");
                section.className = "policy-section policy-document-section";
                content = document.createElement("div");
                content.className = "section-content policy-markdown";
                section.append(content);
                sections.push(section);
            }
            if (node.tagName === "H1") {
                const title = document.createElement("h2");
                title.append(...node.childNodes);
                content.append(title);
            } else if (node.tagName === "TABLE") {
                const wrapper = document.createElement("div");
                wrapper.className = "policy-markdown-table";
                wrapper.append(node);
                content.append(wrapper);
            } else {
                content.append(node);
            }
        }
        return sections;
    };
})();
