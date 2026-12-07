/* Shared helpers: tabs, legends, segmented controls, animation timing and phase bars. */

const UI = (() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const sum = values => values.reduce((a, b) => a + b, 0);

  // Schedules callbacks that can all be cancelled at once (used by Replay).
  // With reduced motion, everything runs immediately.
  function timeline() {
    let timers = [];
    return {
      at(ms, fn) { timers.push(setTimeout(fn, reducedMotion ? 0 : ms)); },
      clear() { timers.forEach(clearTimeout); timers = []; },
    };
  }

  // Calls fn once, the first time el scrolls into view.
  function onFirstView(el, fn) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        fn();
      }
    }, { threshold: 0.35 });
    observer.observe(el);
  }

  // Wires up <div class="segmented"> with one <button data-value> per option.
  function segmented(group, onChange) {
    const buttons = [...group.querySelectorAll('button')];
    const select = value => buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.value === value));
    buttons.forEach(b => b.addEventListener('click', () => {
      select(b.dataset.value);
      onChange(b.dataset.value);
    }));
    return { select };
  }

  // A stacked bar with one segment per phase. Animated bars start empty; call grow() to fill them.
  function phaseBar(shares, { animated = false } = {}) {
    const bar = document.createElement('div');
    bar.className = 'share-bar';
    shares.forEach((share, i) => {
      const segment = document.createElement('i');
      segment.className = `phase-${i + 1}`;
      segment.title = `${DATA.phases[i].name}: ${Math.round(share)}%`;
      segment.dataset.width = share;
      segment.style.width = animated ? '0' : `${share}%`;
      bar.append(segment);
    });
    return bar;
  }

  // Sets each element's width to its data-width (%), staggered by `stagger` seconds.
  function grow(elements, stagger = 0, offset = 0) {
    [...elements].forEach((el, i) => {
      el.style.transitionDelay = `${offset + i * stagger}s`;
      el.style.width = `${el.dataset.width}%`;
    });
  }

  function shrink(elements) {
    [...elements].forEach(el => {
      el.style.transitionDelay = '0s';
      el.style.width = '0';
    });
  }

  function initTabs() {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const select = tab => {
      tabs.forEach(t => {
        const selected = t === tab;
        t.setAttribute('aria-selected', selected);
        t.tabIndex = selected ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !selected;
      });
      tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight') select(tabs[(i + 1) % tabs.length]);
        if (e.key === 'ArrowLeft') select(tabs[(i - 1 + tabs.length) % tabs.length]);
      });
    });
  }

  function renderLegends() {
    const items = DATA.phases
      .map((phase, i) => `<span><i class="phase-${i + 1}"></i>${i + 1} ${phase.name}</span>`)
      .join('');
    document.querySelectorAll('[data-slot="legend"]').forEach(slot => { slot.innerHTML = items; });
  }

  initTabs();
  renderLegends();

  return { reducedMotion, sum, timeline, onFirstView, segmented, phaseBar, grow, shrink };
})();
