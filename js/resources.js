
import { renderNavbar } from "./navbar.js";
import { resources } from "./resources-data.js";

/* =========================================
   SLEEPWELL @ BC — SLEEP RESOURCES
   ========================================= */

// Render navigation
renderNavbar("resources.html");

// Shortcuts
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

// Main elements
const audioPlayer = $("#audio-player");
const videoPlayer = $("#video-player");
const playerSection = $("#player-section");

// Current state
let activeCategory = "all";
let currentResourceId = null;

// Browser storage keys
const SAVED_KEY = "sleepwell-final-saved";
const ROUTINE_KEY = "sleepwell-final-routine";

// Read data from localStorage
function loadList(key) {
  try {
    const result = JSON.parse(localStorage.getItem(key) || "[]");

    if (!Array.isArray(result)) {
      return [];
    }

    return [...new Set(
      result.filter(id =>
        resources.some(resource => resource.id === id)
      )
    )];
  } catch (error) {
    console.warn("Could not read saved data:", error);
    return [];
  }
}

// Write data to localStorage
function saveList(key, values) {
  try {
    localStorage.setItem(key, JSON.stringify(values));
    return true;
  } catch (error) {
    console.warn("Could not save data:", error);
    return false;
  }
}

let savedResources = loadList(SAVED_KEY);
let bedtimeRoutine = loadList(ROUTINE_KEY);

// For playback
let routinePlaying = false;
let routineIndex = 0;

// For the sleep timer
let timerInterval = null;
let timerEndTime = 0;

// Lookup
function getResource(id) {
  return resources.find(item => item.id === id);
}

// Duration helper
function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "--:--";
  }

  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const remainingSeconds = total % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remainingSeconds).padStart(2, "0")
  );
}

/* =========================================
   ACTUAL MEDIA DURATIONS
   ========================================= */

/*
  Read duration from actual audio/video metadata.

  This fixes the problem where longer recordings
  are incorrectly displayed as 0:12.

  A resource's seconds value remains as a fallback
  if the browser cannot read the file.
*/

async function detectMediaDurations() {
  const uniqueFiles = [
    ...new Set(resources.map(item => item.file))
  ];

  const durationMap = new Map();

  await Promise.all(
    uniqueFiles.map(file => new Promise(resolve => {

      const resource = resources.find(item => item.file === file);

      const media = document.createElement(
        resource.type === "video" ? "video" : "audio"
      );

      media.preload = "metadata";

      let completed = false;

      const finish = () => {
        if (completed) return;
        completed = true;

        if (
          Number.isFinite(media.duration) &&
          media.duration > 0
        ) {
          durationMap.set(file, media.duration);
        }

        media.removeAttribute("src");
        media.load();

        resolve();
      };

      // Prevent one broken file from blocking the page
      const timeout = setTimeout(finish, 8000);

      const complete = () => {
        clearTimeout(timeout);
        finish();
      };

      media.addEventListener(
        "loadedmetadata",
        complete,
        { once: true }
      );

      media.addEventListener(
        "error",
        complete,
        { once: true }
      );

      media.src = file;
      media.load();
    }))
  );

  resources.forEach(item => {
    if (durationMap.has(item.file)) {
      item.seconds = durationMap.get(item.file);
    }
  });

  // Refresh information after durations are loaded
  renderResources();
  renderSavedResources();
  renderRoutine();

  if ($("#recommendation-results")) {
    renderRecommendations();
  }
}

/* =========================================
   RESOURCE CARDS
   ========================================= */

function createResourceCard(item) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = "library-card";
  button.dataset.resource = item.id;

  button.setAttribute(
    "aria-label",
    `Open ${item.title}`
  );

  const image = document.createElement("span");
  image.className = "library-image";
  image.style.backgroundImage = `url("${item.image}")`;

  const duration = document.createElement("span");
  duration.className = "length-tag";
  duration.textContent = formatDuration(item.seconds);

  image.appendChild(duration);

  const title = document.createElement("strong");
  title.textContent = item.title;

  const type = document.createElement("span");
  type.className = "type-label";

  type.textContent =
    `${item.type === "video" ? "▶ Video" : "♫ Audio"} · ${item.mood}`;

  button.append(image, title, type);

  button.addEventListener("click", () => {
    openResource(item.id);
  });

  return button;
}

/* =========================================
   FILTERING AND SORTING
   ========================================= */

function getFilteredResources() {
  const search = $("#resource-search").value
    .trim()
    .toLowerCase();

  const selectedDurations = $$(
    'input[name="length"]:checked'
  ).map(input => input.value);

  const selectedMoods = $$(
    'input[name="mood"]:checked'
  ).map(input => input.value);

  let results = resources.filter(item => {

    // Category
    const categoryMatches =
      activeCategory === "all" ||
      item.type === activeCategory ||
      item.category === activeCategory;

    // Duration
    let durationCategory = "long";

    if (item.seconds < 600) {
      durationCategory = "short";
    } else if (item.seconds <= 1200) {
      durationCategory = "medium";
    }

    const durationMatches =
      selectedDurations.length === 0 ||
      selectedDurations.includes(durationCategory);

    // Mood
    const moodMatches =
      selectedMoods.length === 0 ||
      selectedMoods.includes(item.mood);

    // Search
    const searchable = (
      item.title + " " +
      item.description + " " +
      item.mood + " " +
      item.category
    ).toLowerCase();

    const searchMatches =
      !search || searchable.includes(search);

    return (
      categoryMatches &&
      durationMatches &&
      moodMatches &&
      searchMatches
    );
  });

  // Sorting
  const sort = $("#sort-resources").value;

  if (sort === "title") {
    results.sort((a, b) =>
      a.title.localeCompare(b.title)
    );
  }

  if (sort === "duration") {
    results.sort((a, b) =>
      a.seconds - b.seconds
    );
  }

  return results;
}

function renderResources() {
  const grid = $("#resources-grid");
  const results = getFilteredResources();

  grid.replaceChildren();

  results.forEach(item => {
    grid.appendChild(createResourceCard(item));
  });

  $("#results-count").textContent =
    `Showing ${results.length} ` +
    (results.length === 1 ? "resource" : "resources");

  $("#empty-message").hidden = results.length > 0;
}

function changeCategory(category) {
  activeCategory = category;

  $$(".category-tab").forEach(button => {
    const active = button.dataset.category === category;

    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  renderResources();
}

function clearFilters() {
  $("#resource-search").value = "";
  $("#sort-resources").value = "featured";

  $$('input[name="length"], input[name="mood"]')
    .forEach(input => {
      input.checked = false;
    });

  changeCategory("all");
}

/* =========================================
   MEDIA PLAYER
   ========================================= */

function stopAllMedia() {
  audioPlayer.pause();
  videoPlayer.pause();

  audioPlayer.removeAttribute("src");
  videoPlayer.removeAttribute("src");

  audioPlayer.load();
  videoPlayer.load();
}

function updatePlayerButtons() {
  if (!currentResourceId) return;

  const isSaved = savedResources.includes(currentResourceId);
  const inRoutine = bedtimeRoutine.includes(currentResourceId);

  $("#save-resource").textContent = isSaved
    ? "♥ Saved Resource"
    : "♡ Save Resource";

  $("#add-routine").textContent = inRoutine
    ? "✓ Remove from Bedtime Routine"
    : "+ Add to Bedtime Routine";
}

function renderRelatedResources(id) {
  const container = $("#related-resources");
  container.replaceChildren();

  const current = getResource(id);

  const related = resources
    .filter(item => item.id !== id)
    .sort((a, b) => {
      const scoreA =
        Number(a.category === current.category) * 2 +
        Number(a.mood === current.mood);

      const scoreB =
        Number(b.category === current.category) * 2 +
        Number(b.mood === current.mood);

      return scoreB - scoreA;
    })
    .slice(0, 3);

  related.forEach(item => {
    container.appendChild(createResourceCard(item));
  });
}

function openResource(
  id,
  options = {}
) {
  const item = getResource(id);

  if (!item) {
    console.error("Resource not found:", id);
    return;
  }

  const fromRoutine = options.fromRoutine || false;

  // Stop automatic routine playback if manually opening a resource
  if (!fromRoutine && routinePlaying) {
    stopRoutine();
  }

  stopAllMedia();

  currentResourceId = item.id;

  // Resource information
  $("#player-title").textContent = item.title;
  $("#player-description").textContent = item.description;
  $("#player-type").textContent =
    item.type === "video" ? "Video" : "Audio";

  const art = $("#player-art");

  art.src = item.image;
  art.alt = item.title + " artwork";

  const isVideo = item.type === "video";

  // Show correct media player
  audioPlayer.hidden = isVideo;
  videoPlayer.hidden = !isVideo;

  art.hidden = isVideo;

  const activePlayer = isVideo
    ? videoPlayer
    : audioPlayer;

  activePlayer.src = item.file;
  activePlayer.loop = false;
  activePlayer.load();

  // Make the section visible
  playerSection.hidden = false;

  $("#player-feedback").textContent = "";

  updatePlayerButtons();
  renderRelatedResources(id);

  // Update URL without navigating
  history.replaceState(
    null,
    "",
    window.location.pathname +
    window.location.search +
    "#" + id
  );

  playerSection.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  // Only autoplay when playing a routine
  if (fromRoutine) {
    activePlayer.play().catch(error => {
      console.warn("Autoplay was blocked:", error);

      $("#player-feedback").textContent =
        "Press Play to continue your bedtime routine.";
    });
  }
}

function closePlayer() {
  stopAllMedia();
  stopRoutine();
  cancelTimer();

  currentResourceId = null;
  playerSection.hidden = true;

  history.replaceState(
    null,
    "",
    window.location.pathname +
    window.location.search
  );

  $(".library-panel").scrollIntoView({
    behavior: "smooth"
  });
}

/* =========================================
   SAVED RESOURCES
   ========================================= */

function toggleSavedResource() {
  if (!currentResourceId) return;

  if (savedResources.includes(currentResourceId)) {
    savedResources = savedResources.filter(
      id => id !== currentResourceId
    );
  } else {
    savedResources.push(currentResourceId);
  }

  const success = saveList(SAVED_KEY, savedResources);

  renderSavedResources();
  updatePlayerButtons();

  $("#player-feedback").textContent = success
    ? "Your saved resources have been updated."
    : "Changes could not be saved in this browser.";
}

function renderSavedResources() {
  const container = $("#saved-resources");

  container.replaceChildren();

  if (savedResources.length === 0) {
    container.textContent =
      "No saved resources yet. Open a resource and click Save Resource.";
    return;
  }

  savedResources.forEach(id => {
    const item = getResource(id);
    if (!item) return;

    const row = document.createElement("div");
    row.className = "saved-row";

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.textContent = item.title;

    openButton.addEventListener("click", () =>
      openResource(item.id)
    );

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "mini-button";
    removeButton.textContent = "Remove";

    removeButton.addEventListener("click", () => {
      savedResources = savedResources.filter(
        value => value !== id
      );

      saveList(SAVED_KEY, savedResources);

      renderSavedResources();
      updatePlayerButtons();
    });

    row.append(openButton, removeButton);
    container.appendChild(row);
  });
}

/* =========================================
   BEDTIME ROUTINE BUILDER
   ========================================= */

function showRoutineMessage(message) {
  $("#routine-message").textContent = message;
}

function renderRoutine() {
  const container = $("#routine-items");
  container.replaceChildren();

  if (bedtimeRoutine.length === 0) {
    container.textContent =
      "Your routine is empty. Select a resource and click Add to Bedtime Routine.";
    return;
  }

  bedtimeRoutine.forEach((id, index) => {
    const item = getResource(id);
    if (!item) return;

    const row = document.createElement("div");
    row.className = "routine-row";

    const name = document.createElement("span");

    name.textContent =
      `${index + 1}. ${item.title} ` +
      `(${formatDuration(item.seconds)})`;

    const actions = document.createElement("div");
    actions.className = "inline-actions";

    const up = document.createElement("button");
    up.type = "button";
    up.className = "mini-button";
    up.textContent = "↑";
    up.title = "Move up";
    up.disabled = index === 0;

    up.addEventListener("click", () => {
      moveRoutineItem(index, -1);
    });

    const down = document.createElement("button");
    down.type = "button";
    down.className = "mini-button";
    down.textContent = "↓";
    down.title = "Move down";
    down.disabled = index === bedtimeRoutine.length - 1;

    down.addEventListener("click", () => {
      moveRoutineItem(index, 1);
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "mini-button";
    remove.textContent = "Remove";

    remove.addEventListener("click", () => {
      removeFromRoutine(id);
    });

    actions.append(up, down, remove);
    row.append(name, actions);

    container.appendChild(row);
  });
}

function toggleRoutineResource() {
  if (!currentResourceId) return;

  // Stop current sequence before changing its contents
  stopRoutine();

  if (bedtimeRoutine.includes(currentResourceId)) {
    bedtimeRoutine = bedtimeRoutine.filter(
      id => id !== currentResourceId
    );

    showRoutineMessage("Resource removed from routine.");
  } else {
    bedtimeRoutine.push(currentResourceId);
    showRoutineMessage("Resource added to routine.");
  }

  saveList(ROUTINE_KEY, bedtimeRoutine);

  renderRoutine();
  updatePlayerButtons();

  $("#player-feedback").textContent =
    "Your bedtime routine has been updated.";
}

function removeFromRoutine(id) {
  stopRoutine();

  bedtimeRoutine = bedtimeRoutine.filter(
    value => value !== id
  );

  saveList(ROUTINE_KEY, bedtimeRoutine);

  renderRoutine();
  updatePlayerButtons();

  showRoutineMessage("Resource removed from routine.");
}

function moveRoutineItem(index, direction) {
  const newIndex = index + direction;

  if (
    newIndex < 0 ||
    newIndex >= bedtimeRoutine.length
  ) {
    return;
  }

  stopRoutine();

  const first = bedtimeRoutine[index];
  bedtimeRoutine[index] = bedtimeRoutine[newIndex];
  bedtimeRoutine[newIndex] = first;

  saveList(ROUTINE_KEY, bedtimeRoutine);

  renderRoutine();
  showRoutineMessage("Routine order updated.");
}

function startRoutine() {
  if (!bedtimeRoutine.length) {
    showRoutineMessage(
      "Add a resource to your routine first."
    );
    return;
  }

  cancelTimer();

  routinePlaying = true;
  routineIndex = 0;

  playRoutineItem();
}

function playRoutineItem() {
  if (!routinePlaying) return;

  if (routineIndex >= bedtimeRoutine.length) {
    routinePlaying = false;

    showRoutineMessage(
      "Your bedtime routine has finished."
    );
    return;
  }

  const id = bedtimeRoutine[routineIndex];

  openResource(id, {
    fromRoutine: true
  });

  showRoutineMessage(
    `Playing ${routineIndex + 1} of ` +
    `${bedtimeRoutine.length}: ${getResource(id).title}`
  );
}

function nextRoutineItem() {
  if (!routinePlaying) return;

  routineIndex += 1;
  playRoutineItem();
}

function stopRoutine() {
  if (routinePlaying) {
    routinePlaying = false;
    routineIndex = 0;

    showRoutineMessage("Routine stopped.");
  }
}

/* =========================================
   SLEEP TIMER
   ========================================= */

function cancelTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
  }

  timerInterval = null;
  timerEndTime = 0;

  $("#timer-start").disabled = false;

  $("#timer-status").textContent =
    "Sleep timer is off";
}

function startTimer() {
  const minutes = Number($("#timer-minutes").value);

  if (!Number.isFinite(minutes) || minutes <= 0) {
    return;
  }

  cancelTimer();

  timerEndTime = Date.now() + minutes * 60000;

  $("#timer-start").disabled = true;

  function updateCountdown() {
    const secondsLeft = Math.max(
      0,
      Math.ceil((timerEndTime - Date.now()) / 1000)
    );

    if (secondsLeft === 0) {
      clearInterval(timerInterval);

      timerInterval = null;
      timerEndTime = 0;

      audioPlayer.pause();
      videoPlayer.pause();

      stopRoutine();

      $("#timer-start").disabled = false;
      $("#timer-status").textContent =
        "Timer finished — playback paused.";

      return;
    }

    $("#timer-status").textContent =
      "Playback will pause in " +
      formatDuration(secondsLeft);
  }

  timerInterval = setInterval(updateCountdown, 250);

  updateCountdown();
}

/* =========================================
   PERSONALIZED RECOMMENDATIONS
   ========================================= */

function calculateRecommendations() {
  const goal = $("#recommend-goal").value;
  const format = $("#recommend-format").value;

  const maxSeconds =
    Number($("#recommend-minutes").value) * 60;

  // Respect selected media format
  const available = resources.filter(item =>
    format === "any" || item.type === format
  );

  // Rank by preference match
  const ranked = available
    .map(item => {
      let score = 0;

      if (item.goals.includes(goal)) {
        score += 10;
      }

      if (item.seconds <= maxSeconds) {
        score += 5;
      }

      if (goal === "stress" && item.mood === "Stress Relief") {
        score += 3;
      }

      if (goal === "sounds" && item.category === "nature") {
        score += 3;
      }

      if (
        goal === "wind-down" &&
        item.mood === "Wind Down"
      ) {
        score += 3;
      }

      // Penalize duration exceeding user preference
      if (item.seconds > maxSeconds) {
        score -= (item.seconds - maxSeconds) / 120;
      }

      return { item, score };
    })
    .sort((a, b) =>
      b.score - a.score ||
      a.item.seconds - b.item.seconds
    );

  // Exact duration matches first
  const withinTime = ranked.filter(
    entry => entry.item.seconds <= maxSeconds
  );

  return {
    results: (
      withinTime.length ? withinTime : ranked
    ).slice(0, 3).map(entry => entry.item),

    usedLongerResources: withinTime.length === 0
  };
}

function renderRecommendations() {
  const container = $("#recommendation-results");
  container.replaceChildren();

  const { results, usedLongerResources } =
    calculateRecommendations();

  if (results.length === 0) {
    container.textContent =
      "No resources match this format.";
    return;
  }

  if (usedLongerResources) {
    const notice = document.createElement("p");

    notice.textContent =
      "No recordings fit your selected time exactly. " +
      "Here are the closest options. You can pause " +
      "a recording whenever you want.";

    container.appendChild(notice);
  }

  results.forEach(item => {
    const row = document.createElement("div");
    row.className = "recommend-row";

    const button = document.createElement("button");
    button.type = "button";

    button.textContent =
      item.title +
      " (" +
      formatDuration(item.seconds) +
      ")";

    button.addEventListener("click", () => {
      openResource(item.id);
    });

    row.appendChild(button);
    container.appendChild(row);
  });
}

/* =========================================
   EXAM WEEK RESOURCES
   ========================================= */

function renderExamRecommendations() {
  const container = $("#exam-recommendations");

  container.replaceChildren();

  const examIds = [
    "breathing",
    "nature",
    "quiet"
  ];

  examIds.forEach(id => {
    const item = getResource(id);
    if (!item) return;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "exam-item";

    button.textContent = "▶ " + item.title;

    button.addEventListener("click", () => {
      openResource(id);
    });

    container.appendChild(button);
  });
}

function showExamCollection() {
  clearFilters();

  const stressCheckbox = $(
    'input[name="mood"][value="Stress Relief"]'
  );

  if (stressCheckbox) {
    stressCheckbox.checked = true;
  }

  renderResources();

  $(".library-panel").scrollIntoView({
    behavior: "smooth"
  });
}

/* =========================================
   EVENT LISTENERS
   ========================================= */

function setupEvents() {

  // Category tabs
  $$(".category-tab").forEach(button => {
    button.addEventListener("click", () => {
      changeCategory(button.dataset.category);
    });
  });

  // Search
  $("#resource-search").addEventListener(
    "input",
    renderResources
  );

  // Sort
  $("#sort-resources").addEventListener(
    "change",
    renderResources
  );

  // Duration and mood filters
  $$('input[name="length"], input[name="mood"]')
    .forEach(input => {
      input.addEventListener(
        "change",
        renderResources
      );
    });

  // Clear filters
  $("#clear-filters").addEventListener(
    "click",
    clearFilters
  );

  // Exam collection
  $("#exam-collection").addEventListener(
    "click",
    showExamCollection
  );

  // Player
  $("#close-player").addEventListener(
    "click",
    closePlayer
  );

  // Favorite resource
  $("#save-resource").addEventListener(
    "click",
    toggleSavedResource
  );

  // Add resource to routine
  $("#add-routine").addEventListener(
    "click",
    toggleRoutineResource
  );

  // Start routine
  $("#start-routine").addEventListener(
    "click",
    startRoutine
  );

  // Stop routine
  $("#stop-routine").addEventListener(
    "click",
    () => {
      audioPlayer.pause();
      videoPlayer.pause();
      stopRoutine();
    }
  );

  // Sleep timer
  $("#timer-start").addEventListener(
    "click",
    startTimer
  );

  $("#timer-cancel").addEventListener(
    "click",
    cancelTimer
  );

  // Recommendations form
  $("#recommendation-form").addEventListener(
    "submit",
    event => {
      event.preventDefault();
      renderRecommendations();
    }
  );

  // Automatic routine progression
  audioPlayer.addEventListener(
    "ended",
    nextRoutineItem
  );

  videoPlayer.addEventListener(
    "ended",
    nextRoutineItem
  );

  // Show errors if a media file fails to load
  [audioPlayer, videoPlayer].forEach(player => {
    player.addEventListener("error", () => {
      if (!player.getAttribute("src")) return;

      $("#player-feedback").textContent =
        "This media file could not be loaded. " +
        "Please check its filename and location.";

      console.error(
        "Media failed to load:",
        player.getAttribute("src")
      );
    });
  });
}

/* =========================================
   INITIALIZE WEBSITE
   ========================================= */

function initialize() {
  setupEvents();

  renderResources();
  renderSavedResources();
  renderRoutine();
  renderRecommendations();
  renderExamRecommendations();

  // Read actual media durations
  detectMediaDurations();

  // Support opening links to resource IDs
  const id = window.location.hash.replace("#", "");

  if (getResource(id)) {
    openResource(id);
  }

  console.log("Sleep Resources initialized successfully");
}

initialize();
