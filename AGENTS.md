# AGENTS.md

## Target Application Overview

`target-app` is a lightweight weather forecasting web app built with [Next.js App module].

- **Core Functionality:** Allows users to search a city, fetch coordinates via Open-Meteo Geocoding API.
- **Key Architecture & File Map (`target-app/src/`):**
  - `src/types/weather.ts`: Shared TypeScript types (`GeoLocation`, `CurrentConditions`, `DailyForecast`, `WeatherForecast`, `Weather`, `WeatherError`, `WeatherResult`).
  - `src/services/weather/`: External API integration, normalization, and colocated Vitest tests (`*.test.ts`):
    - `http.ts` (`requestJson`, `FetchLike`, `RequestOptions`), `errors.ts` (`ok`, `fail`, guards)
    - `conditions.ts` (`describeWeatherCode`), `temperature_converter.ts` (`convertTemperature`, `formatTemperature`, `formatCityTemperature`)
    - `geocoding.ts` (`resolveCity`), `forecast.ts` (`fetchForecast`), `weather.ts` (`getWeather`), `fixed_cities.ts` (`FIXED_CITIES`, `getCityTemperatures`), `index.ts` (public barrel exports)
  - `src/components/`: `WeatherSearch.tsx`, `CityTemperatures.tsx`, `UnitToggle.tsx`.
  - `src/app/`: `page.tsx`, `layout.tsx`, `globals.css`.

## Execution Context & Scope

- **Working Directory:** Work strictly within the `target-app/` directory (or ensure all commands run inside `target-app/`).
- Do not create, modify, or delete files outside `target-app/` unless explicitly instructed.

## Commands

- **Type Check:** Call the custom tool `check_types`
- **Build Check:** Call the custom tool `check_build`
- **Free-API Check:** Call the custom tool `check_free_weather_api`
- **Unit Tests:** Call the custom tool `check_tests` (or `npm test` inside `target-app/`)
- **Full Verification Gate:** Call `verification_gate`. It runs types → tests →
  build → free API, stops at the first failure, and logs every attempt.

## Project Map

- Current-conditions and daily parsing: `target-app/src/services/weather/forecast.ts`
- Weather object mapping: `target-app/src/services/weather/weather.ts`
- City lookup and location labels: `target-app/src/services/weather/geocoding.ts`
- HTTP, timeout, and retries: `target-app/src/services/weather/http.ts`
- Temperature and units: `target-app/src/services/weather/temperature_converter.ts`
- UI: `target-app/src/components/WeatherSearch.tsx`, `CityTemperatures.tsx`
- Shared types: `target-app/src/types/weather.ts`

For service-only changes, run `check_tests` first and `verification_gate` once at
the end. Do not rebuild after every edit.

## Conventions & Rules

- **API Usage:** Use exclusively the free Open-Meteo geocoding and forecast endpoints. Never add API keys, secrets, or `.env` files.
- **Error Handling:** Handle all external API failure modes gracefully (e.g., city not found, network timeouts, invalid JSON payload). Do not let uncaught errors crash the application flow.
- **Code Quality:** Keep logic modular and avoid unnecessary dependencies.
- **Stop Criterion:** `verification_gate` stops after **5 attempts without a PASS** and returns `STOPPED`. A `PASS` resets the budget. After `STOPPED`, report the blocker instead of retrying; a human must call `verification_gate` with `{"reset": true}`.
- **Tool Use & File Discovery:** Always use built-in `read`, `glob`, and `grep` tools to inspect files, directories, and logs (`results/verification-log.jsonl`). Never use `bash` pipelines (`|`, `;`) for directory listing or reading files—unlisted cmdlets hit `"ask"` and auto-reject in headless runs. Call `verification_gate` directly instead of running shell verification scripts.
- **Sandbox:** Respect the permission matrix in `docs/sandbox.md`. Do not attempt to read `.env`/secrets, write outside `target-app/src`/`results`/`docs`, push to git, or fetch URLs.

## Definition of Done (DoD)

Before declaring the task complete:

1. `verification_gate` returns `PASS` (types, tests, build, and free-API check all `SUCCESS`), or the retry budget is exhausted and the blocker is reported.
2. `npm test` passes with zero failures.
3. Every new weather logic path, parser, or utility function includes corresponding unit tests.
4. Your final response includes a concise summary of:
   - Modified, added, or deleted files.
   - Exact checks/tests executed and their results.
