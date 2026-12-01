import { renderNavbar } from "./navbar.js";

renderNavbar("index.html");

// Search the featured resources on the homepage.
const searchButton = document.querySelector("#search-button");
const searchPanel = document.querySelector("#search-panel");
const searchInput = document.querySelector("#search-input");
const searchStatus = document.querySelector("#search-status");
const resourceCards = document.querySelectorAll(".resource-card");

function filterResources() {
    const query = searchInput.value.toLowerCase().trim();
    let count = 0;

    resourceCards.forEach(function (card) {
        const matches = card.textContent.toLowerCase().includes(query);
        card.hidden = !matches;
        if (matches) count++;
    });

    if (!query) {
        searchStatus.textContent = "";
    } else if (count === 0) {
        searchStatus.textContent = "No matching resources found. Try another search.";
    } else {
        searchStatus.textContent = `${count} ${count === 1 ? "resource" : "resources"} found.`;
    }
}

function setSearchOpen(open) {
    searchPanel.hidden = !open;
    searchButton.setAttribute("aria-expanded", String(open));
    if (open) {
        searchInput.focus();
    } else {
        searchInput.value = "";
        filterResources();
        searchButton.focus();
    }
}

searchButton.addEventListener("click", function () {
    setSearchOpen(searchPanel.hidden);
});
searchInput.addEventListener("input", filterResources);
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !searchPanel.hidden) {
        setSearchOpen(false);
    }
});
if (new URLSearchParams(window.location.search).get("search") === "1") {
    setSearchOpen(true);
}

// Daily Sleep Tips
const sleepTips = [
    "Try a 4–7–8 breathing technique: inhale for 4 seconds, hold for 7 seconds, and exhale for 8 seconds. Stop if you feel uncomfortable.",
    "Try to maintain a consistent sleep schedule, even on weekends.",
    "Avoid caffeine close to bedtime.",
    "Keep your bedroom cool, dark, and quiet.",
    "Set aside time to relax before going to bed.",
    "Reduce exposure to bright screens before bedtime.",
    "Avoid large meals immediately before going to bed."
];
const today = new Date();
const dayNumber = Math.floor(Date.UTC(
    today.getFullYear(), today.getMonth(), today.getDate()
) / 86400000);
document.querySelector("#daily-tip").textContent = sleepTips[dayNumber % sleepTips.length];
