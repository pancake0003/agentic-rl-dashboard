/* Animation 2: how a run is broken down.
   Stage 1 records each step on a timeline, stage 2 averages the run, stage 3 lines up frameworks. */

(() => {
  const stage = document.getElementById('breakdown');
  const timelineEl = stage.querySelector('.timeline');
  const parts = [...stage.querySelectorAll('.stage-part')];
  const stepperItems = [...stage.querySelectorAll('.stepper li')];
  const { steps, callout } = DATA.sampleRun;
  const total = UI.sum(steps.map(UI.sum));
  const percent = seconds => `${(seconds / total) * 100}%`;

  /* Stage 1: timeline with a phase lane plus GPU and CPU lanes */

  const lanes = {
    phases: stage.querySelector('.lane.phases'),
    gpu: stage.querySelector('.lane.gpu'),
    cpu: stage.querySelector('.lane.cpu'),
  };
  const gpuClass = { gpu: 'busy', mixed: 'partly-busy', cpu: '' };
  const stepLabels = stage.querySelector('.timeline-steps');
  const calloutEl = stage.querySelector('.callout');
  calloutEl.textContent = callout.text;

  let elapsed = 0;
  steps.forEach((phaseSeconds, s) => {
    stepLabels.insertAdjacentHTML('beforeend', `<span style="left: ${percent(elapsed)}">Step ${s + 1}</span>`);

    phaseSeconds.forEach((seconds, p) => {
      const { name, load } = DATA.phases[p];
      const position = `left: ${percent(elapsed)}; width: ${percent(seconds)}`;

      lanes.phases.insertAdjacentHTML('beforeend', `<i class="phase-${p + 1}" style="${position}" title="Step ${s + 1}: ${name}"></i>`);
      if (gpuClass[load]) lanes.gpu.insertAdjacentHTML('beforeend', `<i class="${gpuClass[load]}" style="${position}"></i>`);
      if (load === 'cpu') lanes.cpu.insertAdjacentHTML('beforeend', `<i class="busy" style="${position}"></i>`);

      if (s === callout.step && p === callout.phase) calloutEl.style.right = percent(total - elapsed - seconds);
      elapsed += seconds;
    });
  });

  /* Stage 2: run average */

  const shares = DATA.phases.map((_, p) => (UI.sum(steps.map(step => step[p])) / total) * 100);
  const averageBar = UI.phaseBar(shares, { animated: true });
  const averageLabels = document.createElement('div');
  averageLabels.className = 'share-labels';
  averageLabels.innerHTML = shares
    .map(share => `<span data-width="${share}" style="width: 0">${Math.round(share)}%</span>`)
    .join('');
  stage.querySelector('[data-slot="average"]').append(averageBar, averageLabels);

  /* Stage 3: frameworks, as share of step or scaled by seconds per step */

  const slowest = Math.max(...DATA.frameworks.map(fw => fw.stepSeconds));
  const frameworkSlot = stage.querySelector('[data-slot="frameworks"]');
  const frameworkBars = DATA.frameworks.map(fw => {
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `<span>${fw.name}</span><div class="scaled-bar"><span>[${fw.stepSeconds} s / step]</span></div>`;
    const bar = UI.phaseBar(fw.share, { animated: true });
    bar.dataset.scale = fw.stepSeconds / slowest;
    row.querySelector('.scaled-bar').prepend(bar);
    frameworkSlot.append(row);
    return bar;
  });

  function setScale(scale) {
    frameworkBars.forEach(bar => {
      bar.style.width = scale === 'seconds' ? `calc((100% - 70px) * ${bar.dataset.scale})` : '';
    });
  }

  /* Playback */

  const timer = UI.timeline();

  function setStage(n) {
    stepperItems.forEach((li, i) => {
      li.classList.toggle('on', i === n - 1);
      li.classList.toggle('done', i < n - 1);
    });
    parts.forEach((part, i) => part.classList.toggle('waiting', i > n - 1));
  }

  function fillFrameworks(staggered) {
    frameworkBars.forEach((bar, row) => UI.grow(bar.children, staggered ? 0.12 : 0, staggered ? row * 0.2 : 0));
  }

  function play() {
    timer.clear();
    timelineEl.classList.remove('playing', 'finished');
    UI.shrink(stage.querySelectorAll('.share-bar i, .share-labels span'));
    scaleControl.select('share');
    setScale('share');
    setStage(1);
    void timelineEl.offsetWidth; // restart the CSS transitions

    timer.at(60, () => timelineEl.classList.add('playing'));
    timer.at(5200, () => timelineEl.classList.add('finished'));
    timer.at(6400, () => {
      setStage(2);
      UI.grow(averageBar.children, 0.25);
      UI.grow(averageLabels.children, 0.25);
    });
    timer.at(8600, () => {
      setStage(3);
      fillFrameworks(true);
    });
    timer.at(11200, () => {
      scaleControl.select('seconds');
      setScale('seconds');
    });
  }

  // Using the scale toggle skips straight to the end of the animation.
  function finish() {
    timer.clear();
    timelineEl.classList.add('playing', 'finished');
    UI.grow(averageBar.children);
    UI.grow(averageLabels.children);
    fillFrameworks(false);
    setStage(3);
  }

  const scaleControl = UI.segmented(stage.querySelector('[data-control="scale"]'), scale => {
    finish();
    setScale(scale);
  });

  stage.querySelector('[data-control="replay"]').addEventListener('click', play);
  setStage(1);
  UI.onFirstView(stage, play);
})();
