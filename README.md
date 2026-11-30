# Quietrow

A quiet typing studio for the home row. Practice with everyday words, see each keystroke on a guided keyboard, and pick up from the same letter after a pause. The app runs entirely in your browser. Fonts, word lists, and session history stay local.

![Quietrow on a desktop, with the passage above its centered keyboard and live score](docs/practice.png)

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Start typing on a desktop keyboard or tap the passage to bring up a phone keyboard.

## Practice

- Choose **Everyday**, **Outdoors**, **Workshop**, or **Kitchen**, then select 15, 25, or 40 words. Each passage samples distinct words from the collection.
- Follow the caret or the highlighted US QWERTY key. The finger guide shows the suggested finger. On a miss, the caret waits for the correct letter. An underline marks a recovered error.
- Backspace clears a current error or moves back one character. **New passage** starts fresh. After finishing, the keyboard makes room for the completed passage. Corrected characters are underlined. Choose **Retry passage** to repeat the same words or **Next passage** for a new set. [Completed passage preview](docs/review.png)
- In **Preferences**, toggle the keyboard, finger guide, or adaptive selection. Adaptive practice gives more weight to words containing recurring missed letters from the last ten completed sessions.
- Open **Progress** to review completed passages. Switching views preserves the current passage. Reloading starts a fresh passage.

## How scoring works

| Metric      | Definition                                                                                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WPM         | Correct characters currently behind the caret, including spaces, divided by five and by active minutes. Rewinding a character removes it from the numerator.                                            |
| Accuracy    | Correct character attempts divided by all character attempts. Correcting a miss leaves the original attempt in the denominator.                                                                         |
| Errors      | Printable attempts that differ from the current target. Navigation, modifiers, and Backspace do not count as attempts.                                                                                  |
| Active time | Time from the first attempt through completion. Each idle gap contributes at most five seconds. Leaving the input or switching away freezes the clock immediately. The next typed character resumes it. |

The speed trace samples cumulative WPM while you type. Progress retains the latest 100 completed passages and their per-letter counts in this browser's local storage. If storage is unavailable, completed results remain available for the current visit. Clearing site data removes the saved history.

## Development

```sh
npm run format:check             # Check repository formatting
npm test                         # Scoring, sampling, and persistence
npm run build                    # Strict TypeScript checks and production output in dist/
npx playwright install chromium  # One-time browser setup
npm run test:e2e                  # Desktop and touch-input regression tests
npm run preview                  # Serve the production build locally
```

The practice engine in [session.ts](src/session.ts) accepts explicit timestamps and has no browser dependencies. [words.ts](src/words.ts) owns the curated collections and weighted sampling. [storage.ts](src/storage.ts) validates versioned records at the storage boundary. The browser entry point connects these modules to native input, the keyboard, and the progress view.

For a scoring change, add a deterministic regression case alongside the engine tests. For input or focus changes, exercise the affected path through the browser tests. GitHub Actions runs both suites and builds the production bundle on pushes and pull requests.

## Fonts

Quietrow bundles DM Sans, IBM Plex Mono, and Source Serif 4 locally. Their license notices ship with the static build. [Font notices](public/licenses)
