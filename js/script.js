// Find our date picker inputs on the page
const startInput = document.getElementById('startDate');
const endInput = document.getElementById('endDate');

// Call the setupDateInputs function from dateRange.js
// This sets up the date pickers to:
// - Default to a range of 9 days (from 9 days ago to today)
// - Restrict dates to NASA's image archive (starting from 1995)
setupDateInputs(startInput, endInput);

const gallery = document.getElementById('gallery')
const getImagesButton = document.getElementById('getImagesBtn');
 const modal = document.getElementById('modal');
const modalImage = document.getElementById('modalImage');
const modalTitle = document.getElementById('modalTitle');
const modalDate = document.getElementById('modalDate');
const modalExplanation = document.getElementById('modalExplanation');
const modalClose = document.getElementById('modalClose');

//Config
const API_KEY = 'DEMO_KEY';
const BASE_URL = 'https://api.nasa.gov/planetary/apod';

let currentPhotos = [];

//Event
getImagesButton.addEventListener('click', handleSearch);

modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target.dataset.close !== undefined) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.hidden) closeModal();
});

//Main
async function handleSearch() {
  const startDate = startInput.value;
  const endDate = endInput.value;

  if (!startDate || !endDate) {
    showMessage('Please select both a start and end date.');
    return;
  }

  showMessage('🔄 Loading space photos…', true);
  getImagesButton.disabled = true;

  try {
    const photos = await fetchApod(startDate, endDate);
    currentPhotos = photos;
    renderGallery(photos);
  } catch (err) {
    showMessage(`Something went wrong: ${err.message}`);
  } finally {
    getImagesButton.disabled = false;
  }
}

//Fetch from NASA
async function fetchApod(startDate, endDate) {
  const url = `${BASE_URL}?api_key=${API_KEY}&start_date=${startDate}&end_date=${endDate}&thumbs=true`;
  const response = await fetch(url);

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const errData = await response.json();
      detail = errData.msg || errData.error?.message || detail;
    } catch (_) { /* ignore */ }
    throw new Error(`API error ${response.status}: ${detail}`);
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [data];
}

//Render
function renderGallery(photos) {
  clearGallery();

  if (!photos.length) {
    showMessage('No images found for that date range.');
    return;
  }

  photos.sort((a, b) => new Date(b.date) - new Date(a.date));

  const fragment = document.createDocumentFragment();
  photos.forEach((photo, index) => {
    fragment.appendChild(createCard(photo, index));
  });
  gallery.appendChild(fragment);
}

function createCard(photo, index) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'apod-card';
  card.dataset.index = String(index);
  card.addEventListener('click', () => openModal(index));

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'apod-media';

  if (photo.media_type === 'image') {
    const img = document.createElement('img');
    img.src = photo.hdurl || photo.url;
    img.alt = photo.title || 'Astronomy Picture of the Day';
    img.loading = 'lazy';
    mediaWrap.appendChild(img);
  } else if (photo.media_type === 'video') {
    if (photo.thumbnail_url) {
      const img = document.createElement('img');
      img.src = photo.thumbnail_url;
      img.alt = photo.title || 'APOD video';
      img.loading = 'lazy';
      mediaWrap.appendChild(img);

      const badge = document.createElement('span');
      badge.className = 'video-badge';
      badge.textContent = '▶ Video';
      mediaWrap.appendChild(badge);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'video-placeholder';
      placeholder.textContent = '📹 Video';
      mediaWrap.appendChild(placeholder);
    }
  }

  const content = document.createElement('div');
  content.className = 'apod-content';

  const title = document.createElement('h2');
  title.textContent = photo.title || 'Untitled';

  const date = document.createElement('p');
  date.className = 'apod-date';
  date.textContent = formatDate(photo.date);

  content.append(title, date);
  card.append(mediaWrap, content);
  return card;
}

//Modal
function openModal(index) {
  const photo = currentPhotos[index];
  if (!photo) return;

  modalImage.src = photo.hdurl || photo.url || photo.thumbnail_url || '';
  modalImage.alt = photo.title || 'Astronomy Picture of the Day';

  modalTitle.textContent = photo.title || 'Untitled';
  modalDate.textContent = formatDate(photo.date);
  modalExplanation.textContent = photo.explanation || '';

  modal.hidden = false;
  document.body.classList.add('modal-open');
  modalClose.focus();
}

function closeModal() {
  modal.hidden = true;
  document.body.classList.remove('modal-open');
  modalImage.removeAttribute('src');
}

//Helper function
function clearGallery() {
  gallery.innerHTML = '';
}

function showMessage(text, isLoading = false) {
  clearGallery();
  const msg = document.createElement('p');
  msg.className = isLoading ? 'message loading' : 'message';
  msg.textContent = text;
  gallery.appendChild(msg);
}

function formatDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  });
}