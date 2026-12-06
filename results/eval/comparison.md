# Before vs. After Comparison — Milestone 3 Evaluation

- **Model:** `opencode/deepseek-v4.1-flash-free` (cost: `$0.0000` free tier; token counts measured directly from `opencode run --format json`)
- **Baseline:** `results/eval/baseline/results.json`
- **Improved:** `results/eval/improved/results.json` (after adding `target-app/src/` file map & tool-use rule in `AGENTS.md` + read-only PowerShell filter cmdlets in `opencode.json`)

## Per-Task Comparison

| Task | Name | Baseline Status | Improved Status | Baseline Tokens | Improved Tokens | Token Delta | Baseline Runtime (s) | Improved Runtime (s) | Runtime Delta | Perm Errors (Before → After) |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| T1 | wind-speed-converter | PASS | **PASS** | 62,212 | 45,514 | -26.8% | 34.2 | 42.9 | +25.4% | 0 → 0 |
| T2 | weather-severity | **FAIL** | **PASS** | 20,774* | 125,553 | n/a* | 10.3* | 83.7 | n/a* | **1 → 0** |
| T3 | city-query-validation | PASS | **PASS** | 100,612 | 98,195 | -2.4% | 68.8 | 56.0 | -18.6% | 0 → 0 |
| T4 | forecast-summary | PASS | **PASS** | 191,576 | 147,710 | -22.9% | 75.0 | 75.9 | +1.2% | 0 → 0 |
| T5 | seeded-bug-temp-converter | PASS | **PASS** | 68,646 | 71,883 | +4.7% | 69.2 | 59.3 | -14.3% | 0 → 0 |
| T6 | forecast-bounds-validation | PASS | **PASS** | 107,341 | 91,224 | -15.0% | 73.0 | 60.7 | -16.8% | 0 → 0 |
| T7 | ui-daily-range | PASS | **PASS** | 112,901 | 236,088 | +109.1% | 79.4 | 237.8 | +199.5% | 0 → 1 |
| T8 | multi-city-compare | PASS | **PASS** | 163,197 | 134,417 | -17.6% | 108.7 | 83.6 | -23.1% | **2 → 0** |
| **Total / All 8** | **All tasks** | **7/8 (87.5%)** | **8/8 (100.0%)** | **827,259** | **950,584** | **+14.9%** | **518.6** | **700.0** | **+35.0%** | **3 → 1** |
| **6 Non-Outlier Common PASS** | **T1, T3, T4, T5, T6, T8** | **6/6** | **6/6** | **693,584** | **588,943** | **-15.1%** | **428.9** | **378.4** | **-11.8%** | **2 → 0** |

\* In baseline, `T2` aborted early at 10.3s / 20,774 tokens due to a headless permission rejection before writing any code. In `improved`, `T7` experienced a single-run outlier (237.8s, 236,088 tokens) after retrying a Next.js build-check nudge and hitting 1 permission rejection on `Write-Output`.
