import { renderNavbar } from './navbar.js';
import { resources } from './resources-data.js';
renderNavbar('resources.html');

const $ = (selector) => document.querySelector(selector);
const grid = $('#resources-grid');
const relatedGrid = $('#related-resources');
const audio = $('#audio-player');
const video = $('#video-player');
const playerSection = $('#player-section');
let category = 'all';
let currentId = null;
const saved = new Set();
const routine = new Set();

function durationText(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
function cardHTML(item) {
  return `<button type="button" class="library-card" data-resource="${item.id}" aria-label="Open ${item.title}">
    <span class="library-image" style="background-image:url('${item.image}')"><span class="length-tag">${durationText(item.seconds)} loop</span></span>
    <strong>${item.title}</strong><span class="type-label">${item.type === 'video' ? '▶ Video' : '♫ Audio'} · ${item.mood}</span>
  </button>`;
}
function filteredResources() {
  const query = $('#resource-search').value.toLowerCase().trim();
  const lengths = [...document.querySelectorAll('input[name="length"]:checked')].map(el => el.value);
  const moods = [...document.querySelectorAll('input[name="mood"]:checked')].map(el => el.value);
  const filtered = resources.filter(item => {
    const categoryMatch = category === 'all' || item.type === category || item.category === category;
    const length = item.seconds < 600 ? 'short' : item.seconds <= 1200 ? 'medium' : 'long';
    return categoryMatch && (!query || `${item.title} ${item.description} ${item.mood}`.toLowerCase().includes(query)) &&
      (!lengths.length || lengths.includes(length)) && (!moods.length || moods.includes(item.mood));
  });
  if ($('#sort-resources').value === 'title') filtered.sort((a, b) => a.title.localeCompare(b.title));
  if ($('#sort-resources').value === 'duration') filtered.sort((a, b) => a.seconds - b.seconds);
  return filtered;
}
function renderGrid() {
  const filtered = filteredResources();
  grid.innerHTML = filtered.map(cardHTML).join('');
  $('#empty-message').hidden = filtered.length !== 0;
  $('#results-count').textContent = `Showing ${filtered.length} ${filtered.length === 1 ? 'resource' : 'resources'}`;
}
function selectCategory(value) {
  category = value;
  document.querySelectorAll('.category-tab').forEach(tab => {
    const active = tab.dataset.category === value;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', String(active));
  });
  renderGrid();
}
function stopMedia() {
  audio.pause(); video.pause();
  audio.removeAttribute('src'); video.removeAttribute('src');
  audio.load(); video.load();
}
function showResource(id, updateHash = true) {
  const item = resources.find(resource => resource.id === id);
  if (!item) return;
  stopMedia();
  currentId = item.id;
  $('#player-title').textContent = item.title;
  $('#player-description').textContent = item.description;
  $('#player-type').textContent = item.type === 'video' ? 'Video' : 'Audio';
  $('#player-art').src = item.image;
  $('#player-art').alt = `${item.title} artwork`;
  audio.hidden = item.type !== 'audio';
  video.hidden = item.type !== 'video';
  $('#player-art').hidden = item.type === 'video';
  const target = item.type === 'video' ? video : audio;
  target.src = item.file;
  target.load();
  $('#save-resource').textContent = saved.has(item.id) ? '♥ Saved Resource' : '♡ Save Resource';
  $('#add-routine').textContent = routine.has(item.id) ? '✓ Added to Bedtime Routine' : '+ Add to Bedtime Routine';
  $('#player-feedback').textContent = '';
  relatedGrid.innerHTML = resources.filter(r => r.id !== item.id).slice(0, 3).map(cardHTML).join('');
  playerSection.hidden = false;
  if (updateHash) window.history.replaceState(null, '', `#${item.id}`);
  playerSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  playerSection.focus({ preventScroll: true });
}
function closePlayer() {
  stopMedia(); currentId = null; playerSection.hidden = true;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  $('.library-panel').scrollIntoView({ behavior: 'smooth' });
}
// Delegation works for the library and the player recommendations.
document.addEventListener('click', event => {
  const card = event.target.closest('[data-resource]');
  if (card) showResource(card.dataset.resource);
});
document.querySelectorAll('.category-tab').forEach(tab => tab.addEventListener('click', () => selectCategory(tab.dataset.category)));
$('#resource-search').addEventListener('input', renderGrid);
$('#sort-resources').addEventListener('change', renderGrid);
document.querySelectorAll('input[name="length"], input[name="mood"]').forEach(input => input.addEventListener('change', renderGrid));
$('#clear-filters').addEventListener('click', () => {
  $('#resource-search').value = '';
  document.querySelectorAll('input[name="length"], input[name="mood"]').forEach(input => input.checked = false);
  $('#sort-resources').value = 'featured';
  selectCategory('all');
});
$('#exam-collection').addEventListener('click', () => {
  $('#resource-search').value = '';
  document.querySelectorAll('input[name="length"], input[name="mood"]').forEach(input => input.checked = false);
  $('#sort-resources').value = 'featured';
  selectCategory('all');
  document.querySelector('input[name="mood"][value="Stress Relief"]').checked = true;
  renderGrid(); $('.library-panel').scrollIntoView({ behavior: 'smooth' });
});
$('#exam-recommendations').innerHTML = ['breathing', 'nature', 'quiet'].map(id => {
  const item = resources.find(resource => resource.id === id);
  return `<button type="button" class="exam-item" data-resource="${id}">▶ ${item.title}</button>`;
}).join('');
$('#close-player').addEventListener('click', closePlayer);
$('#save-resource').addEventListener('click', () => {
  if (!currentId) return;
  if (saved.has(currentId)) saved.delete(currentId); else saved.add(currentId);
  $('#save-resource').textContent = saved.has(currentId) ? '♥ Saved Resource' : '♡ Save Resource';
  $('#player-feedback').textContent = 'Saved selection is available during this page visit.';
});
$('#add-routine').addEventListener('click', () => {
  if (!currentId) return;
  if (routine.has(currentId)) routine.delete(currentId); else routine.add(currentId);
  $('#add-routine').textContent = routine.has(currentId) ? '✓ Added to Bedtime Routine' : '+ Add to Bedtime Routine';
  $('#player-feedback').textContent = 'Bedtime Routine is a prototype-only selection; it is not stored after refresh.';
});
window.addEventListener('hashchange', () => {
  const id = window.location.hash.slice(1);
  if (resources.some(r => r.id === id)) showResource(id, false);
  else if (!id && currentId) closePlayer();
});
renderGrid();
const hashId = window.location.hash.slice(1);
if (resources.some(r => r.id === hashId)) showResource(hashId, false);
