# Quietrow

Quietrow is a free, open-source **touch typing trainer** for desktop keyboards. Practice with real English words, see the next key and finger to use, and track your words per minute (WPM) and accuracy. Stop mid-word for a sip of coffee. Your next keystroke picks up at the same letter.

**[Start typing in your browser](https://xuhuizhan5.github.io/quietrow/)** · [Watch the 25-second demo](https://xuhuizhan5.github.io/quietrow/demo/) · [Download a release](https://github.com/xuhuizhan5/quietrow/releases/latest)

[![Quietrow demo showing a guided QWERTY keyboard, a corrected letter, a pause, and the completed passage](docs/demo.webp)](https://xuhuizhan5.github.io/quietrow/demo/)

## Your first passage

1. Choose **Everyday**, **Outdoors**, **Workshop**, or **Kitchen** and a passage of **15, 25, or 40 words**. Start typing on your keyboard.
2. Follow the caret. If you miss a letter, the target stays put. Type the correct letter to continue. Backspace clears the current error or moves back one character.
3. When you finish, review the underlined corrections alongside your score. Press **Enter** for a new passage, or choose **Retry passage** to practice the same words again.

In **Preferences**, you can switch off the on-screen US QWERTY keyboard or finger guide. Leave **Adaptive words** enabled to give more practice to letters you repeatedly missed in your last ten completed passages. [See a completed passage](docs/review.png)

## Typing speed, accuracy, and progress

| Measure     | What Quietrow counts                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WPM         | Correct characters behind the caret, including spaces, divided by five and by active minutes. Backspacing removes that character from the speed calculation. |
| Accuracy    | Correct character attempts divided by all character attempts. A corrected mistake still counts toward the score.                                             |
| Errors      | Printable characters that missed the target.                                                                                                                 |
| Active time | Timing starts on the first attempt. Each idle gap contributes up to five seconds. Leaving the input freezes the clock immediately.                           |

**Progress** keeps the most recent 100 completed passages in this browser. Quietrow serves its own fonts and word lists. Practice works without an account, ads, analytics, or a backend. Clearing this site's browser data also clears your history.

## Run from source

Use Node.js 22.18 or newer and npm.

```sh
git clone https://github.com/xuhuizhan5/quietrow.git
cd quietrow
npm ci
npm run dev
```

Open the local URL printed by Vite. To build the static site, run `npm run build`. To inspect that build, run `npm run preview`.

## Self-host the release

Download **quietrow-1.0.0.zip** from the [v1.0.0 release](https://github.com/xuhuizhan5/quietrow/releases/tag/v1.0.0). This archive contains the ready-to-serve HTML, JavaScript, styles, and fonts. Extract it into a static web host at a domain root or a subdirectory. Use HTTPS on a public host.

To try the release locally with Python 3:

```sh
unzip quietrow-1.0.0.zip -d quietrow-site
python3 -m http.server 8080 --bind 127.0.0.1 --directory quietrow-site
```

Open [localhost on port 8080](http://localhost:8080/). Each release includes SHA-256 checksums for its site archive and demo video.

## Contributing and license

Bug reports are especially helpful when they include the browser, keyboard layout, and keystrokes that reproduce the issue. The contributor guide covers tests, recording the demo, and publishing a release. [Contributing](CONTRIBUTING.md) · [GitHub issues](https://github.com/xuhuizhan5/quietrow/issues)

Quietrow's code and original media are available under the [MIT License](LICENSE). DM Sans, IBM Plex Mono, and Source Serif 4 ship with their own [font license notices](public/licenses).
