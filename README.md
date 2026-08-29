# ATMOS

## Overview

ATMOS is a responsive React weather and city-context application built for Homework 03. It demonstrates controlled and uncontrolled forms, a mount-time server request with explicit request states, component separation, accessible interaction, and browser-tested responsive behavior.

The Home search field starts empty. Kharkiv is used only as the internal fallback location for the mount-time `useEffect` weather request and does not prefill the search input.

## Homework Requirements

- A Vite React project that runs in the browser.
- A clearly named controlled component: `ControlledCitySearchForm`.
- Controlled input values managed through React state with `value` and `onChange`.
- A clearly named uncontrolled component: `UncontrolledWeatherObservationForm`.
- DOM-owned field values read through refs on submit.
- A server request started through `useEffect` when `App` mounts.
- Server data rendered in the weather dashboard.
- Separate loading, success, and error states.
- Task-oriented components stored in separate files.
- Automated component tests and manual browser acceptance checks.

The weather dashboard, multilingual geocoding, Wikipedia context, video scene, shared Home/Search transition, and responsive polish are additional ATMOS features. They do not replace the controlled/uncontrolled and `useEffect` requirements.

## Controlled Component

`ControlledCitySearchForm` stores `query` in React state. Its input always receives `value={query}`, and `onChange` updates that state, so React remains the single source of truth throughout the component lifetime.

Suggestions, the active option, validation messages, keyboard selection, and submit behavior also depend on React state. The same component and input DOM node are retained during the Home-to-Stars transition; no `key`, duplicate input, or controlled/uncontrolled switch is used.

## Uncontrolled Component

`UncontrolledWeatherObservationForm` leaves current field values in the DOM. It uses `formRef`, `conditionRef`, `temperatureRef`, `observedAtRef`, `precipitationRef`, and `notesRef`, supplies initial values with `defaultValue`, and reads `.current.value` from those refs during submit.

React state in this component is limited to inline errors, the save announcement, and a local fallback for the saved result. In the full application, `App` owns `latestObservation`. Storing that submitted result in state does not make the fields controlled because their current values still have no controlled `value` or `checked` props.

## Server Request with useEffect

`App` starts the weather request from `useEffect` on the initial render. The effect also runs when `requestLocation` or `retryCount` changes. It creates an `AbortController`, enters the loading state, renders the formatted response on success, and enters the error state for non-abort failures.

Cleanup aborts the active request on dependency change or unmount. The request also checks `signal.aborted` before committing a response, protecting the interface from stale results. `CityInformationCard` uses a separate effect and abort controller for Wikipedia context when the selected city changes.

## Request States

- `loading`: a live status message is rendered while weather data is pending.
- `success`: current conditions, hourly weather, daily forecast, and city context are rendered.
- `error`: the interface provides a clear message plus Retry and Back actions.
- Search-specific empty, invalid, suggestion-loading, and API-error states are announced separately.

Both forms use `noValidate` with custom inline validation; the project does not claim native validation bubbles.

## Main Features

- Empty Home city search with a shared day-to-stars input transition of about `820ms`.
- Multilingual Open-Meteo geocoding with up to eight ranked suggestions.
- Debounced autocomplete, keyboard-layout recovery, and cached current-city navigation.
- Arrow Up/Down, Enter, and Escape interaction for the combobox/listbox.
- Current conditions, an hourly outlook, and a seven-day forecast.
- Wikipedia summary and image for the selected city.
- One `Latest observation`: the next Save replaces the previous card.
- The observation survives Home, Back, Search, Dashboard remounts, and city changes during the current React session while retaining its original city.
- Reset removes the card; reload also removes it. There is no `localStorage` and no observation history.
- Seamless meadow/stars video layers with a reduced-motion fallback.

## Data Sources

- [Open-Meteo Weather API](https://open-meteo.com/en/docs)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [MediaWiki Action API](https://www.mediawiki.org/wiki/API:Main_page)

No private API key is required.

## Accessibility

- Semantic search, form, status, alert, region, heading, listbox, option, and description-list markup.
- Combobox relationships through `aria-expanded`, `aria-controls`, and `aria-activedescendant`.
- Visible focus styles and touch targets of at least 44px for compact interactive controls.
- Keyboard submission with Enter and suggestion navigation with Arrow Up/Down and Escape.
- Inline validation linked with `aria-describedby` and `aria-invalid`.
- Live regions for request, validation, and save feedback.
- `prefers-reduced-motion` removes spatial motion and retains a short fade.

## Responsive Design

The Home/Search scene and dashboard adapt from 320px mobile screens to wide desktop layouts. On mobile, Back occupies the left segment of the same `← | Search | →` capsule and does not alter its center. Dropdown height follows the current visual viewport, remains scrollable, and keeps the scrollbar inside the rounded panel.

The final browser gate covers `320×568`, `375×812`, `390×844`, `440×956`, `768×1024`, `1024×768`, `1440×900`, `1920×1080`, and reduced motion.

## Component Structure

```text
App
├── HomeScene
│   ├── HeroBackgroundVideo
│   ├── AtmosHeader
│   ├── ControlledCitySearchForm
│   └── SearchRequestError
├── WeatherDashboard
│   ├── AtmosHeader
│   │   └── DashboardCitySearchTrigger
│   ├── CurrentConditionsCard
│   ├── HourlyWeatherCard
│   ├── DailyForecast
│   ├── CityInformationCard
│   └── UncontrolledWeatherObservationForm
└── Footer
```

`HomeScene`, `SearchRequestError`, and `Footer` are implemented as separate component files under `src/components/`; `App.jsx` remains responsible for application state, request orchestration, and screen transitions.

## Technologies

- React `19.2.x` and React DOM `19.2.x`
- Vite `8.2.x`
- JavaScript ES modules, semantic HTML, and CSS
- Vitest `3.2.x`, Testing Library React `16.3.x`, User Event `14.6.x`, and jsdom `26.1.x`
- Oxlint `1.79.x`
- Manrope and DM Sans variable fonts through `@fontsource-variable`

## Getting Started

```bash
git clone https://github.com/andrii-dolzhenko/react-homework-03-controlled-uncontrolled.git
cd react-homework-03-controlled-uncontrolled
npm ci
npm run dev
```

To inspect a production build locally:

```bash
npm run build
npm run preview
```

## Available Scripts

| Command           | Purpose                                |
| ----------------- | -------------------------------------- |
| `npm run dev`     | Start the Vite development server      |
| `npm run test`    | Run the Vitest suite once              |
| `npm run lint`    | Run Oxlint                             |
| `npm run build`   | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally   |

## Tests and Validation

Latest local gate on August 29, 2026:

- Tests: 7 test files, 66 tests passed.
- Lint: Oxlint passed with no reported errors.
- Build: Vite passed; 42 modules transformed.
- Browser: Chrome acceptance checks completed for the listed desktop, tablet, and mobile viewports.
- HTML validation: Nu HTML Checker passed with 0 errors, 0 warnings, and 0 trailing-slash information messages.
- CSS validation: W3C CSS Validator passed the production stylesheet with 0 errors and 0 warnings.

These validation results were reconfirmed after the final component-file refactor.

## Live Demo

- [Vercel — primary demo](https://react-homework-03-controlled-uncont.vercel.app/)
- [GitHub Pages — backup demo](https://andrii-dolzhenko.github.io/react-homework-03-controlled-uncontrolled/)

## Repository

https://github.com/andrii-dolzhenko/react-homework-03-controlled-uncontrolled

## Asset Credits

ATMOS uses processed and optimized versions of the original videos listed below. The original 4K source files are not included in this repository.

| Asset            | Creator           | Source                                                                                                                          | License                                                                                      |
| ---------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Star-field video | Patchakorn Phomin | [Vecteezy](https://www.vecteezy.com/video/34968452-abstract-background-traveling-through-star-fields-in-space-star-burst-light) | [Vecteezy Free License](https://www.vecteezy.com/licensing-agreement) — attribution required |
| Meadow video     | ChristianBodhi    | [Pixabay](https://pixabay.com/videos/flowers-meadow-field-sky-clouds-68323/)                                                    | [Pixabay Content License](https://pixabay.com/service/license-summary/)                      |

## Author

Andrii Dolzhenko

© 2026 Andrii Dolzhenko. All Rights Reserved.
