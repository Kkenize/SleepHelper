// Shared navigation for every page.
export function icon(name) {
    return `<svg class="icon" aria-hidden="true"><use href="images/icons.svg#${name}"></use></svg>`;
}

export function renderNavbar(activePage = "index.html") {
    const navbar = document.querySelector("#navbar");
    const pages = [
        ["index.html", "Home"],
        ["resources.html", "Sleep Resources"],
        ["advice.html", "Sleep Advice"],
        ["community.html", "Community"]
    ];

    navbar.innerHTML = `
        <a class="brand" href="index.html">
            ${icon("moon")} SleepWell @ BC
        </a>
        <nav class="nav-links" aria-label="Main navigation">
            ${pages.map(([url, title]) => `
                <a href="${url}" ${activePage === url ? 'class="active" aria-current="page"' : ''}>${title}</a>
            `).join("")}
        </nav>
        <div class="nav-actions">
            ${activePage === "index.html" ? `
                <button type="button" id="search-button" aria-label="Search featured resources"
                    aria-expanded="false" aria-controls="search-panel">${icon("search")}</button>
            ` : `<a href="index.html?search=1" aria-label="Search featured resources">${icon("search")}</a>`}
            <a class="profile-link" href="profile.html" aria-label="Profile">${icon("user")}</a>
        </div>
    `;
}
