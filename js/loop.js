/* Animation 1: the RL loop. A token circles the loop; clicking a component shows its details. */

(() => {
  const stage = document.getElementById('loop');
  const svg = stage.querySelector('svg');
  const token = document.getElementById('loop-token');
  const syncEdge = document.getElementById('loop-sync-edge');
  const pauseButton = stage.querySelector('[data-control="pause"]');
  const nodes = [...stage.querySelectorAll('.loop-node')];
  const title = stage.querySelector('[data-slot="title"]');
  const device = stage.querySelector('[data-slot="device"]');

  let paused = false;
  function setPaused(value) {
    paused = value;
    if (paused) svg.pauseAnimations();
    else svg.unpauseAnimations();
    pauseButton.textContent = paused ? 'Play animation' : 'Pause animation';
  }
  pauseButton.addEventListener('click', () => setPaused(!paused));
  if (UI.reducedMotion) setPaused(true);

  // Async mode: the loop turns faster and weight sync no longer blocks (dashed edge).
  UI.segmented(stage.querySelector('[data-control="mode"]'), mode => {
    const isAsync = mode === 'async';
    token.setAttribute('dur', isAsync ? '4s' : '7s');
    syncEdge.classList.toggle('dashed', isAsync);
  });

  function selectNode(node) {
    const phase = DATA.phases[node.dataset.phase];
    nodes.forEach(n => n.classList.toggle('active', n === node));
    title.textContent = `${Number(node.dataset.phase) + 1}  ${phase.name}`;
    device.textContent = phase.runsOn;
  }

  nodes.forEach(node => {
    node.addEventListener('click', () => selectNode(node));
    node.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectNode(node);
      }
    });
  });

  selectNode(nodes[0]);
})();
