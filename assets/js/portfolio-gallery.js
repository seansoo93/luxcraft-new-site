document.addEventListener('DOMContentLoaded', () => {
  const mediaBlocks = document.querySelectorAll('.portfolio-card__media[data-portfolio-images]');
  const cards = new Set();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  mediaBlocks.forEach((block) => {
    const rawImages = block.dataset.portfolioImages || '[]';
    let images;
    try {
      images = JSON.parse(rawImages);
    } catch {
      images = [];
    }

    if (!Array.isArray(images) || images.length === 0) {
      return;
    }

    const baseAlt = block.dataset.portfolioAlt || 'Portfolio image';
    let imageEl = block.querySelector('img');
    if (!imageEl) return;
    const photos = block.hasAttribute('data-responsive-photos') && window.portfolioPhotos;
    const prevBtn = block.querySelector('[data-portfolio-prev]');
    const nextBtn = block.querySelector('[data-portfolio-next]');

    let currentIndex = 0;
    let isAnimating = false;

    const normalizeIndex = (index) => ((index % images.length) + images.length) % images.length;

    const stepImage = async (delta) => {
      if (isAnimating) return;

      const nextIndex = normalizeIndex(currentIndex + delta);
      const nextSrc = images[nextIndex];
      if (nextIndex === currentIndex || typeof nextSrc !== 'string' || !nextSrc) return;

      isAnimating = true;
      const nextImage = imageEl.cloneNode(false);
      nextImage.loading = 'eager';
      nextImage.alt = `${baseAlt} — Image ${nextIndex + 1}`;
      if (photos) {
        nextImage.srcset = photos.srcset(nextSrc);
        nextImage.alt = photos.caption(baseAlt, window.galleryTags?.[nextSrc]);
        nextImage.removeAttribute('width');
        nextImage.removeAttribute('height');
      }
      nextImage.src = nextSrc;

      try {
        // Keep the current photo visible while the browser loads and decodes the next one.
        await nextImage.decode();
      } catch {
        isAnimating = false;
        return;
      }

      let animation;
      try {
        if (!reducedMotion.matches && typeof nextImage.animate === 'function') {
          nextImage.setAttribute('aria-hidden', 'true');
          nextImage.style.position = 'absolute';
          nextImage.style.inset = '0';
          imageEl.after(nextImage);

          // Reveal the decoded photo over the current one so the card never goes blank.
          animation = nextImage.animate(
            [
              { opacity: 0 },
              { opacity: 1 }
            ],
            { duration: 280, easing: 'ease-out', fill: 'both' }
          );
          await animation.finished;
        }
      } catch {
        // The decoded photo can still be displayed if animation is interrupted.
      } finally {
        imageEl.replaceWith(nextImage);
        animation?.cancel();
        nextImage.style.position = '';
        nextImage.style.inset = '';
        nextImage.removeAttribute('aria-hidden');
        imageEl = nextImage;
        currentIndex = nextIndex;
        block.dataset.portfolioCurrent = String(currentIndex);
        isAnimating = false;
      }
    };

    if (!imageEl.alt) imageEl.alt = baseAlt;
    block.dataset.portfolioCurrent = '0';

    if (images.length <= 1) {
      if (prevBtn) prevBtn.classList.add('hidden');
      if (nextBtn) nextBtn.classList.add('hidden');
      return;
    }

    const handlePrev = (event) => {
      event.preventDefault();
      event.stopPropagation();
      stepImage(-1);
    };

    const handleNext = (event) => {
      event.preventDefault();
      event.stopPropagation();
      stepImage(1);
    };

    prevBtn?.addEventListener('click', handlePrev);
    nextBtn?.addEventListener('click', handleNext);

    const card = block.closest('.portfolio-card');
    if (card) {
      cards.add(card);
    }
  });

  const mobileViewportQuery = window.matchMedia('(max-width: 1023px)');
  const coarsePointerQuery = window.matchMedia('(hover: none) and (pointer: coarse)');

  const hasTouchSupport = () =>
    coarsePointerQuery.matches ||
    (typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 0) ||
    'ontouchstart' in window;

  const shouldAnimateOnScroll = () => mobileViewportQuery.matches && hasTouchSupport();

  let observer = null;

  const setupObserver = () => {
    if (!shouldAnimateOnScroll()) {
      teardownObserver();
      cards.forEach((card) => card.classList.remove('is-nav-visible'));
      return;
    }

    if (observer) return;

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const { target } = entry;
          if (!(target instanceof HTMLElement)) return;
          if (entry.isIntersecting) {
            target.classList.add('is-nav-visible');
          } else {
            target.classList.remove('is-nav-visible');
          }
        });
      },
      {
        threshold: 0.4,
        rootMargin: '0px 0px -40% 0px',
      }
    );

    cards.forEach((card) => observer?.observe(card));
  };

  const teardownObserver = () => {
    if (!observer) return;
    observer.disconnect();
    observer = null;
  };

  setupObserver();

  const attachListener = (query) => {
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', setupObserver);
    } else if (typeof query.addListener === 'function') {
      query.addListener(setupObserver);
    } else {
      query.onchange = setupObserver;
    }
  };

  attachListener(mobileViewportQuery);
  attachListener(coarsePointerQuery);
});
