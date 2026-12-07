/* Animation 3: comparing two runs side by side.
   Manifest fields are checked one by one; metrics are only compared if nothing blocks it. */

(() => {
  const stage = document.getElementById('compare');
  const fieldsEl = stage.querySelector('.compare-fields');
  const verdict = stage.querySelector('.verdict');
  const metricsEl = stage.querySelector('.compare-metrics');
  const { fields, mismatch, metrics } = DATA.comparison;

  const verdicts = {
    match: 'Same comparability key, so these runs are compared. The software stack differs and is flagged as context.',
    mismatch: `${mismatch.name} differs, so these runs are not compared. Both stay in the run list, marked exploratory.`,
  };

  // Metric rows are built once; their bars grow from the middle outwards.
  metricsEl.innerHTML = metrics.map(m => `
    <div class="compare-metric">
      <div class="left"><span>[value]</span><i data-width="${m.left}"></i></div>
      <div class="name">${m.name}<small>[± %]</small></div>
      <div class="right"><i data-width="${m.right}"></i><span>[value]</span></div>
    </div>`).join('') +
    '<div class="locked-message"><span>Comparison locked: comparability keys differ</span></div>';
  const bars = [...metricsEl.querySelectorAll('i')];

  // Bar widths are a share of the half-row minus room for the value label.
  function setBars(visible) {
    bars.forEach((bar, i) => {
      bar.style.transitionDelay = visible ? `${Math.floor(i / 2) * 0.18}s` : '0s';
      bar.style.width = visible ? `calc((100% - 70px) * ${bar.dataset.width / 100})` : '0';
    });
  }

  function fieldsFor(pair) {
    if (pair === 'match') return fields;
    return fields.map(f => (f.name === mismatch.name ? { ...f, right: mismatch.right, rule: '≠' } : f));
  }

  let pair = 'match';
  const timer = UI.timeline();

  function play() {
    timer.clear();
    stage.classList.remove('entered');
    verdict.classList.remove('shown');
    metricsEl.classList.remove('locked');
    setBars(false);

    const rows = fieldsFor(pair);
    fieldsEl.innerHTML = rows.map(f => `
      <div class="compare-field">
        <span>${f.left}</span>
        <span class="name"><i class="rule">${f.rule}</i>${f.name}</span>
        <span class="right">${f.right}</span>
      </div>`).join('');
    const rowEls = [...fieldsEl.children];
    void stage.offsetWidth; // restart the CSS transitions

    timer.at(60, () => stage.classList.add('entered'));
    rowEls.forEach((row, i) => timer.at(700 + i * 380, () => {
      row.classList.add('shown');
      row.classList.toggle('blocking', rows[i].rule === '≠');
    }));

    const checked = 700 + rowEls.length * 380 + 200;
    timer.at(checked, () => {
      verdict.textContent = verdicts[pair];
      verdict.classList.add('shown');
    });
    if (pair === 'match') timer.at(checked + 600, () => setBars(true));
    else timer.at(checked + 400, () => metricsEl.classList.add('locked'));
  }

  UI.segmented(stage.querySelector('[data-control="pair"]'), value => {
    pair = value;
    play();
  });
  stage.querySelector('[data-control="replay"]').addEventListener('click', play);
  UI.onFirstView(stage, play);
})();
