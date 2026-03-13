const revealItems = document.querySelectorAll('[data-reveal]');

const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.14 }
);

for (const item of revealItems) {
  revealObserver.observe(item);
}

const path = window.location.pathname.replace(/\/$/, '');
const aliases = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/learning', 'learning.html'],
  ['/learning.html', 'learning.html'],
  ['/media', 'media.html'],
  ['/media.html', 'media.html'],
  ['/assistant', 'assistant.html'],
  ['/assistant.html', 'assistant.html']
]);

const activeHref = aliases.get(path || '/') || 'index.html';
for (const link of document.querySelectorAll('.nav-link')) {
  const href = link.getAttribute('href');
  if (href === activeHref) {
    link.classList.add('is-active');
  }
}

const homeLoader = document.querySelector('#home-loader');
const homeLoaderValue = document.querySelector('#home-loader-value');
const homeLoaderValueNumber = document.querySelector('.home-loader-value-number');
const homeLoaderFill = document.querySelector('#home-loader-fill');
const homeLoaderMeta = document.querySelector('.home-loader-meta');
const homeLoaderPlanet = document.querySelector('.home-loader-planet');
const homeMain = document.querySelector('.home-lei .page-main');
const homeLoaderSessionKey = 'home-loader-played';

if (homeLoader && homeLoaderValue && homeLoaderValueNumber && homeLoaderFill) {
  const hasPlayedInSession = (() => {
    try {
      return window.sessionStorage.getItem(homeLoaderSessionKey) === '1';
    } catch (error) {
      return false;
    }
  })();

  if (hasPlayedInSession) {
    homeLoader.classList.add('is-hidden', 'is-complete');
    if (homeMain) {
      homeMain.classList.add('is-entering', 'is-entered');
    }
  } else {
    let displayed = 0;
    const duration = 2600;
    const start = performance.now();
    const loaderStates = [
      'Establishing orbital link',
      'Indexing visual memory',
      'Booting AI assistant',
      'Rendering interface'
    ];

    const animateLoader = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = Math.min(100, Math.round(eased * 100));

      if (nextValue !== displayed) {
        displayed = nextValue;
        homeLoaderValueNumber.textContent = `${displayed}`;
        homeLoaderValueNumber.dataset.shadow = `${displayed}`;
        homeLoaderValue.classList.remove('is-ticking');
        void homeLoaderValue.offsetWidth;
        homeLoaderValue.classList.add('is-ticking');
        homeLoaderFill.style.width = `${displayed}%`;

        if (homeLoaderMeta) {
          const stateIndex = Math.min(loaderStates.length - 1, Math.floor((displayed / 100) * loaderStates.length));
          homeLoaderMeta.textContent = loaderStates[stateIndex];
        }

        if (homeLoaderPlanet) {
          homeLoaderPlanet.style.setProperty('--planet-progress', `${displayed / 100}`);
        }
      }

      if (progress < 1) {
        window.requestAnimationFrame(animateLoader);
        return;
      }

      try {
        window.sessionStorage.setItem(homeLoaderSessionKey, '1');
      } catch (error) {
        // Ignore storage errors and continue with the visual transition.
      }

      homeLoader.classList.add('is-complete');
      window.setTimeout(() => homeLoader.classList.add('is-fading'), 140);
      if (homeMain) {
        homeMain.classList.add('is-entering');
        window.setTimeout(() => homeMain.classList.add('is-entered'), 140);
      }
      window.setTimeout(() => {
        homeLoader.classList.add('is-hidden');
      }, 920);
    };

    window.requestAnimationFrame(animateLoader);
  }
}
const homePage = document.querySelector('.home-lei');
if (homePage) {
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
      easing: 0.26 - index * 0.024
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

  for (const selector of ['a', 'button', '.avatar-orb']) {
    for (const item of document.querySelectorAll(selector)) {
      item.addEventListener('mouseenter', () => {
        const isHeroButton = item.classList.contains('button');
        if (isHeroButton) {
          particle.classList.add('is-suppressed');
          for (const node of tailNodes) {
            node.element.classList.add('is-suppressed');
          }
          return;
        }

        particle.classList.add('is-active');
        for (const node of tailNodes) {
          node.element.classList.add('is-active');
        }
      });
      item.addEventListener('mouseleave', () => {
        particle.classList.remove('is-active');
        particle.classList.remove('is-suppressed');
        for (const node of tailNodes) {
          node.element.classList.remove('is-active');
          node.element.classList.remove('is-suppressed');
        }
      });
    }
  }

  const avatarOrb = document.querySelector('.avatar-orb');
  if (avatarOrb) {
    const breathAmplitude = 0.03;
    const hoverExtra = 0.09;
    const hoverMinimum = 1.12;
    const cycleDuration = 4800;
    const smoothing = 0.14;
    const twoPi = Math.PI * 2;

    let phase = 0;
    let desiredScale = 1;
    let renderedScale = 1;
    let hoverTarget = 1;
    let isHovering = false;
    let lastTick = performance.now();

    const applyAvatarState = () => {
      avatarOrb.style.setProperty('--avatar-scale', renderedScale.toFixed(4));
    };

    const syncBreathPhaseFromScale = () => {
      const normalized = Math.max(0, Math.min(1, (renderedScale - 1) / breathAmplitude));
      const cosine = Math.max(-1, Math.min(1, 1 - normalized * 2));
      phase = Math.acos(cosine);
    };

    const tickAvatar = (now) => {
      const delta = now - lastTick;
      lastTick = now;

      if (isHovering) {
        desiredScale = hoverTarget;
      } else {
        phase = (phase + (delta / cycleDuration) * twoPi) % twoPi;
        desiredScale = 1 + ((1 - Math.cos(phase)) * 0.5) * breathAmplitude;
      }

      renderedScale += (desiredScale - renderedScale) * smoothing;
      applyAvatarState();
      window.requestAnimationFrame(tickAvatar);
    };

    avatarOrb.addEventListener('mouseenter', () => {
      isHovering = true;
      hoverTarget = Math.max(renderedScale + hoverExtra, hoverMinimum);
      avatarOrb.classList.add('is-hovered');
    });

    avatarOrb.addEventListener('mouseleave', () => {
      isHovering = false;
      avatarOrb.classList.remove('is-hovered');
      syncBreathPhaseFromScale();
    });

    applyAvatarState();
    window.requestAnimationFrame(tickAvatar);
  }
}



const glossySelectors = [
  '.page-banner',
  '.note-card',
  '.showcase-wall',
  '.demo-panel',
  '.assistant-sidebar',
  '.assistant-shell',
  '.sidebar-block',
  '.chat-composer',
  '.message-bubble',
  '.home-hero',
  '.home-profile-card',
  '.home-summary',
  '.summary-intro',
  '.summary-metric',
  '.home-editorial',
  '.admin-dock',
  '.admin-section',
  '.avatar-orb'
];

for (const selector of glossySelectors) {
  for (const element of document.querySelectorAll(selector)) {
    element.addEventListener('mousemove', (event) => {
      const rect = element.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;
      element.style.setProperty('--gloss-x', `${x.toFixed(2)}%`);
      element.style.setProperty('--gloss-y', `${y.toFixed(2)}%`);
    });

    element.addEventListener('mouseleave', () => {
      element.style.setProperty('--gloss-x', '50%');
      element.style.setProperty('--gloss-y', '50%');
    });
  }
}
