(() => {
  'use strict';

  const root = document.documentElement;
  root.classList.add('js');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onMediaChange = (query, listener) => {
    if (query.addEventListener) query.addEventListener('change', listener);
    else if (query.addListener) query.addListener(listener);
  };

  /* Theme: follows the system until the visitor picks one. */
  const themeToggle = document.querySelector('[data-theme-toggle]');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
  const themeColors = { light: '#f6f4ee', dark: '#0e1512' };
  const storedTheme = () => {
    try {
      const theme = localStorage.getItem('theme');
      return theme === 'light' || theme === 'dark' ? theme : null;
    } catch (error) {
      return null;
    }
  };
  const currentTheme = () => root.getAttribute('data-theme') || (prefersDark.matches ? 'dark' : 'light');
  const syncTheme = () => {
    const theme = currentTheme();
    if (themeToggle) themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (root.hasAttribute('data-theme')) {
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', themeColors[theme]));
    }
  };
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (error) { /* The choice lasts for this page view. */ }
      syncTheme();
    });
  }
  onMediaChange(prefersDark, () => {
    if (!storedTheme()) {
      root.removeAttribute('data-theme');
      syncTheme();
    }
  });
  syncTheme();

  /* Mobile navigation */
  const header = document.querySelector('[data-header]');
  const menuToggle = document.querySelector('[data-menu-toggle]');
  const navigation = document.getElementById('primary-nav');

  if (header && menuToggle && navigation) {
    const desktop = window.matchMedia('(min-width: 880px)');
    const setMenuOpen = (open, returnFocus = false) => {
      header.classList.toggle('menu-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
      if (returnFocus) menuToggle.focus();
    };

    setMenuOpen(false);
    menuToggle.addEventListener('click', () => {
      setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
    });

    navigation.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        const wasOpenOnMobile = !desktop.matches && menuToggle.getAttribute('aria-expanded') === 'true';
        setMenuOpen(false);
        if (!wasOpenOnMobile || !link.getAttribute('href')?.startsWith('#')) return;
        const destination = document.getElementById(link.hash.slice(1));
        if (destination) {
          if (!destination.hasAttribute('tabindex')) destination.setAttribute('tabindex', '-1');
          destination.focus({ preventScroll: true });
        }
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false, true);
      }
    });

    document.addEventListener('click', (event) => {
      if (!header.contains(event.target) && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
      }
    });

    onMediaChange(desktop, (event) => {
      if (event.matches) setMenuOpen(false);
    });
  }

  /* Highlight the section in view */
  if (navigation && 'IntersectionObserver' in window) {
    const sectionIds = ['projects', 'experience', 'toolkit', 'credentials', 'contact'];
    const sectionLinks = Array.from(navigation.querySelectorAll('a[href^="#"]'))
      .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
      .filter(({ section }) => section && sectionIds.includes(section.id));
    const visibleSections = new Set();
    const markCurrentSection = (section) => {
      sectionLinks.forEach(({ link, section: candidate }) => {
        if (candidate === section) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    };

    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleSections.add(entry.target);
        else visibleSections.delete(entry.target);
      });
      const current = Array.from(visibleSections).sort((a, b) => (
        Math.abs(a.getBoundingClientRect().top - window.innerHeight * 0.25)
        - Math.abs(b.getBoundingClientRect().top - window.innerHeight * 0.25)
      ))[0];
      if (current) markCurrentSection(current);
      else if (sectionLinks.length && sectionLinks[0].section.getBoundingClientRect().top > window.innerHeight * 0.45) {
        markCurrentSection(null);
      }
    }, { rootMargin: '-15% 0px -50% 0px', threshold: 0 });

    sectionLinks.forEach(({ section }) => sectionObserver.observe(section));
  }

  /* Illustrative dashboard in the hero */
  const announcement = document.querySelector('[data-demo-announcement]');
  const announce = (message) => {
    if (announcement) announcement.textContent = message;
  };
  const viewControls = document.querySelector('[data-view-controls]');
  const demoPanels = Array.from(document.querySelectorAll('[data-demo-panel]'));
  if (viewControls && demoPanels.length) {
    const viewButtons = Array.from(viewControls.querySelectorAll('[data-view]'));
    const setView = (view, userInitiated = false) => {
      if (!demoPanels.some((panel) => panel.dataset.demoPanel === view)) return;
      demoPanels.forEach((panel) => { panel.hidden = panel.dataset.demoPanel !== view; });
      viewButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
      if (userInitiated) {
        announce(view === 'model'
          ? 'Showing the data model. This is an illustrative example.'
          : 'Showing the sales dashboard. All data is illustrative.');
      }
    };
    viewControls.hidden = false;
    viewButtons.forEach((button) => button.addEventListener('click', () => setView(button.dataset.view, true)));
    setView('dashboard');
  }

  const periodControls = document.querySelector('[data-period-controls]');
  const chart = document.querySelector('[data-chart]');
  const datasets = {
    h1: {
      period: 'January–June', months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
      values: [42, 58, 49, 76, 68, 91], revenue: '$384K', growth: '+18.4%', target: '96%',
    },
    h2: {
      period: 'July–December', months: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      values: [64, 72, 61, 94, 83, 108], revenue: '$482K', growth: '+25.5%', target: '104%',
    },
  };

  if (periodControls && chart) {
    const periodButtons = Array.from(periodControls.querySelectorAll('[data-period]'));
    const columns = Array.from(chart.querySelectorAll('.chart-column'));
    const setText = (selector, text) => {
      const element = document.querySelector(selector);
      if (element) element.textContent = text;
    };
    const setPeriod = (period, userInitiated = false) => {
      const data = datasets[period];
      if (!data) return;
      columns.forEach((column, index) => {
        if (index >= data.values.length) return;
        const bar = column.querySelector('[data-bar]');
        const month = column.querySelector('[data-month]');
        const value = column.querySelector('[data-value]');
        if (bar) bar.style.setProperty('--bar-height', `${data.values[index] / 120 * 100}%`);
        if (month) month.textContent = data.months[index];
        if (value) value.textContent = `$${data.values[index]}K`;
      });
      setText('[data-demo-revenue]', data.revenue);
      setText('[data-demo-growth]', data.growth);
      setText('[data-demo-target]', data.target);
      periodButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.period === period)));
      const monthlyDescription = data.months.map((month, index) => `${month}: $${data.values[index]}K`).join(', ');
      chart.setAttribute('aria-label', `Illustrative monthly revenue, ${data.period}. ${monthlyDescription}.`);
      if (userInitiated) {
        announce(`Showing ${data.period}. Illustrative revenue ${data.revenue}, growth vs. prior period ${data.growth}, target attainment ${data.target}.`);
      }
    };
    periodControls.hidden = false;
    periodButtons.forEach((button) => button.addEventListener('click', () => setPeriod(button.dataset.period, true)));
    setPeriod('h2');
  }

  /* Header shadow once the page scrolls */
  if (header) {
    let framePending = false;
    const updateHeader = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
      framePending = false;
    };
    window.addEventListener('scroll', () => {
      if (!framePending) {
        framePending = true;
        window.requestAnimationFrame(updateHeader);
      }
    }, { passive: true });
    updateHeader();
  }

  /* Reveal sections as they scroll in. Anything already on screen stays visible. */
  const revealTargets = Array.from(document.querySelectorAll('[data-reveal]'));
  if (revealTargets.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    const pending = revealTargets.filter((target) => {
      const visible = target.getBoundingClientRect().top < window.innerHeight * 0.92;
      if (visible) target.classList.add('is-visible');
      return !visible;
    });
    root.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    pending.forEach((target) => revealObserver.observe(target));
  }

  /* The Flight illustration moves only while it is on screen and motion is welcome. */
  const flightMap = document.querySelector('.flight-map-svg');
  if (flightMap && typeof flightMap.pauseAnimations === 'function') {
    let inView = !('IntersectionObserver' in window);
    const updateFlightMotion = () => {
      if (reduceMotion.matches || !inView || document.hidden) flightMap.pauseAnimations();
      else flightMap.unpauseAnimations();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        updateFlightMotion();
      }).observe(flightMap);
    }
    onMediaChange(reduceMotion, updateFlightMotion);
    document.addEventListener('visibilitychange', updateFlightMotion);
    updateFlightMotion();
  }
})();
