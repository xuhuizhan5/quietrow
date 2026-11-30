# Contributing to Quietrow

Start with the [local setup](README.md#run-from-source). For a typing bug, include your browser and keyboard layout, the target character, the key you pressed, and what the caret did next.

## Make and verify a change

Scoring and idle timing live in [session.ts](src/session.ts). Word selection lives in [words.ts](src/words.ts). Browser storage is versioned and validated in [storage.ts](src/storage.ts). Keep scoring tests deterministic by passing explicit timestamps.

```sh
npm run format:check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

On Linux, use `npx playwright install --with-deps chromium` if browser system packages are missing. Browser tests exercise the production distribution under `/quietrow/`, including focus recovery, desktop keyboard proportions, touch input, corrections, and persistent history. CI runs these checks on pushes and pull requests.

## Record the demo

The **Record demo** workflow is available under GitHub Actions. It types a real passage in a fresh browser profile and produces a captioned WebM recording. To record and export the README animation, MP4, and social preview locally, install Chromium as above and install FFmpeg and the WebP tools (including `img2webp`).

```sh
npm run build
node scripts/record-demo.mjs demo-output
scripts/encode-demo.sh demo-output/quietrow.webm
```

The captions sit outside the app. Recorded scores come from the keystrokes in the film. Update the walkthrough in `public/demo/index.html` if the sequence changes.

## Publish a release

1. Update the version in `package.json` and the lockfile, and add `docs/releases/vX.Y.Z.md` with user-facing changes. Push the release candidate to `main`.
2. Wait for **CI**. It validates the production site and makes the tested archive, demo video, and `SHA256SUMS` available as the **release-candidate** artifact.
3. Tag the verified commit and push the tag. For example, for version 1.0.0:

   ```sh
   git tag -a v1.0.0 -m "Quietrow 1.0.0"
   git push origin v1.0.0
   ```

4. The **Release** workflow repeats CI on the tag, verifies the checksums, uploads the assets to a draft, then publishes the release. The tag must match the package version.
5. For the hosted edition, set GitHub Pages to **GitHub Actions**, allow release tags on the `github-pages` environment, and set the repository variable `DEPLOY_PAGES` to `true`. The workflow deploys the contents of the released ZIP. Leave the variable unset to publish releases without a hosted site.
