# Agentic RL dashboard

A site that explains the agentic RL frameworks we run on AMD Instinct GPUs and tracks how they perform. Runs launched by different people on different dates all land in one place and can be compared fairly.

**Status: wireframe.** The site is a black-and-white outline served by GitHub Pages. All numbers are placeholders. The run-tracking scripts and the Claude skill described below are planned, not built.

## Scope

The site covers the **agentic RL** stage of the model lifecycle:

```
Pretrain ──► SFT ──► Agentic RL ──► On-policy distillation ──► Deployment
                     ^^^^^^^^^^
                     this site
```

Pretraining runs, standalone SFT runs and production serving are out of scope. On-policy distillation (OPD) uses the same loop with a teacher forward pass in place of the reward, so frameworks that support it can be tracked with one extra phase.

### Where SFT fits

SFT is often run before agentic RL, but it is **not** a phase of the RL step. It happens once, and its only output is the checkpoint RL starts from. We treat it as an input to the run:

- Every RL run records its **starting checkpoint** in the manifest: a released model, or an SFT run ID.
- The starting checkpoint is part of the **comparability key**, so runs from different checkpoints are never compared directly.
- **Framework benchmarks use one fixed starting checkpoint** for every framework, which removes SFT as a variable.
- SFT runs can optionally be tracked as a separate run type and linked to the RL runs that start from them.

The checkpoint affects system metrics too. A model that writes longer reasoning or calls more tools produces longer episodes, and that changes rollout time, long-tail stalls and environment wait.

## The agentic RL step

Every step goes through five phases. The dashboard breaks each run down by these phases.

| # | Phase | Runs on | What it does |
|---|---|---|---|
| 1 | Rollout | GPU | Inference engine (vLLM / SGLang) generates multi-turn trajectories |
| 2 | Environment | CPU | Tool calls, sandboxes, code execution between turns |
| 3 | Reward | CPU, sometimes GPU | Verifiers, reward models, or a teacher model (OPD) |
| 4 | Trainer | GPU | Forward/backward and optimizer step |
| 5 | Weight sync | GPU + network | Pushes updated weights from the trainer to the rollout engine |

## How runs get tracked: skill and scripts

Tracking is split into two parts. **Scripts** do everything that must be exact or must outlive a chat session. A **Claude skill** handles the judgment work: turning a request into a resolved config, asking for missing information and summarizing results. Runs launched with `sbatch` directly, without Claude, are still tracked, because the tracking lives in the scripts.

| Piece | Owner | What it does | When |
|---|---|---|---|
| Request parsing | Skill | Maps "framework X, 2 nodes, this model" to a config, container, cluster account/QOS and flags | Chat |
| Missing-info prompts | Skill | Asks for task/env, purpose (benchmark vs. exploratory), tags | Chat |
| Comparability check | Skill → `rlrun plan` | Script computes the comparability key and finds matching past runs and baselines; skill explains the result | Chat, before submit |
| Submit-time manifest | Script (`rlrun launch`) | Generates `run_id`; writes intent fields: owner, model, starting checkpoint, task, hyperparameters, tags, node count | Submit |
| Job submission | Script | Renders the sbatch script from a template and submits it | Submit |
| Job-time manifest | Script (inside job) | Records the real environment on the compute nodes: ROCm/torch/vLLM versions, framework commit, image digest, `amd-smi` hardware info | Job start |
| System sampler | Script (sidecar, per node) | Logs GPU/CPU/memory/network at a fixed interval to `system.jsonl` | Whole run |
| Framework adapter | Script (one per framework) | Converts native logs to shared metric names plus per-step phase timestamps | Whole run |
| Live sync | Script | Pushes partial metrics every N minutes so in-progress runs appear | Whole run |
| Final upload | Script (exit trap / Slurm epilog) | Uploads all files; sets final status: completed, failed or preempted | Job end |
| Ingest + index | Store service | Rejects manifests that fail validation; indexes by owner, framework, date and comparability key | On upload |
| Dashboard | This site | Reads from the store; nobody edits it by hand | Always |
| Status / report | Skill → `rlrun status`, `rlrun report` | Script fetches data; skill summarizes, compares to baseline, flags problems | Whenever someone asks |

## What happens when someone asks Claude to run something

Example request: *"Run framework X on 2 nodes with this model."*

**In chat (the agent is involved)**

1. The skill resolves the framework to a config and container image, the model to a checkpoint path, and picks the cluster and account/QOS from team conventions.
2. It asks only for what it can't infer: task/env, and whether this is a benchmark or exploratory run.
3. It calls `rlrun plan`, which returns the resolved config, the comparability key and matching past runs.
4. It shows a short summary, for example: "2× MI350 nodes, GRPO, group size 8. Matches 3 benchmark runs; last baseline Nov 18." The user confirms.
5. It calls `rlrun launch`, which writes the submit-time manifest and submits the job.
6. The agent replies with the run ID, the Slurm job ID and a dashboard link. The chat can end here.

**On the cluster (scripts only)**

7. On each node, the wrapper writes the job-time manifest. This must happen on the compute nodes, not the login node.
8. The wrapper starts the system sampler on every node, then the framework with its adapter.
9. Each RL step, the adapter appends one line to `metrics.jsonl`. The sampler writes `system.jsonl` on its own timer.
10. Live sync pushes partial data every N minutes; the run shows as "running" on the dashboard.
11. On exit (success, failure or preemption) the trap or epilog uploads everything and sets the final status. Failed runs are kept.
12. The store validates and indexes the run. The dashboard picks it up automatically.

**Later (only if someone asks)**

13. "How did my run go?" → `rlrun report <run_id>`, and the skill summarizes it against the baseline.

## Data model

Each run produces three files.

| File | Written by | Contents |
|---|---|---|
| `manifest.json` | `rlrun launch` + job wrapper | Who, when, what was requested, what the environment actually was |
| `metrics.jsonl` | Framework adapter | One line per RL step: phase timestamps, throughput, reward, episode stats |
| `system.jsonl` | Sidecar sampler | GPU/CPU/memory/network samples tagged with `run_id`, node, GPU index |

### Manifest

The manifest has two halves. The submit-time half records what was asked for. The job-time half records what the environment actually was, and is never filled in by hand or by the agent.

| Half | Fields |
|---|---|
| Submit time | `run_id`, `owner`, `submitted_at`, `framework`, `model`, `starting_checkpoint`, `task`, `algo` and key hyperparameters, `nodes`, `gpus_per_node`, `async`, `max_staleness`, `tags` |
| Job time | `started_at`, `framework_commit`, `image` + digest, `rocm`, `torch`, `vllm`, GPU model/arch, cluster, node list |
| Derived | `comparability_key`, `status`, `schema_version` |

### Metric conventions

- Canonical names with units, for example `gen_tokens_per_sec_per_gpu`, `step_time_s`, `weight_sync_ms`.
- Phase timestamps per step for `rollout`, `env`, `reward`, `train`, `weight_sync` (plus `teacher` for OPD).
- Charts use run-relative time and step number, not wall clock, so runs from different days overlay cleanly.
- Multi-node runs need synced node clocks, or recorded per-node offsets.

## Comparing runs fairly

- **Comparability key.** A hash of the fields that must match for a fair comparison: model, starting checkpoint, task, hardware, node count and key RL hyperparameters. The cross-framework view only puts runs side by side if their keys match. Other runs stay visible, marked exploratory.
- **Allowed to differ, but flagged.** The software stack (ROCm, torch, vLLM, framework commit) may differ and is shown as context.
- **Normalized and raw metrics.** Show tokens/s/GPU and the share of step time per phase, alongside raw numbers.
- **Baseline re-runs.** Each framework has one golden config, re-run whenever the container, ROCm or framework commit changes. This separates "the framework got faster" from "the stack under it changed".
- **Validation on ingest.** Uploads with missing required fields are rejected, so the data doesn't quietly degrade.

## The site

| Page | Contents |
|---|---|
| Top panel (every page) | Latest baseline per framework: tokens/s/GPU, step time, weight-sync share, GPU utilization, trend |
| Overview | Intro and scope; animated RL loop; animation of how a run is broken down by phase; animation of how two runs are compared |
| Run performance | One run in detail: manifest, per-step phase breakdown, throughput, weight sync, per-GPU utilization heatmap, CPU, memory, network, training signal, events |
| All frameworks | Filters by comparability key, date, owner; summary table; phase breakdown per framework; throughput over time with stack-change markers; scaling; stability; all runs |

## Repository layout

```
index.html          Page structure for all three tabs
css/style.css       All styles, in the same order as the page
js/data.js          Placeholder data (phases, frameworks, example runs)
js/ui.js            Shared helpers: tabs, legends, toggles, animation timing
js/frameworks.js    Performance strip, summary table, phase bars per framework
js/loop.js          Animation 1: the RL loop
js/breakdown.js     Animation 2: breaking a run down by phase
js/compare.js       Animation 3: comparing two runs side by side
```

To change wording or layout, edit `index.html`. To change numbers, framework names or comparison fields, edit `js/data.js`. Everything repeated per framework is generated from it.

To preview locally, open `index.html` in a browser. No build step.

## Next steps

- [ ] Agree on the manifest schema and required fields
- [ ] Choose the run store (shared filesystem + index, or W&B / MLflow with enforced tags)
- [ ] Write `rlrun launch` and the job wrapper, including job-time manifest capture
- [ ] Write the system sampler (`amd-smi` / `rocm-smi` + `psutil`)
- [ ] Write the first framework adapter
- [ ] Pick the fixed starting checkpoint and golden config for framework benchmarks
- [ ] Write the Claude skill on top of `rlrun`
- [ ] Connect the dashboard to the store and replace the placeholders
