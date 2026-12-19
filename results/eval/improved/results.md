# Evaluation Results — `improved`

- **Date:** 2026-12-06T09:47:23.252Z
- **Model:** `opencode/deepseek-v4.1-flash-free`
- **Success rate:** **8/8 (100.0%)**
- **Total tokens:** 950,584 (in: 139,368, out: 16,082; avg: 118,823/task)
- **Total cost:** $0.0000
- **Total runtime:** 700.0s (avg: 87.5s/task)

| Task | Name | Category | Status | Held-Out | Gate | Tokens | Cost ($) | Runtime (s) | Tools | Perm Errors | Notes |
| --- | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| T1 | wind-speed-converter | utility | **PASS** | PASS | PASS | 45,514 | 0.0000 | 42.9 | 6 | 0 | OK |
| T2 | weather-severity | domain-mapping | **PASS** | PASS | PASS | 125,553 | 0.0000 | 83.7 | 13 | 0 | OK |
| T3 | city-query-validation | input-validation | **PASS** | PASS | PASS | 98,195 | 0.0000 | 56.0 | 9 | 0 | OK |
| T4 | forecast-summary | aggregation | **PASS** | PASS | PASS | 147,710 | 0.0000 | 75.9 | 15 | 0 | OK |
| T5 | seeded-bug-temp-converter | bug-fix | **PASS** | PASS | PASS | 71,883 | 0.0000 | 59.3 | 8 | 0 | OK |
| T6 | forecast-bounds-validation | error-handling | **PASS** | PASS | PASS | 91,224 | 0.0000 | 60.7 | 9 | 0 | OK |
| T7 | ui-daily-range | ui-wiring | **PASS** | PASS | PASS | 236,088 | 0.0000 | 237.8 | 27 | 1 | OK |
| T8 | multi-city-compare | api-compliance | **PASS** | PASS | PASS | 134,417 | 0.0000 | 83.6 | 19 | 0 | OK |
| **Summary** | **8/8 passed** | — | **100.0%** | — | — | **950,584** | **0.0000** | **700.0** | — | — | Avg 87.5s/task |
