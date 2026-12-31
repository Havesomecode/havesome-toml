# HaveSome TOML

A static, privacy-first TOML 1.1 toolkit: validate and format TOML without losing comments, inspect parsed structure, convert TOML ↔ JSON, or continue into an interactive learning lab.

## Run locally

```sh
npm ci
npm run dev
```

## Verify

```sh
npm run check
npx playwright install webkit
npm run test:e2e
```

`npm run check` runs unit tests, type-checking, lint, formatting checks, and the production build. The Playwright suite covers the full journey, accessibility, reduced motion, persistence, and the responsive widths named in `OPEN_DESIGN_BRIEF.md`.

## Architecture

- Vite + TypeScript static app
- `smol-toml` browser parser with TOML 1.1 fixtures
- localStorage-only progress and drafts; TOML and JSON content never leaves the browser
- Cloudflare Web Analytics records anonymous page-view and performance metadata only; it receives no editor content or custom events
- simulated terminal; no command execution or backend
- Vitest unit tests and Playwright/WebKit e2e + axe checks
- GitHub Pages workflow with verification before deployment

## Learning contract

The 11 milestones and design tokens are specified in `DESIGN.md` and `OPEN_DESIGN_BRIEF.md`. Learner copy stays short; external reference links point to the official TOML 1.1 specification.

## Releases

Publish a GitHub release with generated release notes:

```sh
gh release create <tag> --generate-notes
```

## Contributors

[![Contributors](https://contrib.rocks/image?repo=Havesomecode/havesome-toml)](https://github.com/Havesomecode/havesome-toml/graphs/contributors)
