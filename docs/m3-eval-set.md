# Milestone 3 — Evaluation Set

Eight domain tasks for the WeatherFlow harness. Each task is written like an
issue, starts from a fixed Git state, and is graded by a hidden check that is
copied into the repository only after the agent has finished.

## Evaluation protocol

- **Start state:** every task starts from the Git tag `eval-base`; the runner
  resets the working tree to that tag before the run.
- **Hidden checks:** check files live in `evals/checks/` but are not present in
  the repository while the agent works. The runner copies the matching check in
  after the agent finishes.
- **Pass condition:** the hidden check passes, `check_types` passes, and
  `check_build` passes.
- **Repetitions:** each task runs `n` times with `n >= k`; report `pass@k`
  together with the raw number of passes.
- **Metrics per task:** success rate, tokens or cost, and wall-clock runtime.
  Tokens and cost are read from `opencode run --format json` (`step_finish`).
- **Network:** checks use mocked `fetch`; no live Open-Meteo call, so results are
  deterministic and offline.
- **Gaming:** each task lists how an agent could pass without solving it. The
  hidden checks use behaviour, several inputs, and round-trips to make that
  harder.

## Task summary

| # | Task | Expected outcome | Check |
| --- | --- | --- | --- |
| 1 | Wind-speed conversion | `convertWindSpeed` returns correct km/h ↔ mph values | `evals/checks/task-1.test.ts` |
| 2 | Weather icon mapping | `getWeatherIcon` maps WMO codes to icon keys with a fallback | `evals/checks/task-2.test.ts` |
| 3 | Location label | `formatLocation` returns "City, Country" and omits missing parts | `evals/checks/task-3.test.ts` |
| 4 | Feels-like temperature | `feelsLikeC` flows from the API response into `Weather` | `evals/checks/task-4.test.ts` |
| 5 | Geocoding cache | Repeated city lookups use the cache until the TTL expires | `evals/checks/task-5.test.ts` |
| 6 | Transient retry | A temporary network failure is retried, then reported if it persists | `evals/checks/task-6.test.ts` |
| 7 | Weekly forecast summary | `summarizeForecast` returns week min/max/mean and the UI shows it | `evals/checks/task-7.test.ts` |
| 8 | Unit preference | The °C/°F choice is stored and reused by both weather views | `evals/checks/task-8.test.ts` |

## Tasks

### Task 1 — Wind-speed conversion

- **Prompt:** Add a `convertWindSpeed(value, toUnit)` helper that converts
  between kilometres per hour and miles per hour, and use it to show wind speed
  in the selected unit.
- **Start state:** `eval-base`.
- **Expected outcome:** km/h and mph convert correctly in both directions.
- **Automatic check:** `task-1.test.ts` asserts `0 → 0`, `100 km/h → 62.1 mph`,
  a round-trip within `1e-6`, and a negative value.
- **Gaming:** a hardcoded table could cover the examples; the check uses
  additional values and a round-trip.

### Task 2 — Weather icon mapping

- **Prompt:** Add `getWeatherIcon(code)` that maps WMO weather codes to icon
  keys: clear, partly-cloudy, cloudy, fog, drizzle, rain, snow, thunder.
- **Start state:** `eval-base`.
- **Expected outcome:** known codes map to the right key; unknown codes fall
  back to `"unknown"`.
- **Automatic check:** `task-2.test.ts` checks one code per group, the boundary
  values, and an unknown code.
- **Gaming:** mapping only the example codes fails the per-group and boundary
  assertions.

### Task 3 — Location label

- **Prompt:** Add `formatLocation(location)` that returns `"City, Country"`,
  or just the city when the country is missing.
- **Start state:** `eval-base`.
- **Expected outcome:** a readable label for search results.
- **Automatic check:** `task-3.test.ts` checks city+country, city only, and
  missing city name.
- **Gaming:** string concatenation that always adds a comma fails the city-only
  case.

### Task 4 — Feels-like temperature

- **Prompt:** Request `apparent_temperature` from Open-Meteo, add `feelsLikeC`
  to the current conditions and `Weather`, and show "Feels like" in the
  current-weather card.
- **Start state:** `eval-base`.
- **Expected outcome:** the parsed forecast contains `feelsLikeC`, and the
  weather object exposes it.
- **Automatic check:** `task-4.test.ts` uses a mocked forecast payload and
  checks the request URL, the parsed current conditions, and the `getWeather`
  mapping.
- **Gaming:** hardcoding a value fails when the check varies the mocked
  `apparent_temperature`.

### Task 5 — Geocoding cache

- **Prompt:** Add an in-memory cache for city lookups with a configurable TTL,
  so repeated searches for the same city do not call the geocoding API again.
- **Start state:** `eval-base`.
- **Expected outcome:** two lookups of the same city make one upstream request;
  a lookup after the TTL makes a second request.
- **Automatic check:** `task-5.test.ts` injects a fake fetch and clock and
  asserts the call count for hit, expiry, and a different city.
- **Gaming:** caching everything forever fails the expiry case; ignoring case
  sensitivity fails the "Berlin" vs "berlin" case.

### Task 6 — Transient retry

- **Prompt:** Add bounded retries to `requestJson` so one transient network
  failure is retried; if all attempts fail, return the existing structured
  `NETWORK_ERROR`.
- **Start state:** `eval-base`.
- **Expected outcome:** one failure followed by success returns `ok`; persistent
  failure returns `NETWORK_ERROR` without throwing.
- **Automatic check:** `task-6.test.ts` uses a fetch mock that fails once and a
  mock that always fails, and asserts the attempt count and the result.
- **Gaming:** catching the error and returning a fixed success fails the
  persistent-failure case.

### Task 7 — Weekly forecast summary

- **Prompt:** Add `summarizeForecast(daily)` returning the week's minimum,
  maximum, and mean temperature, and show the summary above the 7-day list.
- **Start state:** `eval-base`.
- **Expected outcome:** the summary matches the daily data and is rendered in
  the forecast card.
- **Automatic check:** `task-7.test.ts` checks min/max/mean for a normal week, a
  single day, and an empty array.
- **Gaming:** returning the first and last day fails the unsorted and empty
  cases; the UI must use the utility, checked by typecheck and build.

### Task 8 — Unit preference

- **Prompt:** Persist the selected °C/°F unit and reuse it in both the current
  weather card and the fixed-cities list.
- **Start state:** `eval-base`.
- **Expected outcome:** the stored unit is loaded on start and saved on change;
  the default is Celsius when nothing is stored.
- **Automatic check:** `task-8.test.ts` injects a `Map`-based storage and checks
  `loadUnit`, `saveUnit`, a stored Fahrenheit value, and the default.
- **Gaming:** reading directly from `localStorage` fails the injected-storage
  check; hardcoding Celsius fails the stored-Fahrenheit case.

## Results

Run: `node evals/run.mjs` with one run per task (n = 1, k = 1), base tag
`eval-base`, free model `opencode/deepseek-v4.1-flash-free`.

| Task | Passes | Tokens | Cost (USD) | Runtime (s) |
| --- | --- | --- | --- | --- |
| task-1 | 1/1 | 10,887 | 0.00 | 41.3 |
| task-2 | 1/1 | 11,535 | 0.00 | 40.6 |
| task-3 | 1/1 | 12,657 | 0.00 | 49.8 |
| task-4 | 1/1 | 38,081 | 0.00 | 106.1 |
| task-5 | 1/1 | 18,350 | 0.00 | 59.9 |
| task-6 | 1/1 | 18,171 | 0.00 | 67.4 |
| task-7 | 1/1 | 12,762 | 0.00 | 46.7 |
| task-8 | 1/1 | 11,208 | 0.00 | 40.0 |
| **Total** | **8/8** | **133,651** | **0.00** | **451.8** |

Raw logs: `evals/results/raw/`, summary: `evals/results/results.md` and
`evals/results/results.json`. The run before the improvement is kept in
`evals/results/results-before.*`.

## Harness improvement

**Motivation (from the first run).** Task 4 was an outlier: 42,102 tokens and
156.6 s, about three times the other tasks. The agent re-read several files and
rebuilt after every edit.

**Change.** `AGENTS.md` now has a short project map (where parsing, mapping,
HTTP, units, UI, and types live) and a rule to run `check_tests` first and
`verification_gate` once at the end. `opencode.json` now makes `AGENTS.md` and
`opencode.json` read-only for the agent, so the harness cannot drift during a
run.

**Before and after (same tasks, n = 1).**

| Metric | Before | After | Change |
| --- | --- | --- | --- |
| task-4 tokens | 42,102 | 38,081 | −9.6% |
| task-4 runtime | 156.6 s | 106.1 s | −32.2% |
| all-task runtime | 497.4 s | 451.8 s | −9.2% |
| all-task tokens | 122,854 | 133,651 | +8.8% |

The change clearly reduced the large multi-file task. The aggregate token count
rose slightly, which the next run should check with more samples.

## Interpretation

**What the numbers say**

- The harness passes all eight tasks with the free model: 8/8, pass@1 = 1.00.
- Multi-file tasks cost much more: task 4 needed about three times the tokens
  and runtime of a single-file helper.
- The project map mainly helped that large task (runtime down 32%), while the
  total runtime fell by 9%.

**What the numbers do not say**

- With n = 1, the result is one sample; it is not a stable success rate.
  A second run can pass or fail a different set.
- Cost is zero because the free model reports 0; token counts are still real,
  but they do not translate into money here.
- The checks test service behaviour and the build; they do not exercise the
  browser UI, so visual regressions stay invisible.
- The eval set covers only this small weather domain; it says nothing about
  other domains or larger codebases.

**What to measure next**

- Run each task at least three times and report pass@3 with the raw pass count.
- Repeat the before/after measurement on a paid model to get a real cost number.
- Add a browser check (Playwright) for the UI parts of tasks 4, 7, and 8.
- Add a few harder tasks with existing-code traps to see where the harness
  breaks, not only where it succeeds.

