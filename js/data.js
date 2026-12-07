/* Placeholder data for the wireframe. Every number here is made up.
   Once runs are tracked, replace this file with data loaded from the run store. */

const DATA = {
  // The five phases of an agentic RL step, in order.
  // load: which hardware is busy during the phase ("gpu", "cpu" or "mixed").
  phases: [
    { name: 'Rollout',     runsOn: 'GPU',                load: 'gpu' },
    { name: 'Environment', runsOn: 'CPU',                load: 'cpu' },
    { name: 'Reward',      runsOn: 'CPU, sometimes GPU', load: 'cpu' },
    { name: 'Trainer',     runsOn: 'GPU',                load: 'gpu' },
    { name: 'Weight sync', runsOn: 'GPU + network',      load: 'mixed' },
  ],

  // share: % of step time per phase (same order as phases).
  // stepSeconds: average step time. trend: recent baseline throughput, for the sparkline.
  frameworks: [
    { name: 'Framework A', share: [42, 18, 8, 24, 8],  stepSeconds: 100, trend: [4, 6, 5, 9, 8, 12, 11] },
    { name: 'Framework B', share: [38, 20, 6, 30, 6],  stepSeconds: 120, trend: [8, 7, 10, 9, 11, 10, 13] },
    { name: 'Framework C', share: [45, 12, 9, 20, 14], stepSeconds: 90,  trend: [12, 10, 11, 7, 8, 6, 7] },
    { name: 'Framework D', share: [40, 22, 7, 26, 5],  stepSeconds: 140, trend: [6, 6, 8, 8, 9, 9, 10] },
  ],

  // One example run for the breakdown animation: seconds per phase for each step.
  sampleRun: {
    steps: [
      [40, 18, 6, 22, 6],
      [55, 25, 6, 22, 6],
      [38, 15, 5, 22, 6],
      [45, 30, 7, 22, 6],
    ],
    callout: { step: 3, phase: 1, text: 'Tool calls run long here, so the GPUs sit idle' },
  },

  // Example pair for the comparison animation.
  // rule: "=" must match to compare, "~" may differ and is shown as context.
  comparison: {
    fields: [
      { name: 'Model',               left: '[model]',            right: '[model]',            rule: '=' },
      { name: 'Starting checkpoint', left: '[checkpoint]',       right: '[checkpoint]',       rule: '=' },
      { name: 'Task / env',          left: '[task]',             right: '[task]',             rule: '=' },
      { name: 'Nodes × GPUs',        left: '2 × 8',              right: '2 × 8',              rule: '=' },
      { name: 'Algorithm',           left: 'GRPO, group 8',      right: 'GRPO, group 8',      rule: '=' },
      { name: 'Software stack',      left: '[ROCm · vLLM, Mar]', right: '[ROCm · vLLM, Nov]', rule: '~' },
    ],
    // The mismatched example changes one field.
    mismatch: { name: 'Nodes × GPUs', right: '1 × 8' },
    // Bar lengths in % of the available width.
    metrics: [
      { name: 'Tokens/s/GPU',      left: 62, right: 74 },
      { name: 'Step time',         left: 70, right: 58 },
      { name: 'Weight sync share', left: 30, right: 18 },
      { name: 'GPU utilization',   left: 55, right: 68 },
    ],
  },
};
