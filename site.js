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

  /* Hero demo: what-if, data model and DAX views of one sample data set */
  const announcement = document.querySelector('[data-demo-announcement]');
  const viewControls = document.querySelector('[data-view-controls]');
  const demoPanels = Array.from(document.querySelectorAll('[data-demo-panel]'));
  if (viewControls && demoPanels.length) {
    const viewButtons = Array.from(viewControls.querySelectorAll('[data-view]'));
    const setView = (view, userInitiated = false) => {
      const active = demoPanels.find((panel) => panel.dataset.demoPanel === view);
      if (!active) return;
      demoPanels.forEach((panel) => {
        panel.hidden = false;
        panel.classList.toggle('is-inactive', panel !== active);
      });
      viewButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
      if (userInitiated && announcement) announcement.textContent = `${active.dataset.announce} All data is illustrative.`;
    };
    viewControls.hidden = false;
    viewButtons.forEach((button) => button.addEventListener('click', () => setView(button.dataset.view, true)));
    setView('whatif');
  }

  const whatIf = document.querySelector('[data-whatif]');
  const plot = whatIf && whatIf.querySelector('[data-plot]');
  const slider = whatIf && whatIf.querySelector('[data-threshold]');
  if (plot && slider) {
    const MIN_SCORE = 50;
    const MAX_SPEND = 10;
    const baseline = Number(whatIf.dataset.baseline);
    const suppliers = Array.from(plot.querySelectorAll('.dot')).map((dot) => ({
      dot,
      name: dot.dataset.name,
      spend: Number(dot.style.getPropertyValue('--spend')),
      score: Number(dot.style.getPropertyValue('--score')),
    }));
    const sumSpend = (list) => list.reduce((total, supplier) => total + supplier.spend, 0);
    const totalSpend = sumSpend(suppliers);
    const money = (value) => `$${value.toFixed(1)}M`;
    const joinNames = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);

    const evaluate = (threshold) => {
      const inScope = suppliers.filter(({ spend }) => spend >= threshold);
      const low = inScope.filter(({ score }) => score < MIN_SCORE).sort((a, b) => b.spend - a.spend);
      return { threshold, inScope, low, share: Math.round(sumSpend(inScope) / totalSpend * 100) };
    };
    const describe = ({ threshold, inScope, low, share }) => {
      if (!inScope.length) return `At ${money(threshold)}, no supplier is in scope. Move the line left to bring some in.`;
      const coverage = inScope.length === 1 ? `1 supplier covers ${share}% of spend.` : `${inScope.length} suppliers cover ${share}% of spend.`;
      const allGood = inScope.length === 1 ? `Its score, ${inScope[0].score}, is above the minimum.` : `None of them scores under ${MIN_SCORE}.`;
      const next = low.length ? `Assess ${joinNames(low.slice(0, 3).map(({ name }) => name))} first.` : allGood;
      return `At ${money(threshold)}, ${coverage} ${next}`;
    };

    const find = (selector) => document.querySelector(selector);
    const setText = (selector, text) => {
      const element = find(selector);
      // Rewriting the same words would count as a new paint, so unchanged text is left alone.
      if (element && element.textContent !== String(text)) element.textContent = text;
    };
    const setChange = (key, now, before) => {
      setText(`[data-change="${key}"]`, now === before ? '' : `${now > before ? '+' : '\u2212'}${Math.abs(now - before)}`);
    };
    const reset = find('[data-threshold-reset]');
    const reference = evaluate(baseline);

    const render = (quiet = false) => {
      const result = evaluate(Number(slider.value));
      const { threshold, inScope, low, share } = result;
      const named = low.slice(0, 3);
      whatIf.style.setProperty('--threshold', threshold);
      suppliers.forEach((supplier) => {
        supplier.dot.classList.toggle('is-in', inScope.includes(supplier));
        supplier.dot.classList.toggle('is-low', low.includes(supplier));
        supplier.dot.classList.toggle('is-named', named.includes(supplier));
      });
      setText('[data-threshold-value]', money(threshold));
      setText('[data-kpi="scope"]', inScope.length);
      setText('[data-kpi="share"]', `${share}%`);
      setText('[data-kpi="low"]', low.length);
      setText('[data-kpi="base"]', inScope.length);
      setChange('scope', inScope.length, reference.inScope.length);
      setChange('share', share, reference.share);
      setChange('low', low.length, reference.low.length);
      if (!quiet) setText('[data-answer]', describe(result));
      setText('[data-dax-threshold]', money(threshold));
      setText('[data-dax-result]', inScope.length);
      slider.setAttribute('aria-valuetext', `${money(threshold)}, ${inScope.length} of ${suppliers.length} suppliers in scope`);
      plot.setAttribute('aria-label', `Scatter chart of ${suppliers.length} sample suppliers by annual spend and sustainability score. ${describe(result)}`);
      if (reset) reset.classList.toggle('is-idle', threshold === baseline);
    };
    const setThreshold = (value, quiet = false) => {
      slider.value = String(Math.min(Math.max(value, 0), MAX_SPEND));
      render(quiet);
    };

    slider.hidden = false;
    slider.addEventListener('input', () => render());
    if (reset) {
      const value = document.createElement('span');
      value.className = 'reset-value';
      value.textContent = ` to ${money(baseline)}`;
      reset.append(value);
      reset.hidden = false;
      reset.addEventListener('click', () => {
        setThreshold(baseline);
        slider.focus({ preventScroll: true });
      });
    }

    /* The line itself can be dragged as well as the handle below it. */
    const grab = whatIf.querySelector('[data-threshold-grab]');
    if (grab) {
      let drag = null;
      grab.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        grab.setPointerCapture(event.pointerId);
        drag = { from: Number(slider.value), x: event.clientX, width: plot.clientWidth };
      });
      grab.addEventListener('pointermove', (event) => {
        if (drag) setThreshold(drag.from + (event.clientX - drag.x) / drag.width * MAX_SPEND);
      });
      // The browser cancels the drag when a swipe becomes a page scroll.
      grab.addEventListener('pointercancel', () => {
        if (drag) setThreshold(drag.from);
        drag = null;
      });
      ['pointerup', 'lostpointercapture'].forEach((type) => grab.addEventListener(type, () => { drag = null; }));
    }

    /* Details for the dot nearest to the pointer */
    const tip = whatIf.querySelector('[data-plot-tip]');
    if (tip) {
      let focused = null;
      const showTip = (supplier) => {
        if (focused === supplier) return;
        if (focused) focused.dot.classList.remove('is-focus');
        focused = supplier;
        tip.hidden = !supplier;
        if (!supplier) return;
        supplier.dot.classList.add('is-focus');
        tip.querySelector('[data-tip-name]').textContent = supplier.name;
        tip.querySelector('[data-tip-detail]').textContent = `${money(supplier.spend)} spend, score ${supplier.score}`;
        const half = tip.offsetWidth / 2;
        const x = supplier.dot.offsetLeft;
        tip.style.left = `${Math.min(Math.max(x, half - 20), plot.clientWidth - half + 6)}px`;
        tip.style.top = `${supplier.dot.offsetTop}px`;
      };
      const nearest = (event) => {
        const box = plot.getBoundingClientRect();
        let match = null;
        let reach = 20;
        suppliers.forEach((supplier) => {
          const distance = Math.hypot(event.clientX - box.left - supplier.dot.offsetLeft, event.clientY - box.top - supplier.dot.offsetTop);
          if (distance < reach) { reach = distance; match = supplier; }
        });
        return match;
      };
      whatIf.addEventListener('pointermove', (event) => showTip(event.buttons ? null : nearest(event)));
      whatIf.addEventListener('pointerdown', (event) => { if (event.pointerType !== 'mouse') showTip(nearest(event)); });
      whatIf.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') showTip(null); });
      document.addEventListener('pointerdown', (event) => { if (!whatIf.contains(event.target)) showTip(null); });
      slider.addEventListener('input', () => showTip(null));
    }

    render();

    /* One small nudge, the first time the chart is seen, shows that the line moves. */
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      let taken = false;
      let nudging = false;
      const takeOver = ({ type, target }) => {
        taken = true;
        if (!nudging) return;
        nudging = false;
        // A press on the line or its handle holds it there; anything else sends it back to the start.
        if (type === 'pointerdown' && target.closest('[data-threshold], [data-threshold-grab]')) render();
        else setThreshold(baseline);
      };
      ['pointerdown', 'keydown', 'focusin'].forEach((type) => whatIf.addEventListener(type, takeOver, { capture: true }));
      const nudge = () => {
        if (taken) return;
        nudging = true;
        const started = performance.now();
        const step = (now) => {
          if (!nudging) return;
          const progress = Math.min((now - started) / 1800, 1);
          setThreshold(progress === 1 ? baseline : Math.round((baseline - 1.2 * Math.sin(progress * Math.PI) ** 2) * 10) / 10, progress < 1);
          if (progress < 1) window.requestAnimationFrame(step);
          else nudging = false;
        };
        window.requestAnimationFrame(step);
      };
      const seen = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        window.setTimeout(nudge, 1300);
      }, { threshold: 0.9 });
      seen.observe(plot);
    }
  }

  /* Copy the email address, for visitors without a mail app */
  const copyButton = document.querySelector('[data-copy]');
  if (copyButton && navigator.clipboard && window.isSecureContext) {
    const label = copyButton.querySelector('[data-copy-label]');
    const status = document.querySelector('[data-copy-status]');
    let restore = 0;
    copyButton.hidden = false;
    copyButton.addEventListener('click', async () => {
      let copied = true;
      try { await navigator.clipboard.writeText(copyButton.dataset.copy); } catch (error) { copied = false; }
      label.textContent = copied ? 'Copied' : 'Not copied';
      if (status) status.textContent = copied ? 'Email address copied.' : 'The email address could not be copied.';
      window.clearTimeout(restore);
      restore = window.setTimeout(() => {
        label.textContent = 'Copy';
        if (status) status.textContent = '';
      }, 2400);
    });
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
