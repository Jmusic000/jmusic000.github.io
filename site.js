"use strict";
(() => {
  const isAndroid = navigator.userAgentData?.platform === 'Android' ||
    /\bAndroid\b/i.test(navigator.userAgent);
  if (isAndroid) {
    document.documentElement.classList.add('is-android');
    document.querySelectorAll('[data-image-instructions]').forEach((caption) => {
      caption.textContent = 'Click or tap an image to view larger.';
    });
    document.querySelectorAll('[data-android-viewer-label]').forEach((control) => {
      control.textContent = control.dataset.androidViewerLabel;
    });
    const installPanel = document.querySelector('.download-grid > .install-panel');
    if (installPanel) {
      const downloadLabel = 'Download and Install This App';
      installPanel.parentElement.prepend(installPanel);
      document.getElementById('download-title').textContent = 'How to Download and Install';
      const downloadButton = document.getElementById('apk-download');
      downloadButton.textContent = downloadLabel;
      downloadButton.before(document.querySelector('.download-visual'));
      installPanel.querySelector('li strong').textContent = downloadLabel;
    }

    const projectMenu = document.getElementById('menu');
    const projectsRow = document.querySelector('.menu-projects-link');
    const projectsLink = projectsRow?.querySelector('a');
    if (projectMenu && projectsLink) {
      const item = document.createElement('li');
      item.append(projectsLink);
      projectMenu.insertBefore(item, projectMenu.lastElementChild);
      projectsRow.hidden = true;
    }
  }

  const legacyFragments = {
    "top": "/banjo-head-tuning-helper/#top",
    "home": "/banjo-head-tuning-helper/#home",
    "hero-title": "/banjo-head-tuning-helper/#hero-title",
    "menu": "/banjo-head-tuning-helper/#menu",
    "project-menu-link": "/banjo-head-tuning-helper/#project-menu-link",
    "android-qr-panel": "/banjo-head-tuning-helper/#android-qr-panel",
    "how": "/about/",
    "how-title": "/about/#how-title",
    "iphone-note-title": "/about/#iphone-note-title",
    "screenshots": "/screenshots/",
    "screenshots-title": "/screenshots/#screenshots-title",
    "picture-viewer": "/screenshots/#picture-viewer",
    "close-viewer": "/screenshots/#close-viewer",
    "viewer-home": "/screenshots/#viewer-home",
    "viewer-stage": "/screenshots/#viewer-stage",
    "viewer-image": "/screenshots/#screenshots-title",
    "story": "/story/",
    "app-story-title": "/story/#app-story-title",
    "download": "/download/",
    "download-title": "/download/#download-title",
    "apk-download": "/download/#apk-download",
    "download-thanks": "/download/#download-thanks",
    "download-message": "/download/#download-message",
    "download-number": "/download/#download-number",
    "install": "/download/#install",
    "privacy": "/privacy/",
    "privacy-title": "/privacy/#privacy-title",
    "virus-section": "/security/",
    "virus-title": "/security/#virus-title",
    "share": "/share/",
    "share-title": "/share/#share-title",
    "share-page": "/share/#share-page",
    "share-address": "/share/#share-address",
    "share-status": "/share/#share-status",
    "view-summary": "/share/#view-summary",
    "view-count": "/share/#view-count",
    "download-summary": "/share/#download-summary",
    "download-count": "/share/#download-count",
    "contact": "/contact/",
    "contact-title": "/contact/#contact-title"
  };

  function followLegacyFragment() {
    if (location.pathname !== '/' && location.pathname !== '/index.html') return false;
    const fragment = location.hash.slice(1);
    if (!Object.hasOwn(legacyFragments, fragment)) return false;
    location.replace(legacyFragments[fragment]);
    return true;
  }

  if (followLegacyFragment()) return;
  window.addEventListener('hashchange', followLegacyFragment);

  let menuScrollFrame;
  const menuShortcut = document.getElementById('project-menu-link');
  menuShortcut?.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    scrollToMenu();
  });

  function scrollToMenu() {
    if (menuScrollFrame !== undefined) window.cancelAnimationFrame(menuScrollFrame);
    menuScrollFrame = undefined;

    const menu = document.getElementById('menu');
    const firstLink = menu.querySelector('a');
    const scrollRoot = document.scrollingElement;
    const start = scrollRoot.scrollTop;
    const { top } = menu.getBoundingClientRect();
    const margin = parseFloat(window.getComputedStyle(menu).scrollMarginTop) || 0;
    const end = Math.max(0, Math.min(start + top - margin, scrollRoot.scrollHeight - scrollRoot.clientHeight));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    firstLink.focus({ preventScroll: true });

    function finishScroll() {
      scrollRoot.scrollTop = end;
    }

    if (reduceMotion || start === end) {
      finishScroll();
      return;
    }

    let startedAt;
    function scrollFrame(time) {
      startedAt ??= time;
      const progress = (time - startedAt) / 1000;
      if (progress >= 1) {
        menuScrollFrame = undefined;
        finishScroll();
        return;
      }

      const eased = (1 - Math.cos(Math.PI * progress)) / 2;
      scrollRoot.scrollTop = start + (end - start) * eased;
      menuScrollFrame = window.requestAnimationFrame(scrollFrame);
    }
    menuScrollFrame = window.requestAnimationFrame(scrollFrame);
  }

  const viewer = document.getElementById('picture-viewer');
  if (typeof viewer?.showModal === 'function') {
    const viewerStage = document.getElementById('viewer-stage');
    const viewerCrop = viewerStage.querySelector('.viewer-crop');
    const closeViewer = document.getElementById('close-viewer');
    let lastTrigger;
    let returnPosition;
    let touchPointer;
    let zoomX = 0.5;
    let zoomY = 0.5;

    function magnify(x, y) {
      zoomX = Math.max(0, Math.min(1, x));
      zoomY = Math.max(0, Math.min(1, y));
      viewerStage.style.setProperty('--zoom-x', `${zoomX * 100}%`);
      viewerStage.style.setProperty('--zoom-y', `${zoomY * 100}%`);
      viewerStage.style.setProperty('--zoom-pan-x', 2 * zoomX - 1);
      viewerStage.classList.add('is-magnified');
    }

    function resetMagnification() {
      viewerStage.classList.remove('is-magnified', 'is-mouse-zoom');
      zoomX = zoomY = 0.5;
    }

    function magnifyAtPointer(event, tolerance = 0) {
      const bounds = viewerStage.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (event.pointerType === 'mouse' &&
          (x < -tolerance || x > bounds.width + tolerance ||
           y < -tolerance || y > bounds.height + tolerance)) {
        if (viewerStage.classList.contains('is-mouse-zoom')) resetMagnification();
        return;
      }
      viewerStage.classList.toggle('is-mouse-zoom', event.pointerType === 'mouse');
      magnify(x / bounds.width, y / bounds.height);
    }

    if (!isAndroid) {
      viewerStage.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') magnifyAtPointer(event);
      });
      viewer.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        const tolerance = viewerStage.classList.contains('is-mouse-zoom') ? 8 : 0;
        magnifyAtPointer(event, tolerance);
      });
      viewer.addEventListener('pointerleave', (event) => {
        if (event.pointerType === 'mouse' && viewerStage.classList.contains('is-mouse-zoom')) resetMagnification();
      });

      viewerStage.addEventListener('pointermove', (event) => {
        if (event.pointerId === touchPointer) magnifyAtPointer(event);
      });
      viewerStage.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'touch' || !event.isPrimary) return;
        touchPointer = event.pointerId;
        viewerStage.setPointerCapture(touchPointer);
        magnifyAtPointer(event);
      });
      viewerStage.addEventListener('lostpointercapture', (event) => {
        if (event.pointerId !== touchPointer) return;
        touchPointer = undefined;
        resetMagnification();
      });

      const arrowOffsets = new Map([
        ['ArrowLeft', [-0.1, 0]], ['ArrowRight', [0.1, 0]],
        ['ArrowUp', [0, -0.1]], ['ArrowDown', [0, 0.1]],
      ]);
      viewerStage.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === 'Enter') {
          event.preventDefault();
          if (event.repeat) return;
          if (viewerStage.classList.contains('is-magnified')) resetMagnification();
          else magnify(0.5, 0.5);
          return;
        }
        const offset = arrowOffsets.get(event.key);
        if (!offset) return;
        event.preventDefault();
        magnify(zoomX + offset[0], zoomY + offset[1]);
      });
      viewerStage.addEventListener('blur', () => {
        if (!viewerStage.matches(':hover') && touchPointer === undefined) resetMagnification();
      });
    } else {
      viewerStage.removeAttribute('tabindex');
      viewerStage.setAttribute('aria-label', 'Enlarged screenshot');
    }

    document.querySelectorAll('.screenshot-link').forEach((link) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
            event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        lastTrigger = link;
        returnPosition = [window.scrollX, window.scrollY];
        const viewerImage = new Image();
        viewerImage.src = link.href;
        viewerImage.alt = link.querySelector('img').alt;
        viewerImage.draggable = false;
        viewerCrop.replaceChildren(viewerImage);
        viewerStage.classList.toggle('long-shot', link.hasAttribute('data-long-shot'));
        viewer.showModal();
        closeViewer.focus();
        if (isAndroid && window.matchMedia('(orientation: landscape) and (max-height: 36rem)').matches) {
          viewer.scrollTop = 0;
        }
      });
    });
    closeViewer.addEventListener('click', () => viewer.close());
    document.getElementById('viewer-menu')?.addEventListener('click', () => viewer.close('menu'));
    viewer.addEventListener('close', () => {
      touchPointer = undefined;
      resetMagnification();
      viewerCrop.replaceChildren();
      if (viewer.returnValue === 'menu') {
        viewer.returnValue = '';
        scrollToMenu();
        return;
      }
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
      if (returnPosition) window.scrollTo(...returnPosition);
    });
    viewer.addEventListener('click', (event) => {
      if (event.target === viewer) viewer.close();
    });
  }

  const drumdialTransition = document.querySelector('.drumdial-transition');
  if (drumdialTransition && !isAndroid) {
    const lead = drumdialTransition.firstElementChild;
    const updateSpacing = () => {
      // Balance from the preceding paragraph's first line even when it wraps.
      drumdialTransition.style.setProperty('--drumdial-lead-height', `${lead.getBoundingClientRect().height}px`);
    };
    updateSpacing();
    new ResizeObserver(updateSpacing).observe(lead);
  }

  const shareButton = document.getElementById('share-page');
  if (shareButton) {
    const shareStatus = document.getElementById('share-status');
    shareButton.hidden = false;
    shareButton.addEventListener('click', async () => {
      shareStatus.textContent = '';
      try {
        await navigator.clipboard.writeText('https://jmusic000.github.io/');
        shareStatus.textContent = 'Link copied. You can paste it into a message to a friend.';
      } catch {
        shareStatus.textContent = 'Could not copy the link. You can copy it from the Jmusic entrance page address bar.';
      }
    });
  }

  document.getElementById('apk-download')?.addEventListener('click', () => {
    document.getElementById('download-message').hidden = false;
  });

  if (location.origin !== 'https://jmusic000.github.io') return;

  const counterService = 'https://banjo-head-tuning-helper-counters.banjoman1963.workers.dev';
  const viewers = document.getElementById('entrance-view-count');
  const entranceLoaded = location.pathname === '/' || location.pathname === '/index.html';
  const downloads = document.getElementById('download-count');

  if (viewers) {
    viewers.textContent = '\u2014';
    viewers.closest('dl')?.setAttribute('aria-label', 'Website activity');
  }
  if (downloads) downloads.textContent = '\u2014';
  const previewNote = document.querySelector('.counter-preview-note');
  if (previewNote) previewNote.hidden = true;

  async function counterRequest(path, method = 'GET') {
    try {
      const response = await fetch(counterService + path, {
        method, credentials: 'omit', cache: 'no-store', keepalive: method === 'POST',
      });
      if (response.ok) return await response.json();
    } catch {
      // Counter service failures leave the page and its download link usable.
    }
    return null;
  }

  function displayTotals(totals) {
    if (viewers && Number.isSafeInteger(totals?.views) && totals.views >= 0) {
      viewers.textContent = totals.views.toLocaleString();
    }
    if (downloads && Number.isSafeInteger(totals?.downloads) && totals.downloads >= 0) {
      downloads.textContent = totals.downloads.toLocaleString();
    }
  }

  if (entranceLoaded && viewers) {
    counterRequest('/view', 'POST').then(async (totals) => {
      displayTotals(totals ?? (viewers || downloads ? await counterRequest('/stats') : null));
    });
  } else if (viewers || downloads) {
    counterRequest('/stats').then(displayTotals);
  }

  document.getElementById('apk-download')?.addEventListener('click', () => {
    void counterRequest('/download', 'POST');
  });
})();
