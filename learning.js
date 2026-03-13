const interactiveTiles = document.querySelectorAll('[data-glass-title]');
const overlay = document.getElementById('glass-expand-overlay');
const backdrop = document.getElementById('glass-expand-backdrop');
const expandCard = document.getElementById('glass-expand-card');
const expandContent = document.getElementById('glass-expand-content');
const expandClose = document.getElementById('glass-expand-close');


  const leftGrid = document.getElementById('glass-grid');
  const showcasePanel = document.getElementById('showcase');

  const syncLeftGridHeight = () => {
    if (!leftGrid || !showcasePanel) return;

    if (window.innerWidth <= 1120) {
      leftGrid.style.removeProperty('--left-tile-height');
      return;
    }

    const tiles = leftGrid.querySelectorAll('.glass-tile');
    if (!tiles.length) return;

    const gridStyles = window.getComputedStyle(leftGrid);
    const gap = parseFloat(gridStyles.rowGap || gridStyles.gap || '10') || 10;
    const showcaseHeight = showcasePanel.getBoundingClientRect().height;
    const tileHeight = Math.max(108, Math.floor((showcaseHeight - gap * (tiles.length - 1)) / tiles.length));
    leftGrid.style.setProperty('--left-tile-height', `${tileHeight}px`);
  };
const getGalleryImages = () => {
  const siteContent = window.__SITE_CONTENT__ || window.__SITE_CONTENT_CACHE__ || {};
  const gallery = siteContent.learning?.showcase?.gallery?.images;
  if (Array.isArray(gallery) && gallery.length) {
    return gallery;
  }
  return [
    {
      src: 'assets/success-card-1.svg',
      alt: '??? 1',
      title: '???? 1 ???',
      body: '?????????????????????????????????????'
    },
    {
      src: 'assets/success-card-2.svg',
      alt: '??? 2',
      title: '???? 2 ?????',
      body: '??????????????????????????????????????'
    },
    {
      src: 'assets/success-card-3.svg',
      alt: '??? 3',
      title: '???? 3 ?????',
      body: '???????????????????????????????????'
    },
    {
      src: 'assets/success-card-4.svg',
      alt: '??? 4',
      title: '???????',
      body: '??????????????????????????????????'
    }
  ];
};

if (interactiveTiles.length && overlay && backdrop && expandCard && expandContent && expandClose) {
  let activeTile = null;
  let isAnimating = false;
  let galleryZooming = false;
  let contentEnterTimer = null;

  const shellDuration = 300;
  const closeDuration = 220;
  const backdropDuration = 180;

  const cancelTimers = () => {
    if (contentEnterTimer) {
      window.clearTimeout(contentEnterTimer);
      contentEnterTimer = null;
    }
  };

  const cancelAnimations = () => {
    expandCard.getAnimations().forEach((animation) => animation.cancel());
    expandContent.getAnimations().forEach((animation) => animation.cancel());
    expandClose.getAnimations().forEach((animation) => animation.cancel());
    backdrop.getAnimations().forEach((animation) => animation.cancel());
  };

  const setCardFrame = (rect) => {
    expandCard.style.left = `${rect.left}px`;
    expandCard.style.top = `${rect.top}px`;
    expandCard.style.width = `${rect.width}px`;
    expandCard.style.height = `${rect.height}px`;
    expandCard.style.borderRadius = `${rect.radius || 34}px`;
  };

  const attachLiquidHighlight = (element) => {
    if (!element) return;

    const update = (event) => {
      const rect = element.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      element.style.setProperty('--liquid-x', `${x}%`);
      element.style.setProperty('--liquid-y', `${y}%`);
      element.classList.add('is-liquid-active');
    };

    const clear = () => {
      element.classList.remove('is-liquid-active');
    };

    element.addEventListener('pointermove', update);
    element.addEventListener('pointerenter', update);
    element.addEventListener('pointerleave', clear);
  };
  const renderTextContent = (tile) => {
    const kicker = tile.querySelector('.glass-tile-kicker')?.textContent || '';
    const label = tile.querySelector('.glass-tile-label')?.textContent || tile.dataset.glassTitle || '';
    const body = tile.dataset.glassBody || '';
    return `
      <div class="glass-expand-text">
        <span class="glass-tile-kicker glass-expand-kicker">${kicker}</span>
        <h2 class="glass-tile-label glass-expand-title">${label}</h2>
        <p class="glass-expand-body">${body}</p>
      </div>
    `;
  };

  const measureTextHeight = (tile, width) => {
    const probe = document.createElement('div');
    probe.className = 'glass-expand-card mode-text glass-expand-card-measure';
    probe.style.position = 'fixed';
    probe.style.left = '-9999px';
    probe.style.top = '0';
    probe.style.width = `${width}px`;
    probe.style.height = 'auto';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    probe.innerHTML = `<div class="glass-expand-content">${renderTextContent(tile)}</div>`;
    document.body.appendChild(probe);
    const measured = Math.ceil(probe.getBoundingClientRect().height);
    probe.remove();
    return measured;
  };

  const getExpandedRect = (tile) => {
    const kind = tile && tile.dataset ? tile.dataset.glassMediaKind || 'text' : 'text';

    if (kind === 'text') {
      const width = Math.min(640, window.innerWidth - 72);
      const measuredHeight = measureTextHeight(tile, width);
      const height = Math.min(Math.max(measuredHeight + 8, 220), window.innerHeight - 120);
      return {
        left: (window.innerWidth - width) / 2,
        top: Math.max(24, (window.innerHeight - height) / 2),
        width,
        height,
        radius: 34
      };
    }

    let width = Math.min(900, window.innerWidth - 28);
    let height = Math.min(700, window.innerHeight - 40);

    if (kind === 'video') {
      width = Math.min(820, window.innerWidth - 28);
      height = Math.min(700, window.innerHeight - 36);
    }

    return {
      left: (window.innerWidth - width) / 2,
      top: Math.max(16, (window.innerHeight - height) / 2),
      width,
      height,
      radius: 34
    };
  };

  const renderGalleryContent = () => {
    const items = getGalleryImages()
      .map(
        (item) => `
        <button class="glass-expand-gallery-item" type="button" data-gallery-src="${item.src}" data-gallery-alt="${item.alt}" data-gallery-title="${item.title}" data-gallery-body="${item.body}">
          <img src="${item.src}" alt="${item.alt}" />
        </button>
      `
      )
      .join('');

    return `
      <div class="glass-expand-gallery-wrap">
        <div class="glass-expand-gallery-grid">${items}</div>
        <div class="glass-expand-gallery-zoom" id="glass-expand-gallery-zoom" hidden>
          <button class="glass-expand-gallery-zoom-backdrop" type="button" aria-label="关闭图片查看"></button>
          <div class="glass-expand-gallery-zoom-sheet">
            <div class="glass-expand-gallery-zoom-copy">
              <span class="glass-expand-gallery-kicker">成果展示</span>
              <h3 class="glass-expand-gallery-title" id="glass-expand-gallery-zoom-title">阶段成果图片</h3>
              <p class="glass-expand-gallery-body" id="glass-expand-gallery-zoom-body">这里会展示当前选中图片的说明，后续你可以直接在后台替换成每张成果图对应的真实介绍。</p>
            </div>
            <div class="glass-expand-gallery-zoom-frame">
              <img id="glass-expand-gallery-zoom-image" src="" alt="" />
            </div>
          </div>
        </div>
      </div>
    `;
  };

  const renderImageViewer = (src, alt) => `
    <div class="glass-expand-image-viewer">
      <img src="${src}" alt="${alt || ''}" />
    </div>
  `;

  const renderVideoContent = (tile) => {
    const src = tile.dataset.glassMediaSrc || '';
    const poster = tile.dataset.glassMediaPoster || '';
    return `
      <div class="glass-expand-video-viewer">
        <video playsinline preload="metadata" muted loop autoplay ${poster ? `poster="${poster}"` : ''}>
          <source src="${src}" type="video/mp4" />
        </video>
      </div>
    `;
  };

  const closeGalleryZoom = () => {
    const zoom = expandContent.querySelector('#glass-expand-gallery-zoom');
    const image = expandContent.querySelector('#glass-expand-gallery-zoom-image');
    if (!zoom || zoom.hidden) return;
    galleryZooming = false;
    zoom.classList.remove('is-open');
    window.setTimeout(() => {
      zoom.hidden = true;
      if (image) {
        image.src = '';
        image.alt = '';
      }
    }, 180);
  };

  const openGalleryZoom = (item) => {
    const zoom = expandContent.querySelector('#glass-expand-gallery-zoom');
    const image = expandContent.querySelector('#glass-expand-gallery-zoom-image');
    const title = expandContent.querySelector('#glass-expand-gallery-zoom-title');
    const body = expandContent.querySelector('#glass-expand-gallery-zoom-body');
    if (!zoom || !image) return;
    galleryZooming = true;
    image.src = item.dataset.gallerySrc;
    image.alt = item.dataset.galleryAlt || '';
    if (title) title.textContent = item.dataset.galleryTitle || '阶段成果图片';
    if (body) {
      body.textContent =
        item.dataset.galleryBody ||
        '这里会展示当前选中图片的说明，后续你可以直接在后台替换成每张成果图对应的真实介绍。';
    }
    zoom.hidden = false;
    requestAnimationFrame(() => zoom.classList.add('is-open'));
  };

  const bindGalleryInteractions = () => {
    const items = expandContent.querySelectorAll('.glass-expand-gallery-item');
    const zoom = expandContent.querySelector('#glass-expand-gallery-zoom');
    const zoomBackdrop = expandContent.querySelector('.glass-expand-gallery-zoom-backdrop');
    const zoomFrame = expandContent.querySelector('.glass-expand-gallery-zoom-frame');

    items.forEach((item) => {
      item.addEventListener('click', (event) => {
        event.stopPropagation();
        openGalleryZoom(item);
      });
    });

    zoomBackdrop?.addEventListener('click', (event) => {
      event.stopPropagation();
      closeGalleryZoom();
    });

    zoom?.addEventListener('click', (event) => {
      if (event.target === zoom) closeGalleryZoom();
    });

    zoomFrame?.addEventListener('click', (event) => {
      event.stopPropagation();
    });
  };

  const fillExpandedContent = (tile) => {
    const kind = tile.dataset.glassMediaKind || 'text';
    galleryZooming = false;
    expandCard.classList.remove('mode-text', 'mode-gallery', 'mode-image', 'mode-video');

    if (kind === 'gallery') {
      expandCard.classList.add('mode-gallery');
      expandContent.innerHTML = renderGalleryContent();
      bindGalleryInteractions();
      return;
    }

    if (kind === 'video') {
      expandCard.classList.add('mode-video');
      expandContent.innerHTML = renderVideoContent(tile);
      return;
    }

    if (kind === 'image') {
      expandCard.classList.add('mode-image');
      expandContent.innerHTML = renderImageViewer(tile.dataset.glassMediaSrc || '', tile.dataset.glassMediaAlt || '');
      return;
    }

    expandCard.classList.add('mode-text');
    expandContent.innerHTML = renderTextContent(tile);
  };

  const animateBackdropIn = () => {
    backdrop.style.opacity = '0';
    backdrop.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: backdropDuration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
  };

  const animateBackdropOut = () => {
    backdrop.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 140, easing: 'ease-out', fill: 'forwards' }
    );
  };

  const animateContentIn = () => {
    cancelTimers();
    expandContent.style.opacity = '0';
    expandClose.style.opacity = '0';
    contentEnterTimer = window.setTimeout(() => {
      expandContent.animate(
        [
          { opacity: 0, transform: 'translateY(14px) scale(0.992)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' }
        ],
        { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
      );
      expandClose.animate(
        [
          { opacity: 0, transform: 'scale(0.92)' },
          { opacity: 1, transform: 'scale(1)' }
        ],
        { duration: 180, easing: 'ease-out', fill: 'forwards' }
      );
    }, 110);
  };

  const animateContentOut = () => {
    cancelTimers();
    expandContent.animate(
      [
        { opacity: 1, transform: 'translateY(0) scale(1)' },
        { opacity: 0, transform: 'translateY(6px) scale(0.996)' }
      ],
      { duration: 90, easing: 'ease-in', fill: 'forwards' }
    );
    expandClose.animate(
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0.6, transform: 'scale(0.92)' }
      ],
      { duration: 90, easing: 'ease-in', fill: 'forwards' }
    );
  };

  const getDelta = (fromRect, toRect) => ({
    dx: fromRect.left - toRect.left,
    dy: fromRect.top - toRect.top,
    sx: fromRect.width / toRect.width,
    sy: fromRect.height / toRect.height
  });

  const runShellAnimation = (fromRect, toRect, opening) => {
    const delta = getDelta(fromRect, toRect);
    const fromTransform = `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.sx}, ${delta.sy})`;
    const toTransform = 'translate3d(0, 0, 0) scale(1, 1)';

    return expandCard.animate(
      opening
        ? [
            { transform: fromTransform, opacity: 0.96 },
            { transform: toTransform, opacity: 1 }
          ]
        : [
            { transform: toTransform, opacity: 1 },
            { transform: fromTransform, opacity: 0.98 }
          ],
      {
        duration: opening ? shellDuration : closeDuration,
        easing: opening ? 'cubic-bezier(0.2, 0.9, 0.22, 1)' : 'cubic-bezier(0.2, 0.85, 0.22, 1)',
        fill: 'forwards'
      }
    );
  };

  const finishClose = () => {
    overlay.hidden = true;
    expandCard.classList.remove('mode-text', 'mode-gallery', 'mode-image', 'mode-video');
    expandContent.innerHTML = '';
    expandContent.style.opacity = '';
    expandClose.style.opacity = '';
    if (activeTile) {
      activeTile.classList.remove('is-expanded-source');
      activeTile = null;
    }
    galleryZooming = false;
    isAnimating = false;
  };

  const closeExpanded = () => {
    if (galleryZooming) {
      closeGalleryZoom();
      return;
    }
    if (!activeTile || isAnimating) return;
    isAnimating = true;
    cancelAnimations();
    const sourceRect = activeTile.getBoundingClientRect();
    const targetRect = getExpandedRect(activeTile);
    setCardFrame(targetRect);
    animateContentOut();
    animateBackdropOut();
    const shell = runShellAnimation(sourceRect, targetRect, false);
    shell.finished.catch(() => {}).finally(() => finishClose());
  };

  const openExpanded = (tile) => {
    if (isAnimating) return;
    isAnimating = true;
    activeTile = tile;
    activeTile.classList.add('is-expanded-source');
    cancelAnimations();
    fillExpandedContent(tile);

    const sourceRect = tile.getBoundingClientRect();
    const targetRect = getExpandedRect(tile);
    setCardFrame(targetRect);

    overlay.hidden = false;
    animateBackdropIn();
    animateContentIn();
    const shell = runShellAnimation(sourceRect, targetRect, true);
    shell.finished.catch(() => {}).finally(() => {
      isAnimating = false;
    });
  };

  interactiveTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
      if (tile.classList.contains('is-expanded-source')) return;
      openExpanded(tile);
    });
  });

  document.querySelectorAll('.glass-media-tile, .learning-showcase').forEach(attachLiquidHighlight);
  attachLiquidHighlight(expandCard);

  backdrop.addEventListener('click', closeExpanded);
  expandClose.addEventListener('click', closeExpanded);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.hidden) {
      if (galleryZooming) {
        closeGalleryZoom();
        return;
      }
      closeExpanded();
    }
  });

  window.addEventListener('resize', () => {
    syncLeftGridHeight();
    if (activeTile && !overlay.hidden && !isAnimating) {
      setCardFrame(getExpandedRect(activeTile));
    }
  });

  syncLeftGridHeight();
  window.addEventListener('load', syncLeftGridHeight);
  requestAnimationFrame(() => requestAnimationFrame(syncLeftGridHeight));

  if (typeof ResizeObserver !== 'undefined' && showcasePanel) {
    const showcaseObserver = new ResizeObserver(() => syncLeftGridHeight());
    showcaseObserver.observe(showcasePanel);
  }
}





const learningCursorHost = document.querySelector('.learning-page-workbench');
if (learningCursorHost && !document.querySelector('.cursor-particle')) {
  const particle = document.createElement('div');
  particle.className = 'cursor-particle';
  document.body.appendChild(particle);

  const tailNodes = Array.from({ length: 6 }, (_, index) => {
    const node = document.createElement('div');
    node.className = 'cursor-tail-node';
    node.style.setProperty('--tail-size', `${16 - index * 2}px`);
    node.style.setProperty('--tail-opacity', `${0.3 - index * 0.032}`);
    document.body.appendChild(node);
    return {
      element: node,
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.5,
      easing: 0.18 - index * 0.018
    };
  });

  let targetX = window.innerWidth * 0.5;
  let targetY = window.innerHeight * 0.5;
  let currentX = targetX;
  let currentY = targetY;
  let particleVisible = false;

  const moveParticle = () => {
    currentX += (targetX - currentX) * 0.24;
    currentY += (targetY - currentY) * 0.24;
    particle.style.transform = `translate(${currentX}px, ${currentY}px)`;

    let leaderX = currentX;
    let leaderY = currentY;

    for (const node of tailNodes) {
      node.x += (leaderX - node.x) * node.easing;
      node.y += (leaderY - node.y) * node.easing;
      node.element.style.transform = `translate(${node.x}px, ${node.y}px)`;
      leaderX = node.x;
      leaderY = node.y;
    }

    window.requestAnimationFrame(moveParticle);
  };

  window.requestAnimationFrame(moveParticle);

  window.addEventListener('mousemove', (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
    if (!particleVisible) {
      particleVisible = true;
      particle.classList.add('is-visible');
      for (const node of tailNodes) {
        node.element.classList.add('is-visible');
      }
    }
  });

  learningCursorHost.querySelectorAll('.nav-link, .glass-tile, .glass-media-tile, .glass-expand-close').forEach((item) => {
    item.addEventListener('mouseenter', () => {
      particle.classList.add('is-active');
      for (const node of tailNodes) {
        node.element.classList.add('is-active');
      }
    });

    item.addEventListener('mouseleave', () => {
      particle.classList.remove('is-active');
      for (const node of tailNodes) {
        node.element.classList.remove('is-active');
      }
    });
  });
}

const showcaseParams = new URLSearchParams(window.location.search);
const showcaseTarget = showcaseParams.get('showcase');
if (showcaseTarget) {
  const openShowcaseTarget = () => {
    const selector = showcaseTarget === 'video' ? '.glass-media-tile-video' : '.glass-media-tile-gallery';
    const target = document.querySelector(selector);
    if (!target || !overlay || !overlay.hidden) return;
    target.click();
  };

  window.addEventListener('load', () => {
    window.setTimeout(openShowcaseTarget, 180);
  }, { once: true });
}
