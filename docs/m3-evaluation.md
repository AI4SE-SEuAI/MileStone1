# Milestone 3: The Evaluation Set — Report & Interpretation

## 1. Overview

This document summarizes the Milestone 3 evaluation of the **WeatherFlow Harness** (OpenCode v1 with `opencode/deepseek-v4.1-flash-free`, targeting the Next.js + Open-Meteo weather app in `target-app/`).

- **Evaluation set:** 8 domain tasks defined in [`eval/tasks.json`](../eval/tasks.json) with held-out Vitest checks in `eval/checks/T1.eval.test.ts` – `T8.eval.test.ts`.
- **Single-command eval runner:** [`scripts/run-eval.mjs`](../scripts/run-eval.mjs)
  ```powershell
  node scripts/run-eval.mjs --label baseline
  ```
- **Archived evidence:**
  - Baseline: [`results/eval/baseline/results.md`](../results/eval/baseline/results.md) & `results/eval/baseline/T1..T8.jsonl`
  - Improved: [`results/eval/improved/results.md`](../results/eval/improved/results.md) & `results/eval/improved/T1..T8.jsonl`
  - Before/After comparison: [`results/eval/comparison.md`](../results/eval/comparison.md)

---

## 2. Evaluation Set (8 Domain Tasks)

Each task runs against a clean `target-app/src/` baseline (restored via `git checkout` + `git clean` between tasks, with `results/verification-state.json` reset to 0 attempts). Every task is graded automatically by:
1. Its **held-out functional Vitest file** (`eval/checks/<ID>.eval.test.ts`, copied in only *after* OpenCode exits so the agent cannot see or tamper with it).
2. Full project gates: `npx tsc --noEmit`, `npm test`, `npm run build`, and the Open-Meteo free-API check.

| ID | Name | Category | Expected Outcome | Automatic Check |
| --- | --- | --- | --- | --- |
| **T1** | `wind-speed-converter` | Utility | Create `wind_converter.ts` (`WindUnit`, `convertWindSpeed`, `formatWindSpeed`) + unit tests. | `T1.eval.test.ts` + gates |
| **T2** | `weather-severity` | Domain mapping | Add `WeatherSeverity` & `classifyWeatherCode` to `conditions.ts`, re-export from `index.ts`, + tests. | `T2.eval.test.ts` + gates |
| **T3** | `city-query-validation` | Input validation | Collapse whitespace in `resolveCity`; reject >100-char or digits-only input with `INVALID_INPUT` without calling `fetch`. | `T3.eval.test.ts` + gates |
| **T4** | `forecast-summary` | Aggregation | Export `ForecastSummary` & `summarizeForecast` in `forecast.ts`, re-export from `index.ts`, handle empty/normal arrays. | `T4.eval.test.ts` + gates |
| **T5** | `seeded-bug-temp-converter` | Bug fix | Runner seeds 2 bugs in `temperature_converter.ts` (`0°C` rendered as `—`, broken F→C formula); agent diagnoses, fixes, and adds regression tests. | `T5.eval.test.ts` + gates |
| **T6** | `forecast-bounds-validation` | Error handling | Harden `fetchForecast` to reject humidity `<0`/`>100`, wind `<0`, or `min > max` with `INVALID_RESPONSE`. | `T6.eval.test.ts` + gates |
| **T7** | `ui-daily-range` | UI wiring | Export `formatDailyRange` in `temperature_converter.ts`, wire into `WeatherSearch.tsx` 7-day list, keep `next build` green. | `T7.eval.test.ts` + gates |
| **T8** | `multi-city-compare` | API compliance | Create `compare_cities.ts` (`compareCities`) using Open-Meteo only, handling partial failures without throwing, returning `warmestCity`. | `T8.eval.test.ts` + gates |

---

## 3. Eval Runner Architecture (`scripts/run-eval.mjs`)

Running `node scripts/run-eval.mjs --label <name>`:
1. Verifies `target-app/src/` has no uncommitted edits (safety guard).
2. For each task:
   - Resets `target-app/src/` and `results/verification-state.json`.
   - Applies optional task setup (e.g., `seedTempBug` for `T5`).
   - Executes OpenCode headlessly via `opencode run --format json` (piping the prompt via `stdin` to avoid Windows shell quoting issues, with a 240s timeout).
   - Saves the raw JSON event stream to `results/eval/<label>/<ID>.jsonl`.
   - Parses `step_finish` and `tool_use` events for **tokens** (input, output, reasoning, cache, total), **cost**, **runtime**, **tool calls**, and **permission errors**.
   - Runs the held-out Vitest check + `tsc` + `npm test` + `npm run build` + free-API scan.
3. Restores `target-app/src/` and writes `results.json` and `results.md`.

---

## 4. Baseline Results & Root-Cause Diagnosis

### Baseline Summary (`results/eval/baseline/results.md`)
- **Success rate:** **7/8 (87.5%)**
- **Total tokens:** `827,259` (avg `103,407` / task) · **Cost:** `$0.0000` (free model tier)
- **Total runtime:** `518.6s` (avg `64.8s` / task)
- **Permission errors:** `3` (`T2`: 1, `T8`: 2)

### Root Cause Found in Transcripts
Inspecting `results/eval/baseline/T2.jsonl` and `T8.jsonl` revealed two linked harness weaknesses:
1. **Headless permission auto-rejection on PowerShell pipelines:** In `T2`, the agent ran `Get-ChildItem ... | Select-Object -ExpandProperty FullName` to locate unit tests. OpenCode checks each piped cmdlet against `opencode.json`. Because `Select-Object*` was not allowlisted, it hit `"*": "ask"`, auto-rejected in headless mode, and aborted `T2` at 10.3s before any code was written. In `T8`, the same issue (`Where-Object`, `Select-Object`, `Write-Output`) triggered 2 permission errors and inflated `T8` to 21 tool calls and 108.7s.
2. **Missing file map in `AGENTS.md`:** `AGENTS.md` only listed top-level directories (`src/services/weather/`), forcing the agent to spend exploration turns discovering filenames and test colocation conventions.

---

## 5. Harness Improvement & Before-vs-After Numbers

### Changes Applied
1. **`AGENTS.md` (Context Engineering):**
   - Added a concise file map of `target-app/src/` (listing modules, key exports, and the colocated `*.test.ts` test convention).
   - Added an explicit tool-use rule instructing the agent to use built-in `read`, `glob`, and `grep` tools instead of `bash` pipelines (`|`, `;`) for file discovery and log reading.
2. **`opencode.json` (Permission Hygiene):**
   - Allowlisted read-only PowerShell filter cmdlets (`Select-Object*`, `Where-Object*`, `Sort-Object*`) while keeping all mutating, network, and destructive rules unchanged (`ask`/`deny`).

### Before vs. After Comparison

| Metric | Baseline (Before) | Improved (After) | Delta |
| --- | ---: | ---: | ---: |
| **Success rate** | **7/8 (87.5%)** | **8/8 (100.0%)** | **+12.5 pp** |
| **Permission errors** | 3 | 1 | -66.7% |
| **Total tokens (all 8 tasks)** | 827,259 | 950,584 | +14.9%* |
| **Total runtime (all 8 tasks)** | 518.6s | 700.0s | +35.0%* |
| **Tokens (6 common non-outlier PASS: T1, T3–T6, T8)** | 693,584 | 588,943 | **-15.1%** |
| **Runtime (6 common non-outlier PASS: T1, T3–T6, T8)** | 428.9s | 378.4s | **-11.8%** |

\* Two structural effects explain why the raw 8-task totals rose despite improved efficiency on 5 of 7 tasks: (1) `T2` aborted at 10.3s / 20.8k tokens in baseline vs. completing fully in 83.7s / 125.6k tokens in `improved`; (2) `T7` experienced a single-run outlier in `improved` (`237.8s`, `236.1k` tokens, 1 permission error on `Write-Output` while debugging a Next.js build nudge). Full per-task breakdown is in [`results/eval/comparison.md`](../results/eval/comparison.md).

---

## 6. Short Interpretation

### What the numbers say
- Adding a concise file map and tool-use rule to `AGENTS.md` plus read-only filter cmdlets in `opencode.json` raised the pass rate from **87.5% (7/8) to 100% (8/8)** and eliminated the `T2` and `T8` permission failures.
- On the 6 comparable non-outlier tasks that passed in both runs (`T1, T3, T4, T5, T6, T8`), token consumption fell by **15.1%** (`693.6k → 588.9k`) and runtime fell by **11.8%** (`428.9s → 378.4s`), showing that better context reduces exploration overhead.
- `T7` demonstrates that even with a passing final result, a single unexpected tool/build retry can double token usage and triple runtime.

### What the numbers do not say
- **Stochastic variance:** Each configuration was run once (`n = 1` per task). A single run cannot separate true harness gains from LLM sampling variance (as illustrated by the `T7` outlier).
- **Small benchmark scope (`N = 8`):** Eight focused, well-specified tasks do not represent large multi-file features, ambiguous user prompts, or real-world UI/UX quality.
- **Cost sensitivity:** Because `opencode/deepseek-v4.1-flash-free` reports `$0.0000`, dollar cost is not differentiated—token count serves as the cost proxy.
- **Code maintainability:** Automatic checks verify functional correctness, types, build, and API policy, but do not score readability or architectural elegance.

### What we would measure next
1. **Repeated runs (`pass@k` and median/IQR):** Run each task 3–5 times to quantify variance and report median runtime/tokens instead of single-run totals.
2. **Harder, underspecified tasks:** Add multi-file UI + service tasks with less prescriptive prompts to test whether the harness holds up when filenames and exact signatures are not handed to the agent.
3. **Cross-model comparison:** Run the exact same `scripts/run-eval.mjs` suite with a second model (e.g., local Qwen in the MDI lab) to compare quality vs. latency/tokens.
4. **Verification-loop efficiency:** Track first-attempt `verification_gate` pass rate vs. number of repair iterations per task.

---

## 7. Use of AI Tools & Review (Section 1.2)

- **Agent-generated artifacts:** The initial drafts of `eval/tasks.json`, `eval/checks/T1..T8.eval.test.ts`, `scripts/run-eval.mjs`, `docs/m3-evaluation.md`, and `docs/slides/m3-slides.html` were generated with AI assistance.
- **Human/team review & verification:** All 8 task prompts and held-out checks were reviewed against `spec.md` and `target-app/src/` exports; the eval runner was tested end-to-end on real headless `opencode run` executions (including debugging a Next.js 16 Turbopack symlink issue and CI build-nudge exit code); raw transcripts (`results/eval/*/*.jsonl`) were inspected directly to confirm that baseline failures and improved metrics are authentic and reproducible.
