const renderPolicyText = (() => {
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

    function createSection(title, children) {
        const section = createElement("section", "policy-section policy-document-section");

        const content = createElement("div", "section-content");
        content.appendChild(createElement("h2", "", title));
        content.append(...children);
        section.appendChild(content);

        return section;
    }

    function createBodyText(text) {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const paragraph = createElement("p", "");

        if (emailPattern.test(text)) {
            const link = document.createElement("a");
            link.className = "contact-link";
            link.href = `mailto:${text}`;
            link.textContent = text;
            paragraph.append("이메일: ", link);
            return paragraph;
        }

        paragraph.textContent = text;
        return paragraph;
    }

    function appendParagraphFromLines(target, lines) {
        const text = lines.join("\n").trim();
        if (text) {
            target.push(createBodyText(text.replace(/^이메일:\s*/, "")));
        }
    }

    function appendList(target, tagName, items) {
        if (!items.length) {
            return;
        }

        const list = document.createElement(tagName);
        list.replaceChildren(...items.map(item => createElement("li", "", item)));
        target.push(list);
    }

    function parseBodySections(body, preserveNumbers) {
        const sections = [];
        let currentSection = null;
        let paragraphLines = [];
        let listType = null;
        let listItems = [];

        const flushParagraph = () => {
            if (currentSection) {
                appendParagraphFromLines(currentSection.children, paragraphLines);
            }
            paragraphLines = [];
        };

        const flushList = () => {
            if (currentSection && listType) {
                appendList(currentSection.children, listType, listItems);
            }
            listType = null;
            listItems = [];
        };

        const ensureSection = () => {
            if (!currentSection) {
                currentSection = { title: "안내", children: [] };
                sections.push(currentSection);
            }
        };

        (body || "").split(/\r?\n/).forEach(rawLine => {
            const line = rawLine.trim();

            if (!line) {
                flushParagraph();
                flushList();
                return;
            }

            const headingMatch = line.match(/^#\s+(.+)$/);
            if (headingMatch) {
                flushParagraph();
                flushList();
                currentSection = { title: headingMatch[1], children: [] };
                sections.push(currentSection);
                return;
            }

            ensureSection();

            const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
            if (orderedMatch && !preserveNumbers) {
                flushParagraph();
                if (listType && listType !== "ul") {
                    flushList();
                }
                listType = "ul";
                listItems.push(orderedMatch[1]);
                return;
            }

            const unorderedMatch = line.match(/^-\s+(.+)$/);
            if (unorderedMatch) {
                flushParagraph();
                if (listType && listType !== "ul") {
                    flushList();
                }
                listType = "ul";
                listItems.push(unorderedMatch[1]);
                return;
            }

            flushList();
            paragraphLines.push(line);
        });

        flushParagraph();
        flushList();

        return sections;
    }

    return (body, { preserveNumbers = false } = {}) =>
        parseBodySections(body, preserveNumbers).map(section => createSection(section.title, section.children));
})();
