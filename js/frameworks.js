/* Per-framework blocks built from DATA.frameworks:
   the performance strip, the summary table and the phase breakdown on All frameworks. */

(() => {
  const short = name => name.replace('Framework ', '');

  function sparkline(values) {
    const max = Math.max(...values);
    const points = values
      .map((v, i) => `${(i / (values.length - 1)) * 100},${16 - (v / max) * 14}`)
      .join(' ');
    return `<svg viewBox="0 0 100 18" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points}"/></svg>`;
  }

  const strip = document.getElementById('perf-strip');
  DATA.frameworks.forEach(fw => {
    strip.insertAdjacentHTML('beforeend', `
      <div class="perf-card">
        <b>${fw.name}</b>
        <dl>
          <dt>Tokens/s/GPU</dt><dd>—</dd>
          <dt>Step time</dt><dd>—</dd>
          <dt>Weight sync</dt><dd>— %</dd>
          <dt>GPU util</dt><dd>— %</dd>
        </dl>
        ${sparkline(fw.trend)}
      </div>`);
  });

  const summary = document.querySelector('[data-slot="summary"]');
  DATA.frameworks.forEach(fw => {
    summary.insertAdjacentHTML('beforeend', `
      <tr>
        <td>${short(fw.name)}</td>
        <td class="num">—</td>
        <td class="num">—</td>
        <td class="num">—</td>
        <td class="num">—</td>
        <td class="num">— / —</td>
        <td>[date]</td>
        <td>[ROCm · torch · vLLM]</td>
      </tr>`);
  });

  const phaseBars = document.querySelector('[data-slot="phase-bars"]');
  DATA.frameworks.forEach(fw => {
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `<span>${short(fw.name)}</span>`;
    row.append(UI.phaseBar(fw.share));
    phaseBars.append(row);
  });
})();
