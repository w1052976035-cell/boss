const contentChannel = 'site-content-live';
const broadcast = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(contentChannel) : null;
let lastContentSignature = '';
let refreshTimer = null;

function getStaticContentCache() {
  return window.__SITE_CONTENT_CACHE__ || null;
}

function buildApiCandidates(path) {
  const bases = [];
  if (window.location.protocol !== 'file:' && window.location.origin && window.location.origin !== 'null') {
    bases.push(window.location.origin);
  }
  bases.push('http://127.0.0.1:3000', 'http://localhost:3000');
  return [...new Set(bases)].map((base) => `${base}${path}`);
}

async function fetchJsonWithFallback(path, options = {}) {
  let lastError = null;
  for (const url of buildApiCandidates(path)) {
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.json();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('Unable to reach API');
}

async function loadSiteContent() {
  try {
    return await fetchJsonWithFallback('/api/site-content', { cache: 'no-store' });
  } catch (error) {
    const cached = getStaticContentCache();
    if (cached) {
      return cached;
    }
    throw error;
  }
}

function setText(id, value) {
  const node = document.getElementById(id);
  if (node && typeof value === 'string') {
    node.textContent = value;
  }
}

function setLink(id, config) {
  const node = document.getElementById(id);
  if (!node || !config) return;
  if (config.label) node.textContent = config.label;
  if (config.href) node.setAttribute('href', config.href);
}

function renderNav(site) {
  const nav = document.querySelector('.nav-links');
  if (!nav || !site?.nav) return;
  nav.innerHTML = site.nav
    .filter((item) => item.href !== 'admin.html' || document.body.classList.contains('admin-page'))
    .map((item) => `<a class="nav-link" href="${item.href}">${item.label}</a>`)
    .join('');
}

function renderHome(content) {
  if (!document.body.classList.contains('home-page')) return;
  setText('loader-label', content.home.loaderLabel);
  setText('loader-meta', content.home.loaderMeta);
  setText('home-kicker', content.home.heroKicker);

  const title = document.getElementById('home-title');
  if (title && Array.isArray(content.home.titleLines)) {
    title.innerHTML = content.home.titleLines
      .map((line, index) => `<span${index === content.home.titleLines.length - 1 ? ' class="lei-title-accent"' : ''}>${line}</span>`)
      .join('');
  }

  const avatar = document.getElementById('home-avatar');
  if (avatar && content.home.avatarSrc) {
    avatar.setAttribute('src', content.home.avatarSrc);
  }

  setText('home-lead', content.home.lead);
  setLink('home-primary', content.home.primaryButton);
  setLink('home-secondary', content.home.secondaryButton);
  setText('home-footer', content.home.footer);
}

function renderLearning(content) {
  if (!document.body.classList.contains('learning-page')) return;

  const cards = Array.isArray(content.learning?.cards) ? content.learning.cards : [];
  const tiles = document.querySelectorAll('#glass-grid .glass-tile');
  tiles.forEach((tile, index) => {
    const card = cards[index];
    if (!card) return;
    tile.dataset.glassTitle = card.title || '';
    tile.dataset.glassBody = card.body || '';
    const chip = tile.querySelector('.glass-tile-chip');
    const kicker = tile.querySelector('.glass-tile-kicker');
    const label = tile.querySelector('.glass-tile-label');
    if (chip) chip.textContent = card.index || String(index + 1).padStart(2, '0');
    if (kicker) kicker.textContent = card.kicker || '';
    if (label) label.textContent = card.title || '';
  });

  const showcase = content.learning?.showcase || {};
  const showcaseKicker = document.querySelector('#showcase .glass-showcase-kicker');
  if (showcaseKicker && typeof showcase.kicker === 'string') showcaseKicker.textContent = showcase.kicker;

  const gallery = showcase.gallery || {};
  const galleryTile = document.querySelector('.glass-media-tile-gallery');
  if (galleryTile) {
    galleryTile.dataset.glassTitle = gallery.title || '??????';
    const chip = galleryTile.querySelector('.glass-media-chip');
    const strong = galleryTile.querySelector('.glass-media-summary strong');
    const summary = galleryTile.querySelector('.glass-media-summary span');
    if (chip) chip.textContent = gallery.chip || '??';
    if (strong) strong.textContent = gallery.title || '?????';
    if (summary) summary.textContent = gallery.summary || '';

    const images = Array.isArray(gallery.images) ? gallery.images : [];
    const imageNodes = galleryTile.querySelectorAll('img');
    imageNodes.forEach((img, index) => {
      const item = images[index];
      if (!item) return;
      img.src = item.src;
      img.alt = item.alt || '';
    });
  }

  const video = showcase.video || {};
  const videoTile = document.querySelector('.glass-media-tile-video');
  if (videoTile) {
    videoTile.dataset.glassTitle = video.title || '??????';
    videoTile.dataset.glassMediaSrc = video.src || '';
    videoTile.dataset.glassMediaPoster = video.poster || '';
    const chip = videoTile.querySelector('.glass-media-chip');
    const cover = videoTile.querySelector('.glass-media-preview-video-cover img');
    const strong = videoTile.querySelector('.glass-media-video-copy strong');
    const summary = videoTile.querySelector('.glass-media-video-copy span');
    if (chip) chip.textContent = video.chip || '??';
    if (cover && video.poster) {
      cover.src = video.poster;
      cover.alt = video.title || '??????';
    }
    if (strong) strong.textContent = video.title || '???? 3 ????';
    if (summary) summary.textContent = video.summary || '';
  }
}

function renderMedia(content) {
  if (!document.body.classList.contains('media-page')) return;
  setText('media-kicker', content.media.bannerKicker);
  setText('media-title', content.media.title);
  setText('media-intro', content.media.intro);
  setText('media-gallery-tag', content.media.galleryTag);
  setText('media-gallery-title', content.media.galleryTitle);
  setText('media-gallery-note', content.media.galleryNote);
  setText('media-video-tag', content.media.videoTag);
  setText('media-video-title', content.media.videoTitle);
  setText('media-video-description', content.media.videoDescription);
  setText('media-video-note', content.media.videoNote);
  setText('media-footer', content.media.footer);

  const gallery = document.getElementById('media-gallery-grid');
  if (gallery && Array.isArray(content.media.galleryImages)) {
    gallery.innerHTML = content.media.galleryImages
      .map((item) => `<div class="${item.className}"><img src="${item.src}" alt="${item.alt}" /></div>`)
      .join('');
  }

  const source = document.getElementById('media-video-source');
  const video = document.getElementById('media-video');
  if (source && video && content.media.videoSrc) {
    source.setAttribute('src', content.media.videoSrc);
    video.load();
  }
  if (video && content.media.videoPoster) {
    video.setAttribute('poster', content.media.videoPoster);
  }
}

function renderAssistant(content) {
  if (!document.body.classList.contains('assistant-page')) return;
  setText('assistant-live-title', content.assistant.assistantTitle);
  setText('assistant-welcome-message', content.assistant.welcomeMessage);
  setText('assistant-status-hint', content.assistant.statusHint);
  setText('assistant-footer', content.assistant.footer);

  const avatar = document.getElementById('assistant-avatar');
  if (avatar && content.assistant.avatarSrc) {
    avatar.setAttribute('src', content.assistant.avatarSrc);
  }

  const textarea = document.getElementById('question');
  if (textarea) {
    textarea.setAttribute('placeholder', content.assistant.placeholder || '');
  }

  const submit = document.querySelector('#qa-form button[type="submit"]');
  if (submit && content.assistant.submitLabel) {
    submit.textContent = content.assistant.submitLabel;
  }
}

function renderSiteContent(content) {
  const signature = JSON.stringify(content);
  lastContentSignature = signature;
  window.__SITE_CONTENT__ = content;
  renderNav(content.site);
  renderHome(content);
  renderLearning(content);
  renderMedia(content);
  renderAssistant(content);
}

async function refreshSiteContent(force = false) {
  try {
    const content = await loadSiteContent();
    const signature = JSON.stringify(content);
    if (force || signature !== lastContentSignature) {
      renderSiteContent(content);
    }
  } catch (error) {
    console.error('内容加载失败：', error);
  }
}

function startLiveRefresh() {
  if (window.location.protocol === 'file:') return;
  if (refreshTimer) window.clearInterval(refreshTimer);
  refreshTimer = window.setInterval(() => {
    refreshSiteContent(false);
  }, 2000);
}

if (broadcast) {
  broadcast.addEventListener('message', (event) => {
    if (event.data?.type === 'site-content:update' && event.data.payload) {
      renderSiteContent(event.data.payload);
    }
  });
}

window.addEventListener('storage', (event) => {
  if (event.key === 'site-content:update' && event.newValue) {
    try {
      const payload = JSON.parse(event.newValue);
      renderSiteContent(payload);
    } catch (error) {
      console.error(error);
    }
  }
});

window.addEventListener('focus', () => {
  if (window.location.protocol !== 'file:') {
    refreshSiteContent(false);
  }
});
document.addEventListener('visibilitychange', () => {
  if (window.location.protocol !== 'file:' && document.visibilityState === 'visible') {
    refreshSiteContent(false);
  }
});

const initialCache = getStaticContentCache();
if (initialCache) {
  renderSiteContent(initialCache);
}
refreshSiteContent(!initialCache);
startLiveRefresh();


