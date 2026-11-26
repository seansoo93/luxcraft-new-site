/**
 * LuxCraft Design Consultation Landing Page — UX, Attribution & Conversion Tracking
 *
 * - Reuses existing GA4 (G-JMXJ9RTM2J) & Meta Pixel (1484098923039552) from /assets/js/analytics.js.
 * - Never sends PII (name, phone, email, message) to analytics platforms.
 * - Fires Lead / generate_lead strictly after confirmed server success (HTTP 200 + ok:true).
 * - Preserves UTM attribution across session and submits it with the consultation enquiry.
 */
(function () {
  'use strict';

  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const UTM_STORAGE_KEY = 'luxcraft_lp_utm_v1';

  /* ------------------------------------------------------------------------
     1. Safe Analytics Helpers (Zero PII)
     ------------------------------------------------------------------------ */
  function trackGA(eventName, params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params || {});
    }
  }

  function trackMeta(eventName, params, isCustom) {
    if (typeof window.fbq === 'function') {
      window.fbq(isCustom ? 'trackCustom' : 'track', eventName, params || {});
    }
  }

  /* ------------------------------------------------------------------------
     2. UTM Attribution Capture & Persistence
     ------------------------------------------------------------------------ */
  function captureAttribution() {
    const search = new URLSearchParams(window.location.search);
    let stored = {};

    try {
      stored = JSON.parse(sessionStorage.getItem(UTM_STORAGE_KEY) || '{}') || {};
    } catch (_) {
      stored = {};
    }

    let hasFreshUtm = false;
    const current = {};
    UTM_KEYS.forEach((key) => {
      const val = (search.get(key) || '').trim().slice(0, 120);
      if (val) {
        current[key] = val;
        hasFreshUtm = true;
      }
    });

    const merged = hasFreshUtm ? current : stored;

    try {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
    } catch (_) {
      // Ignore private browsing storage restrictions
    }

    return merged;
  }

  function deriveFriendlySource(utms) {
    const src = (utms.utm_source || '').toLowerCase();
    if (src.includes('ig') || src.includes('instagram') || src.includes('fb') || src.includes('facebook') || src.includes('meta')) {
      return 'Social Media (Facebook/Instagram/TikTok)';
    }
    if (src.includes('google')) {
      return 'Google Search';
    }
    return src ? `Campaign (${utms.utm_source})` : 'Consultation Landing Page';
  }

  /* ------------------------------------------------------------------------
     3. Optional Declarative A/B Variant Hook (Future Campaigns)
     ------------------------------------------------------------------------ */
  function applyDeclarativeVariants() {
    const config = window.LUXCRAFT_LP_VARIANTS;
    if (!config) return;
    const variantKey = new URLSearchParams(window.location.search).get('variant');
    if (!variantKey || !config[variantKey]) return;

    const variant = config[variantKey];
    Object.keys(variant).forEach((slot) => {
      const el = document.querySelector(`[data-ab="${slot}"]`);
      if (el && typeof variant[slot] === 'string') {
        el.textContent = variant[slot];
      }
    });

    trackGA('lp_variant_view', { variant_id: variantKey });
  }

  /* ------------------------------------------------------------------------
     4. Smooth Anchor Scrolling (Header Quick Links & In-Page CTAs)
     ------------------------------------------------------------------------ */
  function initSmoothAnchorScroll() {
    const header = document.querySelector('[data-lp-header]');
    const navLinks = Array.from(document.querySelectorAll('.lp-header__nav a[href^="#"]'));

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const hash = link.getAttribute('href');
        if (!hash || hash === '#') return;

        if (hash === '#top') {
          event.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          if (history.replaceState) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
          }
          return;
        }

        const target = document.querySelector(hash);
        if (!target) return;

        event.preventDefault();
        const headerOffset = header ? header.getBoundingClientRect().height + 12 : 76;
        const targetTop = target.getBoundingClientRect().top + window.scrollY - headerOffset;

        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth',
        });

        if (history.replaceState) {
          history.replaceState(null, '', hash);
        }
      });
    });

    // Subtle active state on header quick links while scrolling
    if (navLinks.length && 'IntersectionObserver' in window) {
      const sections = navLinks
        .map((a) => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
        .filter((item) => item.el);

      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              navLinks.forEach((l) => l.classList.remove('is-active'));
              const match = sections.find((s) => s.el === entry.target);
              if (match) match.link.classList.add('is-active');
            }
          });
        },
        { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
      );

      sections.forEach((s) => navObserver.observe(s.el));
    }
  }

  /* ------------------------------------------------------------------------
     5. Header Scroll State, Mobile Sticky CTA & Reveal Animations
     ------------------------------------------------------------------------ */
  function initScrollUI() {
    const header = document.querySelector('[data-lp-header]');
    const stickyBar = document.querySelector('[data-sticky-bar]');
    const hero = document.querySelector('[data-lp-hero]');
    const enquireSection = document.getElementById('enquire');

    const updateHeader = () => {
      if (!header) return;
      header.classList.toggle('is-scrolled', window.scrollY > 36);
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });

    // Mobile sticky CTA visibility: visible after hero, hidden while form is in view
    if (stickyBar && hero && enquireSection && 'IntersectionObserver' in window) {
      let heroVisible = true;
      let formVisible = false;

      const syncSticky = () => {
        stickyBar.classList.toggle('is-visible', !heroVisible && !formVisible);
      };

      const heroObserver = new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0].isIntersecting;
          syncSticky();
        },
        { threshold: 0.15 }
      );

      const formObserver = new IntersectionObserver(
        (entries) => {
          formVisible = entries[0].isIntersecting;
          syncSticky();
        },
        { threshold: 0.12 }
      );

      heroObserver.observe(hero);
      formObserver.observe(enquireSection);
    }

    // Subtle reveal animation respecting prefers-reduced-motion
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const reveals = document.querySelectorAll('.lp-reveal');
    if (prefersReduced || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-in'));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    reveals.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. Scroll Depth Tracking (25 / 50 / 75 / 90%)
     ------------------------------------------------------------------------ */
  function initScrollDepthTracking() {
    const thresholds = [25, 50, 75, 90];
    const fired = new Set();

    const checkDepth = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.round((window.scrollY / docHeight) * 100);
      thresholds.forEach((t) => {
        if (pct >= t && !fired.has(t)) {
          fired.add(t);
          trackGA('scroll_depth', {
            percent_scrolled: t,
            page_path: window.location.pathname,
          });
        }
      });
    };

    window.addEventListener('scroll', checkDepth, { passive: true });
  }

  /* ------------------------------------------------------------------------
     6. CTA, Project Pre-selection, WhatsApp & FAQ Event Tracking
     ------------------------------------------------------------------------ */
  function initInteractionTracking() {
    // Primary CTA clicks & optional project pre-selection
    document.querySelectorAll('[data-track-cta]').forEach((el) => {
      el.addEventListener('click', () => {
        const location = el.getAttribute('data-track-cta') || 'unknown';
        const preselectProject = el.getAttribute('data-preselect-project');

        trackGA('cta_click', {
          cta_location: location,
          cta_label: (el.textContent || '').trim().slice(0, 60),
        });

        if (preselectProject) {
          const targetRadio = document.querySelector(
            `input[name="project"][value="${CSS.escape(preselectProject)}"]`
          );
          if (targetRadio) {
            targetRadio.checked = true;
          }
        }
      });
    });

    // WhatsApp clicks
    document.querySelectorAll('[data-track-whatsapp]').forEach((el) => {
      el.addEventListener('click', () => {
        const location = el.getAttribute('data-track-whatsapp') || 'unknown';
        const person = el.getAttribute('data-wa-person') || 'general';
        trackGA('whatsapp_click', {
          click_location: location,
          contact_person: person,
        });
        trackMeta('Contact', { content_name: `whatsapp_${person}`, content_category: location });
      });
    });

    // FAQ objection engagement
    document.querySelectorAll('[data-track-faq]').forEach((details) => {
      details.addEventListener('toggle', () => {
        if (details.open) {
          trackGA('faq_expand', {
            faq_topic: details.getAttribute('data-track-faq') || 'unknown',
          });
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. Consultation Form Validation, Progressive Disclosure & Submission
     ------------------------------------------------------------------------ */
  function isValidSingaporePhone(val) {
    if (!val) return false;
    const clean = val.replace(/[\s\-\(\)\.]/g, '');
    const national = clean.replace(/^(?:\+65|0065|65)/, '');
    return /^[689]\d{7}$/.test(national);
  }

  function initConsultationForm(utms) {
    const form = document.querySelector('[data-lp-form]');
    if (!form) return;

    const nameInput = form.querySelector('input[name="name"]');
    const phoneInput = form.querySelector('input[name="phone"]');
    const privacyInput = form.querySelector('input[name="privacy"]');
    const submitBtn = form.querySelector('[data-submit-btn]');
    const statusBox = form.querySelector('[data-form-status]');
    const nameError = form.querySelector('[data-error="name"]');
    const phoneError = form.querySelector('[data-error="phone"]');
    const privacyError = form.querySelector('[data-error="privacy"]');
    const optionalToggle = form.querySelector('[data-optional-toggle]');
    const optionalFields = form.querySelector('[data-optional-fields]');
    const successPanel = document.querySelector('[data-form-success]');
    const formHeader = document.querySelector('[data-form-header]');

    // Populate hidden attribution fields
    UTM_KEYS.forEach((key) => {
      const hidden = form.querySelector(`input[name="${key}"]`);
      if (hidden && utms[key]) {
        hidden.value = utms[key];
      }
    });
    const sourceField = form.querySelector('input[name="source"]');
    if (sourceField) {
      sourceField.value = deriveFriendlySource(utms);
    }
    const landingField = form.querySelector('input[name="landing_page"]');
    if (landingField) {
      landingField.value = window.location.pathname;
    }

    // Progressive disclosure toggle for optional email / notes
    if (optionalToggle && optionalFields) {
      optionalToggle.addEventListener('click', () => {
        const isExpanded = optionalToggle.getAttribute('aria-expanded') === 'true';
        optionalToggle.setAttribute('aria-expanded', String(!isExpanded));
        optionalFields.hidden = isExpanded;
        optionalToggle.querySelector('[data-toggle-label]').textContent = isExpanded
          ? '+ Add email or floor plan notes (optional)'
          : '− Hide optional notes';
        if (!isExpanded) {
          trackGA('form_optional_expanded', { form_id: 'consultation_lp' });
        }
      });
    }

    // Form start & abandonment instrumentation (field names only, never values)
    let formStarted = false;
    let formSubmitted = false;
    let lastFieldTouched = 'none';
    let abandonReported = false;

    const markStarted = (fieldName) => {
      if (fieldName) lastFieldTouched = fieldName;
      if (!formStarted) {
        formStarted = true;
        trackGA('form_start', { form_id: 'consultation_lp' });
      }
    };

    form.addEventListener('focusin', (e) => {
      const target = e.target;
      if (target && target.name && target.name !== 'company_website') {
        markStarted(target.name);
      }
    });

    form.addEventListener('change', (e) => {
      const target = e.target;
      if (target && target.name && target.name !== 'company_website') {
        markStarted(target.name);
      }
    });

    const reportAbandonIfNeeded = () => {
      if (formStarted && !formSubmitted && !abandonReported) {
        abandonReported = true;
        trackGA('form_abandon', {
          form_id: 'consultation_lp',
          last_field: lastFieldTouched,
          transport_type: 'beacon',
        });
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        reportAbandonIfNeeded();
      }
    });
    window.addEventListener('pagehide', reportAbandonIfNeeded);

    // Inline error helpers
    const setFieldError = (inputEl, errorEl, msg) => {
      if (errorEl) {
        errorEl.textContent = msg || '';
        errorEl.classList.toggle('is-visible', Boolean(msg));
      }
      if (inputEl) {
        inputEl.classList.toggle('is-invalid', Boolean(msg));
        if (msg) {
          inputEl.setAttribute('aria-invalid', 'true');
        } else {
          inputEl.removeAttribute('aria-invalid');
        }
      }
    };

    const showStatusError = (htmlMessage) => {
      if (!statusBox) return;
      statusBox.innerHTML = htmlMessage;
      statusBox.hidden = false;
    };

    const clearStatusError = () => {
      if (!statusBox) return;
      statusBox.hidden = true;
      statusBox.textContent = '';
    };

    if (nameInput) {
      nameInput.addEventListener('input', () => {
        if (nameInput.value.trim()) setFieldError(nameInput, nameError, '');
      });
    }

    if (phoneInput) {
      phoneInput.addEventListener('input', () => {
        const v = phoneInput.value.trim();
        if (v === '' || isValidSingaporePhone(v)) {
          setFieldError(phoneInput, phoneError, '');
        }
      });
    }

    if (privacyInput) {
      privacyInput.addEventListener('change', () => {
        if (privacyInput.checked) setFieldError(privacyInput, privacyError, '');
      });
    }

    // Submit handler (real backend submission, never simulated)
    let isSubmitting = false;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting) return;

      clearStatusError();
      let firstInvalid = null;

      const nameVal = (nameInput?.value || '').trim();
      const phoneVal = (phoneInput?.value || '').trim();

      if (!nameVal) {
        setFieldError(nameInput, nameError, 'Please enter your name.');
        firstInvalid = firstInvalid || nameInput;
      } else {
        setFieldError(nameInput, nameError, '');
      }

      if (!phoneVal) {
        setFieldError(phoneInput, phoneError, 'Please enter your Singapore mobile number.');
        firstInvalid = firstInvalid || phoneInput;
      } else if (!isValidSingaporePhone(phoneVal)) {
        setFieldError(
          phoneInput,
          phoneError,
          'Please enter a valid 8-digit Singapore number starting with 6, 8, or 9.'
        );
        firstInvalid = firstInvalid || phoneInput;
      } else {
        setFieldError(phoneInput, phoneError, '');
      }

      if (!privacyInput?.checked) {
        setFieldError(privacyInput, privacyError, 'Please accept our Privacy Policy to continue.');
        firstInvalid = firstInvalid || privacyInput;
      } else {
        setFieldError(privacyInput, privacyError, '');
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      isSubmitting = true;
      const defaultBtnText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting Request…';
      }

      try {
        const formData = new FormData(form);
        const response = await fetch(form.getAttribute('action') || '/contact-submit.php', {
          method: 'POST',
          headers: {
            Accept: 'application/json',
          },
          body: formData,
        });

        let payload = null;
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          payload = await response.json();
        }

        if (response.ok && payload && payload.ok === true) {
          formSubmitted = true;

          // Collect non-PII categorical conversion parameters only
          const selectedProject = (formData.get('project') || 'unspecified').toString();
          const selectedBudget = (formData.get('budget') || 'unspecified').toString();
          const selectedTimeline = (formData.get('timeline') || 'unspecified').toString();
          const honeypotFilled = Boolean((formData.get('company_website') || '').toString().trim());

          if (!honeypotFilled) {
            trackGA('generate_lead', {
              form_id: 'consultation_lp',
              property_type: selectedProject,
              budget_range: selectedBudget,
              timeline_range: selectedTimeline,
              utm_source: utms.utm_source || '(direct)',
              utm_campaign: utms.utm_campaign || '(none)',
            });

            trackMeta('Lead', {
              content_name: 'design_consultation',
              content_category: selectedProject,
            });
          }

          // Transition to refined in-place confirmation
          form.hidden = true;
          if (formHeader) formHeader.hidden = true;
          if (successPanel) {
            successPanel.hidden = false;
            successPanel.focus({ preventScroll: false });
          }
        } else {
          const serverErrors = Array.isArray(payload?.errors) && payload.errors.length
            ? payload.errors.join(' ')
            : 'We could not submit your enquiry right now.';
          showStatusError(
            `${escapeHtml(serverErrors)} You may try again or <a href="https://wa.me/6583126212?text=Hi%20LuxCraft%2C%20I%27d%20like%20to%20book%20a%20design%20consultation." target="_blank" rel="noopener noreferrer">WhatsApp Shamim directly</a>.`
          );
          trackGA('form_submit_error', {
            form_id: 'consultation_lp',
            http_status: response.status,
          });
        }
      } catch (_) {
        showStatusError(
          'Unable to reach our server right now. Please try again in a moment, or <a href="https://wa.me/6583126212?text=Hi%20LuxCraft%2C%20I%27d%20like%20to%20book%20a%20design%20consultation." target="_blank" rel="noopener noreferrer">message our team on WhatsApp (+65 8312 6212)</a>.'
        );
        trackGA('form_submit_error', {
          form_id: 'consultation_lp',
          http_status: 0,
        });
      } finally {
        isSubmitting = false;
        if (submitBtn && !formSubmitted) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    const utms = captureAttribution();
    applyDeclarativeVariants();
    initSmoothAnchorScroll();
    initScrollUI();
    initScrollDepthTracking();
    initInteractionTracking();
    initConsultationForm(utms);
  });
})();
