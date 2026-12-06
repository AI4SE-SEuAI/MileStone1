# Evaluation Results — `baseline`

- **Date:** 2026-12-06T09:32:28.893Z
- **Model:** `opencode/deepseek-v4.1-flash-free`
- **Success rate:** **7/8 (87.5%)**
- **Total tokens:** 827,259 (in: 119,474, out: 13,167; avg: 103,407/task)
- **Total cost:** $0.0000
- **Total runtime:** 518.6s (avg: 64.8s/task)

| Task | Name | Category | Status | Held-Out | Gate | Tokens | Cost ($) | Runtime (s) | Tools | Perm Errors | Notes |
| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| T1 | wind-speed-converter | utility | **PASS** | PASS | PASS | 62,212 | 0.0000 | 34.2 | 9 | 0 | OK |
| T2 | weather-severity | domain-mapping | **FAIL** | FAIL | PASS | 20,774 | 0.0000 | 10.3 | 5 | 1 | Failed: held-out-eval |
| T3 | city-query-validation | input-validation | **PASS** | PASS | PASS | 100,612 | 0.0000 | 68.8 | 9 | 0 | OK |
| T4 | forecast-summary | aggregation | **PASS** | PASS | PASS | 191,576 | 0.0000 | 75.0 | 15 | 0 | OK |
| T5 | seeded-bug-temp-converter | bug-fix | **PASS** | PASS | PASS | 68,646 | 0.0000 | 69.2 | 8 | 0 | OK |
| T6 | forecast-bounds-validation | error-handling | **PASS** | PASS | PASS | 107,341 | 0.0000 | 73.0 | 9 | 0 | OK |
| T7 | ui-daily-range | ui-wiring | **PASS** | PASS | PASS | 112,901 | 0.0000 | 79.4 | 10 | 0 | OK |
| T8 | multi-city-compare | api-compliance | **PASS** | PASS | PASS | 163,197 | 0.0000 | 108.7 | 21 | 2 | OK |
| **Summary** | **7/8 passed** | — | **87.5%** | — | — | **827,259** | **0.0000** | **518.6** | — | — | Avg 64.8s/task |
