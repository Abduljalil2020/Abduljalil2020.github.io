(function () {
  var STORAGE_THEME_KEY = 'clinicTheme';
  var STORAGE_REDUCED_MOTION_KEY = 'clinicReducedMotion';
  var STORAGE_CLINIC_NAME_KEY = 'clinicName';
  var STORAGE_REVIEW_MODE_KEY = 'clinicReviewMode';
  var DEFAULT_CLINIC_NAME = 'عيادة الدكتور إبراهيم عبد الجليل';

  var themes = Array.isArray(window.CLINIC_THEMES) ? window.CLINIC_THEMES : [];
  if (!themes.length) {
    throw new Error('ClinicTheme: window.CLINIC_THEMES must be loaded before engine.js');
  }

  function safeGetStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Ignore storage errors in restricted contexts
    }
  }

  function findThemeById(id) {
    if (!id) return null;
    for (var i = 0; i < themes.length; i++) {
      if (themes[i].id === id) return themes[i];
    }
    return null;
  }

  function resolveInitialTheme() {
    var params = new URLSearchParams(window.location.search);
    var urlTheme = findThemeById(params.get('theme'));
    if (urlTheme) return urlTheme;

    var storedTheme = findThemeById(safeGetStorage(STORAGE_THEME_KEY));
    if (storedTheme) return storedTheme;

    return themes[0];
  }

  function hexToRgbTriplet(value) {
    if (!value) return '0 0 0';
    var trimmed = String(value).trim();
    if (/^\d{1,3}\s+\d{1,3}\s+\d{1,3}$/.test(trimmed)) return trimmed;

    var hex = trimmed.replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return '0 0 0';

    var r = parseInt(hex.slice(0, 2), 16);
    var g = parseInt(hex.slice(2, 4), 16);
    var b = parseInt(hex.slice(4, 6), 16);
    return r + ' ' + g + ' ' + b;
  }

  function formatFontStack(fontValue, fallback) {
    if (!fontValue) return fallback;
    var trimmed = String(fontValue).trim();
    if (trimmed.indexOf(',') !== -1) return trimmed;
    var unquoted = trimmed.replace(/^["']|["']$/g, '');
    return '"' + unquoted + '", ' + fallback;
  }

  function buildIconCssHref(family) {
    var cleanFamily = (family || 'Material Symbols Outlined').trim().replace(/\s+/g, '+');
    return 'https://fonts.googleapis.com/css2?family=' + cleanFamily + ':wght,FILL@100..700,0..1&display=block';
  }

  function injectStylesheet(id, href) {
    if (!href) return;
    var existing = document.getElementById(id);
    if (existing) {
      existing.setAttribute('href', href);
      return;
    }
    var link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  function isReducedMotionActive() {
    if (safeGetStorage(STORAGE_REDUCED_MOTION_KEY) === '1') return true;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function applyMotionTokens(theme) {
    var root = document.documentElement;
    var motion = (theme && theme.motion) || {};
    var reduced = isReducedMotionActive();
    var pageMotion = reduced ? 'none' : (motion.page || 'slide');

    root.style.setProperty('--m-dur', reduced ? '0ms' : ((motion.duration != null ? motion.duration : 220) + 'ms'));
    root.style.setProperty('--m-ease', motion.easing || 'cubic-bezier(0.2, 0, 0, 1)');
    root.style.setProperty('--m-stagger', reduced ? '0ms' : ((motion.stagger != null ? motion.stagger : 45) + 'ms'));
    root.style.setProperty('--m-dist', reduced ? '0px' : ((motion.distance != null ? motion.distance : 10) + 'px'));
    root.style.setProperty('--m-state-dur', reduced ? '0ms' : ((motion.stateDuration != null ? motion.stateDuration : 120) + 'ms'));
    root.style.setProperty('--m-state-ease', motion.stateEasing || 'ease-out');
    root.style.setProperty('--m-exit-dur', reduced ? '0ms' : ((motion.exitDuration != null ? motion.exitDuration : 150) + 'ms'));
    root.style.setProperty('--m-exit-ease', motion.exitEasing || 'cubic-bezier(0.3, 0, 1, 1)');
    root.setAttribute('data-motion', pageMotion);
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    var colors = theme.colors || {};
    var colorKeys = Object.keys(colors);
    for (var i = 0; i < colorKeys.length; i++) {
      var token = colorKeys[i];
      root.style.setProperty('--c-' + token, hexToRgbTriplet(colors[token]));
    }

    var fonts = theme.fonts || {};
    root.style.setProperty('--font-display', formatFontStack(fonts.display, 'sans-serif'));
    root.style.setProperty('--font-body', formatFontStack(fonts.body, 'sans-serif'));
    root.style.setProperty('--font-mono', formatFontStack(fonts.mono, 'monospace'));

    var icons = theme.icons || {};
    var iconFamily = (icons.family || 'Material Symbols Outlined').replace(/^["']|["']$/g, '');
    root.style.setProperty('--icon-font', '"' + iconFamily + '"');
    root.style.setProperty('--icon-fill', String(icons.fill != null ? icons.fill : 0));
    root.style.setProperty('--icon-wght', String(icons.wght != null ? icons.wght : 400));

    var radius = theme.radius || {};
    root.style.setProperty('--r-sm', radius.sm || '8px');
    root.style.setProperty('--r-default', radius.DEFAULT || '12px');
    root.style.setProperty('--r-md', radius.md || '16px');
    root.style.setProperty('--r-lg', radius.lg || '20px');
    root.style.setProperty('--r-xl', radius.xl || '28px');

    var shadow = theme.shadow || {};
    root.style.setProperty('--sh-sm', shadow.sm || '0 1px 2px 0 rgb(0 0 0 / 0.05)');
    root.style.setProperty('--sh-md', shadow.md || '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)');
    root.style.setProperty('--sh-lg', shadow.lg || '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)');

    root.setAttribute('data-theme', theme.id);
    applyMotionTokens(theme);

    injectStylesheet('clinic-theme-fonts', fonts.href);
    injectStylesheet('clinic-theme-icons', icons.href || buildIconCssHref(iconFamily));
  }

  function configureTailwind() {
    globalThis.tailwind = globalThis.tailwind || {};
    globalThis.tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          colors: {
            'warning': 'rgb(var(--c-warning) / <alpha-value>)',
            'on-warning': 'rgb(var(--c-on-warning) / <alpha-value>)',
            'warning-container': 'rgb(var(--c-warning-container) / <alpha-value>)',
            'on-warning-container': 'rgb(var(--c-on-warning-container) / <alpha-value>)',
            'success': 'rgb(var(--c-success) / <alpha-value>)',
            'on-success': 'rgb(var(--c-on-success) / <alpha-value>)',
            'success-container': 'rgb(var(--c-success-container) / <alpha-value>)',
            'on-success-container': 'rgb(var(--c-on-success-container) / <alpha-value>)',
            'light-primary': 'rgb(var(--c-primary) / <alpha-value>)',
            'light-on-primary': 'rgb(var(--c-on-primary) / <alpha-value>)',
            'light-primary-container': 'rgb(var(--c-primary-container) / <alpha-value>)',
            'light-on-primary-container': 'rgb(var(--c-on-primary-container) / <alpha-value>)',
            'light-secondary': 'rgb(var(--c-secondary) / <alpha-value>)',
            'light-on-secondary': 'rgb(var(--c-on-secondary) / <alpha-value>)',
            'light-secondary-container': 'rgb(var(--c-secondary-container) / <alpha-value>)',
            'light-on-secondary-container': 'rgb(var(--c-on-secondary-container) / <alpha-value>)',
            'light-tertiary': 'rgb(var(--c-tertiary) / <alpha-value>)',
            'light-on-tertiary': 'rgb(var(--c-on-tertiary) / <alpha-value>)',
            'light-tertiary-container': 'rgb(var(--c-tertiary-container) / <alpha-value>)',
            'light-on-tertiary-container': 'rgb(var(--c-on-tertiary-container) / <alpha-value>)',
            'light-error': 'rgb(var(--c-error) / <alpha-value>)',
            'light-on-error': 'rgb(var(--c-on-error) / <alpha-value>)',
            'light-error-container': 'rgb(var(--c-error-container) / <alpha-value>)',
            'light-on-error-container': 'rgb(var(--c-on-error-container) / <alpha-value>)',
            'light-background': 'rgb(var(--c-background) / <alpha-value>)',
            'light-on-background': 'rgb(var(--c-on-background) / <alpha-value>)',
            'light-surface': 'rgb(var(--c-surface) / <alpha-value>)',
            'light-surface-dim': 'rgb(var(--c-surface-dim) / <alpha-value>)',
            'light-surface-bright': 'rgb(var(--c-surface-bright) / <alpha-value>)',
            'light-surface-container-lowest': 'rgb(var(--c-surface-container-lowest) / <alpha-value>)',
            'light-surface-container-low': 'rgb(var(--c-surface-container-low) / <alpha-value>)',
            'light-surface-container': 'rgb(var(--c-surface-container) / <alpha-value>)',
            'light-surface-container-high': 'rgb(var(--c-surface-container-high) / <alpha-value>)',
            'light-surface-container-highest': 'rgb(var(--c-surface-container-highest) / <alpha-value>)',
            'light-on-surface': 'rgb(var(--c-on-surface) / <alpha-value>)',
            'light-surface-variant': 'rgb(var(--c-surface-variant) / <alpha-value>)',
            'light-on-surface-variant': 'rgb(var(--c-on-surface-variant) / <alpha-value>)',
            'light-outline': 'rgb(var(--c-outline) / <alpha-value>)',
            'light-outline-variant': 'rgb(var(--c-outline-variant) / <alpha-value>)',
            'light-inverse-surface': 'rgb(var(--c-inverse-surface) / <alpha-value>)',
            'light-inverse-on-surface': 'rgb(var(--c-inverse-on-surface) / <alpha-value>)',
            'light-inverse-primary': 'rgb(var(--c-inverse-primary) / <alpha-value>)',
          },
          borderRadius: {
            'sm': 'var(--r-sm)',
            'DEFAULT': 'var(--r-default)',
            'md': 'var(--r-md)',
            'lg': 'var(--r-lg)',
            'xl': 'var(--r-xl)',
            'full': '9999px',
          },
          boxShadow: {
            'sm': 'var(--sh-sm)',
            'DEFAULT': 'var(--sh-sm)',
            'md': 'var(--sh-md)',
            'lg': 'var(--sh-lg)',
          },
          spacing: {
            'gutter-xs': '4px',
            'gutter-sm': '8px',
            'gutter-md': '16px',
            'gutter-lg': '24px',
            'gutter-xl': '32px',
            'section': '40px',
            'page-margin': '24px',
          },
          fontFamily: {
            'display': ['var(--font-display)'],
            'headline': ['var(--font-display)'],
            'title': ['var(--font-display)'],
            'body': ['var(--font-body)'],
            'label': ['var(--font-body)'],
            'mono': ['var(--font-mono)'],
          },
          fontSize: {
            'display-xl': ['72px', { lineHeight: '80px', letterSpacing: '0px', fontWeight: '700' }],
            'display-xl-mobile': ['32px', { lineHeight: '40px', letterSpacing: '0px', fontWeight: '700' }],
            'display-lg': ['40px', { lineHeight: '48px', letterSpacing: '0px', fontWeight: '700' }],
            'display-lg-mobile': ['28px', { lineHeight: '36px', letterSpacing: '0px', fontWeight: '700' }],
            'headline-lg': ['28px', { lineHeight: '36px', letterSpacing: '0px', fontWeight: '700' }],
            'headline-md': ['22px', { lineHeight: '30px', letterSpacing: '0px', fontWeight: '700' }],
            'headline-sm': ['18px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '600' }],
            'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '600' }],
            'body-lg': ['16px', { lineHeight: '26px', letterSpacing: '0px', fontWeight: '400' }],
            'body-md': ['14px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '400' }],
            'body-sm': ['12px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '400' }],
            'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '600' }],
            'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0px', fontWeight: '600' }],
            'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0px', fontWeight: '600' }],
            'mono-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '600' }],
          },
          transitionDuration: {
            'state-change': 'var(--m-state-dur)',
            'surface-enter': 'var(--m-dur)',
            'surface-exit': 'var(--m-exit-dur)',
          },
          transitionDelay: {
            'state-change': '0ms',
            'surface-enter': '0ms',
            'surface-exit': '0ms',
          },
          transitionTimingFunction: {
            'state-change': 'var(--m-state-ease)',
            'surface-enter': 'var(--m-ease)',
            'surface-exit': 'var(--m-exit-ease)',
          },
        },
      },
    };
  }

  var activeTheme = resolveInitialTheme();
  applyTheme(activeTheme);
  configureTailwind();

  function applySavedClinicName() {
    var saved = safeGetStorage(STORAGE_CLINIC_NAME_KEY);
    var name = (saved && saved.trim()) ? saved.trim() : DEFAULT_CLINIC_NAME;
    var nodes = document.querySelectorAll('[data-clinic-name]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = name;
    }
    return name;
  }

  function resolveAppRelativePath(targetFromAppRoot) {
    var scripts = document.getElementsByTagName('script');
    for (var i = 0; i < scripts.length; i++) {
      var src = scripts[i].getAttribute('src') || '';
      if (src.indexOf('theme/engine.js') !== -1) {
        var prefix = src.slice(0, src.indexOf('theme/engine.js'));
        return prefix + targetFromAppRoot;
      }
    }
    return '../' + targetFromAppRoot;
  }

  function mountReviewSwitcher() {
    if (safeGetStorage(STORAGE_REVIEW_MODE_KEY) === '0') return;
    if (!document.body || document.getElementById('clinic-review-widget')) return;

    var wrap = document.createElement('div');
    wrap.id = 'clinic-review-widget';
    wrap.className = 'clinic-review-widget';

    var popover = document.createElement('div');
    popover.id = 'clinic-review-popover';
    popover.className = 'clinic-review-popover';
    popover.hidden = true;
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-label', 'تبديل المظهر السريع');

    var header = document.createElement('div');
    header.className = 'clinic-review-header';
    var title = document.createElement('span');
    title.textContent = 'معاينة المظهر';
    var settingsLink = document.createElement('a');
    settingsLink.href = resolveAppRelativePath('desktop-settings/Settings.html');
    settingsLink.className = 'clinic-review-link';
    settingsLink.textContent = 'الإعدادات';
    header.appendChild(title);
    header.appendChild(settingsLink);
    popover.appendChild(header);

    var listEl = document.createElement('div');
    listEl.className = 'clinic-review-list';
    for (var i = 0; i < themes.length; i++) {
      (function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        var isActive = t.id === activeTheme.id;
        btn.className = 'clinic-review-item' + (isActive ? ' is-active' : '');

        var swatch = document.createElement('span');
        swatch.className = 'clinic-review-swatch';
        swatch.style.backgroundColor = (t.colors && t.colors.primary) || 'rgb(var(--c-primary))';

        var label = document.createElement('span');
        label.className = 'clinic-review-name';
        label.textContent = t.name;

        btn.appendChild(swatch);
        btn.appendChild(label);

        if (t.status === 'draft') {
          var badge = document.createElement('span');
          badge.className = 'clinic-review-badge';
          badge.textContent = 'مسودة';
          btn.appendChild(badge);
        }

        if (isActive) {
          var check = document.createElement('span');
          check.className = 'material-symbols-outlined clinic-review-check';
          check.textContent = 'check';
          btn.appendChild(check);
        }

        btn.addEventListener('click', function () {
          window.ClinicTheme.set(t.id);
        });
        listEl.appendChild(btn);
      })(themes[i]);
    }
    popover.appendChild(listEl);

    var footer = document.createElement('div');
    footer.className = 'clinic-review-footer';
    var motionBtn = document.createElement('button');
    motionBtn.type = 'button';
    motionBtn.className = 'clinic-review-motion-btn';
    function syncMotionLabel() {
      var reduced = safeGetStorage(STORAGE_REDUCED_MOTION_KEY) === '1';
      motionBtn.textContent = reduced ? 'تقليل الحركة: مفعّل' : 'تقليل الحركة: متوقف';
    }
    syncMotionLabel();
    motionBtn.addEventListener('click', function () {
      var next = safeGetStorage(STORAGE_REDUCED_MOTION_KEY) !== '1';
      window.ClinicTheme.setReducedMotion(next);
      syncMotionLabel();
    });
    footer.appendChild(motionBtn);
    popover.appendChild(footer);

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'clinic-review-fab';
    fab.setAttribute('aria-label', 'تبديل المظهر للمراجعة');
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('title', 'تبديل المظهر');
    var icon = document.createElement('span');
    icon.className = 'material-symbols-outlined';
    icon.textContent = 'palette';
    fab.appendChild(icon);

    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = popover.hidden;
      popover.hidden = !open;
      fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', function (e) {
      if (!popover.hidden && !wrap.contains(e.target)) {
        popover.hidden = true;
        fab.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !popover.hidden) {
        popover.hidden = true;
        fab.setAttribute('aria-expanded', 'false');
      }
    });

    wrap.appendChild(popover);
    wrap.appendChild(fab);
    document.body.appendChild(wrap);
  }

  document.addEventListener('DOMContentLoaded', function () {
    applySavedClinicName();
    mountReviewSwitcher();
  });

  // Cross-document View Transitions back/reduced-motion integration (no-op in browsers without support)
  window.addEventListener('pagereveal', function (e) {
    try {
      var motionMode = document.documentElement.getAttribute('data-motion');
      if (motionMode === 'none') {
        if (e && e.viewTransition && typeof e.viewTransition.skipTransition === 'function') {
          e.viewTransition.skipTransition();
        }
        return;
      }
      var navType = window.navigation && window.navigation.activation && window.navigation.activation.navigationType;
      if (navType === 'traverse') {
        document.documentElement.setAttribute('data-vt-dir', 'back');
        if (e && e.viewTransition && e.viewTransition.types && typeof e.viewTransition.types.add === 'function') {
          e.viewTransition.types.add('back');
        }
      } else {
        document.documentElement.removeAttribute('data-vt-dir');
      }
    } catch (_) {}
  });

  window.addEventListener('pageswap', function (e) {
    try {
      if (document.documentElement.getAttribute('data-motion') === 'none') {
        if (e && e.viewTransition && typeof e.viewTransition.skipTransition === 'function') {
          e.viewTransition.skipTransition();
        }
        return;
      }
      var navType = e && e.activation && e.activation.navigationType;
      if (navType === 'traverse') {
        document.documentElement.setAttribute('data-vt-dir', 'back');
        if (e && e.viewTransition && e.viewTransition.types && typeof e.viewTransition.types.add === 'function') {
          e.viewTransition.types.add('back');
        }
      } else {
        document.documentElement.removeAttribute('data-vt-dir');
      }
    } catch (_) {}
  });

  // Reusable Bottom Sheet controller
  function bindBottomSheet(backdropId) {
    var backdrop = document.getElementById(backdropId);
    if (!backdrop) return null;
    var panel = backdrop.querySelector('.clinic-sheet-panel');
    var handle = backdrop.querySelector('.clinic-sheet-handle');
    var closeBtns = backdrop.querySelectorAll('[data-sheet-close]');
    var dragStartY = null;
    var dragDeltaY = 0;

    function open() {
      backdrop.hidden = false;
      if (panel) panel.style.transform = '';
      window.requestAnimationFrame(function () {
        backdrop.classList.add('is-open');
      });
    }

    function close() {
      backdrop.classList.remove('is-open');
      if (panel) panel.style.transform = '';
      var reduced = document.documentElement.getAttribute('data-motion') === 'none' || isReducedMotionActive();
      var delay = reduced ? 0 : 240;
      window.setTimeout(function () {
        if (!backdrop.classList.contains('is-open')) {
          backdrop.hidden = true;
        }
      }, delay);
    }

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) close();
    });

    for (var i = 0; i < closeBtns.length; i++) {
      closeBtns[i].addEventListener('click', close);
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !backdrop.hidden) close();
    });

    if (panel) {
      var dragTarget = handle || panel;
      dragTarget.addEventListener('pointerdown', function (e) {
        dragStartY = e.clientY;
        dragDeltaY = 0;
        panel.classList.add('is-dragging');
        if (dragTarget.setPointerCapture) {
          try { dragTarget.setPointerCapture(e.pointerId); } catch (_) {}
        }
      });

      dragTarget.addEventListener('pointermove', function (e) {
        if (dragStartY === null) return;
        dragDeltaY = Math.max(0, e.clientY - dragStartY);
        panel.style.transform = 'translateY(' + dragDeltaY + 'px)';
      });

      function endDrag() {
        if (dragStartY === null) return;
        panel.classList.remove('is-dragging');
        if (dragDeltaY > 75) {
          close();
        } else {
          panel.style.transform = '';
        }
        dragStartY = null;
        dragDeltaY = 0;
      }

      dragTarget.addEventListener('pointerup', endDrag);
      dragTarget.addEventListener('pointercancel', endDrag);
    }

    return { open: open, close: close, element: backdrop };
  }

  window.ClinicSheet = {
    bind: bindBottomSheet,
  };

  window.ClinicTheme = {
    list: function () {
      return themes.slice();
    },
    current: function () {
      return activeTheme;
    },
    set: function (id) {
      var target = findThemeById(id);
      if (!target) {
        throw new Error('ClinicTheme: unknown theme "' + id + '"');
      }
      safeSetStorage(STORAGE_THEME_KEY, target.id);

      var url = new URL(window.location.href);
      if (url.searchParams.has('theme')) {
        url.searchParams.delete('theme');
        window.location.href = url.toString();
      } else {
        window.location.reload();
      }
    },
    isReducedMotion: function () {
      return safeGetStorage(STORAGE_REDUCED_MOTION_KEY) === '1';
    },
    setReducedMotion: function (enabled) {
      safeSetStorage(STORAGE_REDUCED_MOTION_KEY, enabled ? '1' : '0');
      applyMotionTokens(activeTheme);
    },
    getClinicName: function () {
      var saved = safeGetStorage(STORAGE_CLINIC_NAME_KEY);
      return (saved && saved.trim()) ? saved.trim() : DEFAULT_CLINIC_NAME;
    },
    setClinicName: function (name) {
      var clean = String(name || '').trim() || DEFAULT_CLINIC_NAME;
      safeSetStorage(STORAGE_CLINIC_NAME_KEY, clean);
      applySavedClinicName();
      return clean;
    },
    resolvePath: resolveAppRelativePath,
  };
})();
