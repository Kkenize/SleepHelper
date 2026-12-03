import { renderNavbar, icon } from "./navbar.js";

renderNavbar("advice.html");

const STORAGE_KEY = "sleepwell_saved_advice";

let articles = [];
let quickTips = [];
let selectedTopic = "all";
let savedIds = loadSavedIds();
let activeArticleId = null;
let breathingInterval = null;

// DOM References
const mainView = document.querySelector("#advice-main-view");
const detailView = document.querySelector("#article-detail-view");
const quickTipsGrid = document.querySelector("#quick-tips-grid");
const adviceList = document.querySelector("#advice-list");
const guidesStatus = document.querySelector("#guides-status");
const searchInput = document.querySelector("#advice-search-input");
const savedCountEl = document.querySelector("#saved-count");
const readTipsHeroBtn = document.querySelector("#read-tips-hero");
const viewSavedHeroBtn = document.querySelector("#view-saved-hero");
const topicButtons = document.querySelectorAll(".topic-button");
const toastEl = document.querySelector("#toast-notification");

let toastTimer = null;

function loadSavedIds() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function persistSavedIds() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
  } catch {
    // Ignore storage quota errors in restricted browsing modes.
  }
  updateSavedCounter();
}

function updateSavedCounter() {
  savedCountEl.textContent = String(savedIds.length);
}

function isSaved(id) {
  return savedIds.includes(id);
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2600);
}

function bookmarkIcon() {
  return `
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"></path>
        </svg>
    `;
}

// Render Quick Tips
function renderQuickTips(tips) {
  quickTipsGrid.innerHTML = tips
    .map(
      (tip) => `
        <article class="quick-tip-card">
            <div>
                <span class="quick-tip-tag">${tip.category}</span>
                <p class="quick-tip-text" style="margin-top: 10px;">${tip.tip}</p>
            </div>
            <div class="quick-tip-source">Source: ${tip.source}</div>
        </article>
    `
    )
    .join("");
}

// Render Guide Card
function renderAdviceCard(article) {
  const saved = isSaved(article.id);
  return `
        <article class="advice-card" data-id="${article.id}">
            <div class="advice-card-meta">
                <span class="advice-topic-badge">${article.topic}</span>
                <span class="advice-read-time">${article.readTime}</span>
            </div>

            <h3 class="advice-card-title">${article.title}</h3>
            <p class="advice-card-summary">${article.summary}</p>

            <div class="advice-source-line">
                Credible Source: <strong>${article.source}</strong>
            </div>

            <div class="advice-card-actions">
                <button type="button"
                        class="button primary"
                        data-action="read"
                        data-id="${article.id}">
                    ${icon("book")} Read Tips
                </button>

                <button type="button"
                        class="button secondary save-button ${
                          saved ? "is-saved" : ""
                        }"
                        data-action="save"
                        data-id="${article.id}"
                        aria-pressed="${String(saved)}">
                    ${bookmarkIcon()} ${saved ? "Saved" : "Save for Later"}
                </button>
            </div>
        </article>
    `;
}

// Filter & Render Guides
function filterGuides() {
  const query = searchInput.value.toLowerCase().trim();

  const filtered = articles.filter((article) => {
    const matchesQuery =
      article.title.toLowerCase().includes(query) ||
      article.summary.toLowerCase().includes(query) ||
      article.topic.toLowerCase().includes(query) ||
      article.source.toLowerCase().includes(query);

    const matchesTopic =
      selectedTopic === "all" ||
      (selectedTopic === "saved" && isSaved(article.id)) ||
      article.topic === selectedTopic;

    return matchesQuery && matchesTopic;
  });

  if (filtered.length === 0) {
    adviceList.innerHTML = `
            <div class="empty-state">
                <h3>${
                  selectedTopic === "saved"
                    ? "No saved articles yet"
                    : "No matching guides found"
                }</h3>
                <p>
                    ${
                      selectedTopic === "saved"
                        ? 'Click "Save for Later" on any sleep guide to bookmark it here for quick access.'
                        : "Try clearing your search or selecting a different topic."
                    }
                </p>
                <button type="button" class="button secondary" id="reset-filters-btn">
                    Show All Guides
                </button>
            </div>
        `;
  } else {
    adviceList.innerHTML = filtered.map(renderAdviceCard).join("");
  }

  guidesStatus.textContent = `${filtered.length} ${
    filtered.length === 1 ? "guide" : "guides"
  }`;
}

// Toggle Bookmark
function toggleSaveArticle(id) {
  const article = articles.find((item) => item.id === id);
  if (!article) return;

  if (isSaved(id)) {
    savedIds = savedIds.filter((item) => item !== id);
    showToast(`Removed "${article.title}" from Saved for Later.`);
  } else {
    savedIds.push(id);
    showToast(`Saved "${article.title}" for later.`);
  }

  persistSavedIds();

  if (!detailView.hidden && activeArticleId === id) {
    renderArticleDetail(article);
  } else {
    filterGuides();
  }
}

// Set Active Topic Filter
function setTopicFilter(topic) {
  selectedTopic = topic;
  topicButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.topic === topic);
  });
  filterGuides();
}

// Render Full Article Detail View
function renderArticleDetail(article) {
  const saved = isSaved(article.id);

  const sectionsHtml = article.sections
    .map((section) => {
      const paragraphs = (section.paragraphs || [])
        .map((text) => `<p>${text}</p>`)
        .join("");

      let listHtml = "";
      if (section.steps && section.steps.length) {
        listHtml = `<ol>${section.steps
          .map((step) => `<li>${step}</li>`)
          .join("")}</ol>`;
      } else if (section.bullets && section.bullets.length) {
        listHtml = `<ul>${section.bullets
          .map((item) => `<li>${item}</li>`)
          .join("")}</ul>`;
      }

      return `
            <section class="article-section">
                <h3>${section.heading}</h3>
                ${paragraphs}
                ${listHtml}
            </section>
        `;
    })
    .join("");

  const breathingWidgetHtml = article.interactiveBreathing
    ? `
        <div class="breathing-pacer" aria-live="polite">
            <h3>Guided 4–7–8 Pacer</h3>
            <p>Follow the cycle below for up to 4 rounds. Stop immediately if you feel lightheaded.</p>
            <div class="pacer-display" id="pacer-display">
                <span class="pacer-phase" id="pacer-phase">Ready</span>
                <span class="pacer-timer" id="pacer-timer">4-7-8</span>
            </div>
            <button type="button" class="button primary" id="toggle-pacer-btn">
                Start Breathing Cycle
            </button>
        </div>
    `
    : "";

  detailView.innerHTML = `
        <button type="button" class="back-button" id="back-to-advice">
            &larr; Back to Sleep Advice
        </button>

        <article class="article-detail">
            <div class="article-detail-header">
                <div>
                    <span class="advice-topic-badge">${article.topic}</span>
                    <span class="advice-read-time" style="margin-left: 10px;">${
                      article.readTime
                    }</span>
                </div>

                <button type="button"
                        class="button secondary save-button ${
                          saved ? "is-saved" : ""
                        }"
                        data-action="save"
                        data-id="${article.id}"
                        aria-pressed="${String(saved)}">
                    ${bookmarkIcon()} ${saved ? "Saved" : "Save for Later"}
                </button>
            </div>

            <h2 class="article-detail-title">${article.title}</h2>

            <div class="article-source-box">
                <strong>Evidence &amp; Credible Source: ${
                  article.source
                }</strong>
                <span>${article.keyTakeaway}</span>
            </div>

            ${breathingWidgetHtml}

            ${sectionsHtml}

            <div class="article-detail-footer">
                <a class="community-prompt" href="community.html">
                    Discuss this strategy with fellow students in Community &rarr;
                </a>

                <button type="button" class="button secondary" id="bottom-back-btn">
                    Back to All Tips
                </button>
            </div>
        </article>
    `;
}

function openArticle(id) {
  const article = articles.find((item) => item.id === id);
  if (!article) return;

  stopBreathingPacer();
  activeArticleId = id;
  mainView.hidden = true;
  detailView.hidden = false;
  renderArticleDetail(article);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeArticle() {
  stopBreathingPacer();
  activeArticleId = null;
  detailView.hidden = true;
  mainView.hidden = false;
  filterGuides();
}

// Interactive 4-7-8 Breathing Timer
function stopBreathingPacer() {
  if (breathingInterval) {
    clearInterval(breathingInterval);
    breathingInterval = null;
  }
}

function startBreathingPacer() {
  const display = document.querySelector("#pacer-display");
  const phaseEl = document.querySelector("#pacer-phase");
  const timerEl = document.querySelector("#pacer-timer");
  const toggleBtn = document.querySelector("#toggle-pacer-btn");

  if (!display || !phaseEl || !timerEl || !toggleBtn) return;

  if (breathingInterval) {
    stopBreathingPacer();
    display.className = "pacer-display";
    phaseEl.textContent = "Ready";
    timerEl.textContent = "4-7-8";
    toggleBtn.textContent = "Start Breathing Cycle";
    return;
  }

  const phases = [
    { name: "Inhale", seconds: 4, className: "inhale" },
    { name: "Hold", seconds: 7, className: "hold" },
    { name: "Exhale", seconds: 8, className: "exhale" },
  ];

  let phaseIndex = 0;
  let remaining = phases[0].seconds;
  let completedCycles = 0;

  function renderPhase() {
    const current = phases[phaseIndex];
    display.className = `pacer-display ${current.className}`;
    phaseEl.textContent = current.name;
    timerEl.textContent = `${remaining}s`;
  }

  renderPhase();
  toggleBtn.textContent = "Stop Cycle";

  breathingInterval = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      phaseIndex += 1;
      if (phaseIndex >= phases.length) {
        completedCycles += 1;
        if (completedCycles >= 4) {
          stopBreathingPacer();
          display.className = "pacer-display";
          phaseEl.textContent = "Complete";
          timerEl.textContent = "4 Rounds";
          toggleBtn.textContent = "Restart Cycle";
          return;
        }
        phaseIndex = 0;
      }
      remaining = phases[phaseIndex].seconds;
    }
    renderPhase();
  }, 1000);
}

// Event Listeners
readTipsHeroBtn.addEventListener("click", () => {
  openArticle("bedtime-routines");
});

viewSavedHeroBtn.addEventListener("click", () => {
  const nextTopic = selectedTopic === "saved" ? "all" : "saved";
  setTopicFilter(nextTopic);
  document
    .querySelector(".guides-section")
    .scrollIntoView({ behavior: "smooth" });
});

searchInput.addEventListener("input", filterGuides);

topicButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setTopicFilter(button.dataset.topic);
  });
});

adviceList.addEventListener("click", (event) => {
  const actionBtn = event.target.closest("[data-action]");
  if (actionBtn) {
    const { action, id } = actionBtn.dataset;
    if (action === "read") {
      openArticle(id);
    } else if (action === "save") {
      toggleSaveArticle(id);
    }
    return;
  }

  if (event.target.closest("#reset-filters-btn")) {
    searchInput.value = "";
    setTopicFilter("all");
  }
});

detailView.addEventListener("click", (event) => {
  if (
    event.target.closest("#back-to-advice") ||
    event.target.closest("#bottom-back-btn")
  ) {
    closeArticle();
    return;
  }

  const saveBtn = event.target.closest('[data-action="save"]');
  if (saveBtn) {
    toggleSaveArticle(saveBtn.dataset.id);
    return;
  }

  if (event.target.closest("#toggle-pacer-btn")) {
    startBreathingPacer();
  }
});

// Initialize Page Data
fetch("data/advice.json")
  .then((response) => response.json())
  .then((data) => {
    quickTips = data.quickTips || [];
    articles = data.articles || [];

    updateSavedCounter();
    renderQuickTips(quickTips);
    filterGuides();

    // Support direct hash links (e.g., advice.html#breathing-478)
    const hashId = window.location.hash.replace("#", "");
    if (hashId && articles.some((item) => item.id === hashId)) {
      openArticle(hashId);
    }
  });
